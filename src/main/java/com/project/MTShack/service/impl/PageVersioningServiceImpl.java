package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.project.MTShack.api.dto.PageVersionResponse;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.FileAsset;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.PageTemplate;
import com.project.MTShack.domain.entity.PageVersion;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.BlockRepository;
import com.project.MTShack.domain.repository.FileAssetRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.PageTemplateRepository;
import com.project.MTShack.domain.repository.PageVersionRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.NotificationService;
import com.project.MTShack.service.PageVersioningService;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
@Transactional
public class PageVersioningServiceImpl implements PageVersioningService {

    private final PageRepository pageRepository;
    private final BlockRepository blockRepository;
    private final PageVersionRepository pageVersionRepository;
    private final PageTemplateRepository pageTemplateRepository;
    private final FileAssetRepository fileAssetRepository;
    private final ActorResolverService actorResolverService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;
    private final EntityManager entityManager;

    public PageVersioningServiceImpl(
        PageRepository pageRepository,
        BlockRepository blockRepository,
        PageVersionRepository pageVersionRepository,
        PageTemplateRepository pageTemplateRepository,
        FileAssetRepository fileAssetRepository,
        ActorResolverService actorResolverService,
        NotificationService notificationService,
        ObjectMapper objectMapper,
        EntityManager entityManager
    ) {
        this.pageRepository = pageRepository;
        this.blockRepository = blockRepository;
        this.pageVersionRepository = pageVersionRepository;
        this.pageTemplateRepository = pageTemplateRepository;
        this.fileAssetRepository = fileAssetRepository;
        this.actorResolverService = actorResolverService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
        this.entityManager = entityManager;
    }

    @Override
    public void createVersionIfChanged(UUID pageId, UUID actorId) {
        Page page = getPage(pageId);
        User actor = actorResolverService.resolveRequiredActor(actorId, page.getCreatedBy());
        JsonNode snapshot = buildSnapshot(page);

        PageVersion latestVersion = pageVersionRepository.findTopByPage_IdOrderByVersionNoDesc(pageId).orElse(null);
        if (latestVersion != null) {
            JsonNode latestSnapshot = copyJson(latestVersion.getSnapshotData());
            entityManager.detach(latestVersion);
            if (latestSnapshot.equals(snapshot)) {
                return;
            }
        }

        persistVersion(page, actor, snapshot, null);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<PageVersionResponse> listVersions(UUID pageId) {
        pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));

        return pageVersionRepository.findByPage_IdOrderByVersionNoDesc(pageId)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    public PageVersionResponse restoreVersion(UUID pageId, UUID versionId, UUID actorId) {
        Page page = getPage(pageId);
        PageVersion version = pageVersionRepository.findByIdAndPage_Id(versionId, pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page version not found: " + versionId));
        User actor = actorResolverService.resolveRequiredActor(actorId, page.getCreatedBy());

        UUID restoredFromVersionId = version.getId();
        JsonNode sourceSnapshot = copyJson(version.getSnapshotData());
        entityManager.detach(version);

        PageSnapshot snapshot = objectMapper.convertValue(sourceSnapshot, PageSnapshot.class);
        restorePageMetadata(page, snapshot, actor);
        restoreBlocks(page, snapshot.blocks(), actor);

        JsonNode restoredSnapshot = buildSnapshot(page);
        PageVersion restoredVersion = persistVersion(page, actor, restoredSnapshot, restoredFromVersionId);

        notificationService.notifyVersionRestored(pageId, actor.getId());

        return toResponse(restoredVersion);
    }

    private Page getPage(UUID pageId) {
        return pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));
    }

    private JsonNode buildSnapshot(Page page) {
        ObjectNode root = objectMapper.createObjectNode();
        root.put("pageId", page.getId().toString());
        root.put("title", page.getTitle());
        root.put("currentRevision", page.getCurrentRevision());
        putUuid(root, "parentPageId", page.getParentPage() != null ? page.getParentPage().getId() : null);
        putUuid(root, "createdFromTemplateId", page.getCreatedFromTemplate() != null ? page.getCreatedFromTemplate().getId() : null);

        ArrayNode blocks = root.putArray("blocks");
        blockRepository.findByPage_IdOrderByPositionAsc(page.getId())
            .stream()
            .sorted(Comparator.comparing(Block::getPosition).thenComparing(Block::getId))
            .forEach(block -> blocks.add(toSnapshotBlock(block)));

        return root;
    }

    private ObjectNode toSnapshotBlock(Block block) {
        ObjectNode node = objectMapper.createObjectNode();
        putUuid(node, "id", block.getId());
        putUuid(node, "parentBlockId", block.getParentBlock() != null ? block.getParentBlock().getId() : null);
        node.put("blockType", block.getBlockType());
        node.set("content", copyJson(block.getContent()));
        node.put("position", block.getPosition());
        putUuid(node, "fileAssetId", block.getFileAsset() != null ? block.getFileAsset().getId() : null);
        return node;
    }

    private void restorePageMetadata(Page page, PageSnapshot snapshot, User actor) {
        page.setTitle(snapshot.title());
        page.setCurrentRevision(snapshot.currentRevision());
        page.setParentPage(resolveParentPage(snapshot.parentPageId(), page.getId()));
        page.setCreatedFromTemplate(resolveTemplate(snapshot.createdFromTemplateId()));
        page.setLastAutosavedAt(Instant.now());
        page.setUpdatedBy(actor);
        pageRepository.save(page);
    }

    private void restoreBlocks(Page page, List<BlockSnapshot> blockSnapshots, User actor) {
        blockRepository.deleteAllByPageId(page.getId());
        blockRepository.flush();

        List<BlockSnapshot> safeSnapshots = blockSnapshots != null ? blockSnapshots : List.of();
        List<Block> restoredBlocks = new ArrayList<>();
        List<RestoredBlockEntry> restoredEntries = new ArrayList<>();
        Map<UUID, Block> restoredBlockMap = new HashMap<>();
        BigDecimal tempBase = BigDecimal.valueOf((long) safeSnapshots.size() + 1L);
        int offset = 1;

        for (BlockSnapshot snapshot : safeSnapshots) {
            Block block = new Block();
            block.setPage(page);
            block.setParentBlock(null);
            block.setBlockType(snapshot.blockType());
            block.setContent(copyJson(snapshot.content()));
            block.setPosition(tempBase.add(BigDecimal.valueOf(offset++)));
            block.setFileAsset(resolveFileAsset(snapshot.fileAssetId()));
            block.setCreatedBy(actor);
            block.setUpdatedBy(actor);
            restoredBlocks.add(block);
            restoredEntries.add(new RestoredBlockEntry(snapshot, block));
            if (snapshot.id() != null) {
                restoredBlockMap.put(snapshot.id(), block);
            }
        }

        blockRepository.saveAll(restoredBlocks);
        blockRepository.flush();

        for (RestoredBlockEntry entry : restoredEntries) {
            BlockSnapshot snapshot = entry.snapshot();
            Block block = entry.block();

            if (snapshot.parentBlockId() != null) {
                Block parent = restoredBlockMap.get(snapshot.parentBlockId());
                if (parent == null) {
                    throw new BadRequestException("Snapshot parent block not found during restore: " + snapshot.parentBlockId());
                }
                block.setParentBlock(parent);
            } else {
                block.setParentBlock(null);
            }

            block.setPosition(snapshot.position());
        }

        blockRepository.saveAll(restoredBlocks);
        blockRepository.flush();
    }

    private FileAsset resolveFileAsset(UUID fileAssetId) {
        if (fileAssetId == null) {
            return null;
        }

        return fileAssetRepository.findById(fileAssetId)
            .orElseThrow(() -> new BadRequestException("File asset not found for restore: " + fileAssetId));
    }

    private Page resolveParentPage(UUID parentPageId, UUID currentPageId) {
        if (parentPageId == null) {
            return null;
        }
        if (Objects.equals(parentPageId, currentPageId)) {
            throw new BadRequestException("A page cannot be its own parent.");
        }

        return pageRepository.findById(parentPageId)
            .orElseThrow(() -> new BadRequestException("Parent page not found for restore: " + parentPageId));
    }

    private PageTemplate resolveTemplate(UUID templateId) {
        if (templateId == null) {
            return null;
        }

        return pageTemplateRepository.findById(templateId)
            .orElseThrow(() -> new BadRequestException("Page template not found for restore: " + templateId));
    }

    private PageVersion persistVersion(Page page, User actor, JsonNode snapshot, UUID restoredFromVersionId) {
        long nextVersionNo = nextVersionNo(page.getId());

        PageVersion version = new PageVersion();
        version.setPage(page);
        version.setVersionNo(nextVersionNo);
        version.setSnapshotData(copyJson(snapshot));
        version.setCreatedBy(actor);
        if (restoredFromVersionId != null) {
            version.setRestoredFromVersion(entityManager.getReference(PageVersion.class, restoredFromVersionId));
        }

        return pageVersionRepository.save(version);
    }

    private long nextVersionNo(UUID pageId) {
        PageVersion latestVersion = pageVersionRepository.findTopByPage_IdOrderByVersionNoDesc(pageId).orElse(null);
        if (latestVersion == null) {
            return 1L;
        }

        long versionNo = latestVersion.getVersionNo();
        entityManager.detach(latestVersion);
        return versionNo + 1L;
    }

    private PageVersionResponse toResponse(PageVersion version) {
        return new PageVersionResponse(
            version.getId(),
            version.getPage().getId(),
            version.getVersionNo(),
            version.getCreatedBy().getId(),
            version.getRestoredFromVersion() != null ? version.getRestoredFromVersion().getId() : null,
            version.getCreatedAt()
        );
    }

    private void putUuid(ObjectNode node, String fieldName, UUID value) {
        if (value == null) {
            node.putNull(fieldName);
        } else {
            node.put(fieldName, value.toString());
        }
    }

    private JsonNode copyJson(JsonNode source) {
        return source == null ? objectMapper.createObjectNode() : source.deepCopy();
    }

    private record PageSnapshot(
        UUID pageId,
        String title,
        long currentRevision,
        UUID parentPageId,
        UUID createdFromTemplateId,
        List<BlockSnapshot> blocks
    ) {
    }

    private record BlockSnapshot(
        UUID id,
        UUID parentBlockId,
        String blockType,
        JsonNode content,
        BigDecimal position,
        UUID fileAssetId
    ) {
    }

    private record RestoredBlockEntry(
        BlockSnapshot snapshot,
        Block block
    ) {
    }
}
