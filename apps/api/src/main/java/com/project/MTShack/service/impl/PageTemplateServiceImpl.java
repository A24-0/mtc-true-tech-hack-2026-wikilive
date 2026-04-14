package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageTemplateResponse;
import com.project.MTShack.api.dto.PageTemplateUpsertRequest;
import com.project.MTShack.api.dto.TemplateInstantiateRequest;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.FileAsset;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.PageTemplate;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.BlockRepository;
import com.project.MTShack.domain.repository.FileAssetRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.PageTemplateRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.PageService;
import com.project.MTShack.service.PageTemplateService;
import com.project.MTShack.service.PageVersioningService;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
@Transactional
public class PageTemplateServiceImpl implements PageTemplateService {

    private final PageTemplateRepository pageTemplateRepository;
    private final PageRepository pageRepository;
    private final BlockRepository blockRepository;
    private final FileAssetRepository fileAssetRepository;
    private final ActorResolverService actorResolverService;
    private final PageVersioningService pageVersioningService;
    private final PageService pageService;

    public PageTemplateServiceImpl(
        PageTemplateRepository pageTemplateRepository,
        PageRepository pageRepository,
        BlockRepository blockRepository,
        FileAssetRepository fileAssetRepository,
        ActorResolverService actorResolverService,
        PageVersioningService pageVersioningService,
        PageService pageService
    ) {
        this.pageTemplateRepository = pageTemplateRepository;
        this.pageRepository = pageRepository;
        this.blockRepository = blockRepository;
        this.fileAssetRepository = fileAssetRepository;
        this.actorResolverService = actorResolverService;
        this.pageVersioningService = pageVersioningService;
        this.pageService = pageService;
    }

    @Override
    public PageTemplateResponse createTemplate(PageTemplateUpsertRequest request, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        validateTemplateSnapshot(request.snapshotData());

        PageTemplate template = new PageTemplate();
        template.setCreatedBy(actor);
        applyUpsert(template, request, actor, false);

        return toResponse(pageTemplateRepository.save(template));
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public PageTemplateResponse getTemplate(UUID id) {
        return toResponse(getTemplateEntity(id));
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<PageTemplateResponse> listTemplates() {
        return pageTemplateRepository.findAllByOrderByNameAsc()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    public PageTemplateResponse updateTemplate(UUID id, PageTemplateUpsertRequest request, UUID actorId) {
        PageTemplate template = getTemplateEntity(id);
        User actor = actorResolverService.resolveOptionalActor(actorId, template.getCreatedBy());
        validateTemplateSnapshot(request.snapshotData());

        applyUpsert(template, request, actor, true);
        return toResponse(pageTemplateRepository.save(template));
    }

    @Override
    public void deleteTemplate(UUID id) {
        pageTemplateRepository.delete(getTemplateEntity(id));
    }

    @Override
    public PageResponse instantiateTemplate(UUID id, TemplateInstantiateRequest request, UUID actorId) {
        PageTemplate template = getTemplateEntity(id);
        if (!template.isActive()) {
            throw new BadRequestException("Template is inactive and cannot be instantiated: " + id);
        }

        User actor = actorResolverService.resolveRequiredActor(actorId);
        TemplateSnapshot snapshot = validateTemplateSnapshot(template.getSnapshotData());

        Page page = new Page();
        page.setCreatedBy(actor);
        page.setParentPage(resolveParentPage(request.parentPageId(), null));
        page.setCreatedFromTemplate(template);
        page.setTitle(resolveInstantiatedTitle(request.title(), snapshot.title(), template.getName()));
        page.setCurrentRevision(snapshot.currentRevision());

        Page savedPage = pageRepository.save(page);
        instantiateBlocks(savedPage, snapshot.blocks(), actor);
        pageVersioningService.createVersionIfChanged(savedPage.getId(), actor.getId());

        return pageService.getPage(savedPage.getId());
    }

    private void applyUpsert(PageTemplate template, PageTemplateUpsertRequest request, User actor, boolean updating) {
        template.setName(request.name().trim());
        template.setDescription(StringUtils.hasText(request.description()) ? request.description().trim() : null);
        template.setSnapshotData(request.snapshotData().deepCopy());
        template.setActive(Boolean.TRUE.equals(request.isActive()));

        if (updating && actor != null) {
            template.setUpdatedBy(actor);
        }
    }

    private TemplateSnapshot validateTemplateSnapshot(JsonNode snapshotData) {
        if (snapshotData == null || !snapshotData.isObject()) {
            throw new BadRequestException("Template snapshotData must be a JSON object.");
        }

        String title = optionalText(snapshotData.get("title"), "snapshotData.title");
        long currentRevision = extractRevision(snapshotData.get("currentRevision"));
        JsonNode blocksNode = snapshotData.get("blocks");
        if (blocksNode != null && !blocksNode.isArray()) {
            throw new BadRequestException("Template snapshotData.blocks must be an array.");
        }

        List<TemplateBlockSnapshot> blocks = new ArrayList<>();
        Set<UUID> explicitIds = new HashSet<>();
        Set<UUID> effectiveIds = new HashSet<>();

        if (blocksNode != null) {
            for (int index = 0; index < blocksNode.size(); index++) {
                JsonNode blockNode = blocksNode.get(index);
                if (blockNode == null || !blockNode.isObject()) {
                    throw new BadRequestException("Template block at index " + index + " must be a JSON object.");
                }

                UUID explicitId = extractOptionalUuid(blockNode.get("id"), "blocks[" + index + "].id");
                if (explicitId != null && !explicitIds.add(explicitId)) {
                    throw new BadRequestException("Template block ids must be unique.");
                }

                UUID effectiveId = explicitId != null ? explicitId : UUID.randomUUID();
                effectiveIds.add(effectiveId);

                UUID parentBlockId = extractOptionalUuid(blockNode.get("parentBlockId"), "blocks[" + index + "].parentBlockId");
                String blockType = requiredText(blockNode.get("blockType"), "blocks[" + index + "].blockType");
                JsonNode content = blockNode.get("content");
                if (content == null || !content.isObject()) {
                    throw new BadRequestException("Template block content at index " + index + " must be a JSON object.");
                }

                BigDecimal position = extractPosition(blockNode.get("position"), "blocks[" + index + "].position");
                UUID fileAssetId = extractOptionalUuid(blockNode.get("fileAssetId"), "blocks[" + index + "].fileAssetId");

                blocks.add(new TemplateBlockSnapshot(
                    effectiveId,
                    parentBlockId,
                    blockType.trim(),
                    content.deepCopy(),
                    position,
                    fileAssetId
                ));
            }
        }

        for (TemplateBlockSnapshot block : blocks) {
            if (block.parentBlockId() != null && !effectiveIds.contains(block.parentBlockId())) {
                throw new BadRequestException("Template block parent reference not found: " + block.parentBlockId());
            }
        }

        return new TemplateSnapshot(title, currentRevision, blocks);
    }

    private void instantiateBlocks(Page page, List<TemplateBlockSnapshot> blockSnapshots, User actor) {
        if (blockSnapshots.isEmpty()) {
            return;
        }

        List<Block> createdBlocks = new ArrayList<>();
        Map<UUID, Block> blockMap = new HashMap<>();
        BigDecimal temporaryBase = BigDecimal.valueOf((long) blockSnapshots.size() + 1L);
        int offset = 1;

        for (TemplateBlockSnapshot snapshot : blockSnapshots) {
            Block block = new Block();
            block.setPage(page);
            block.setCreatedBy(actor);
            block.setBlockType(snapshot.blockType());
            block.setContent(snapshot.content().deepCopy());
            block.setFileAsset(resolveFileAsset(snapshot.fileAssetId()));
            block.setPosition(temporaryBase.add(BigDecimal.valueOf(offset++)));
            createdBlocks.add(block);
            blockMap.put(snapshot.effectiveId(), block);
        }

        blockRepository.saveAll(createdBlocks);
        blockRepository.flush();

        for (TemplateBlockSnapshot snapshot : blockSnapshots) {
            Block block = blockMap.get(snapshot.effectiveId());
            block.setParentBlock(snapshot.parentBlockId() != null ? blockMap.get(snapshot.parentBlockId()) : null);
            block.setPosition(snapshot.position());
        }

        blockRepository.saveAll(createdBlocks);
        blockRepository.flush();
    }

    private String resolveInstantiatedTitle(String requestedTitle, String snapshotTitle, String templateName) {
        if (StringUtils.hasText(requestedTitle)) {
            return requestedTitle.trim();
        }
        if (StringUtils.hasText(snapshotTitle)) {
            return snapshotTitle.trim();
        }
        return templateName;
    }

    private Page resolveParentPage(UUID parentPageId, UUID currentPageId) {
        if (parentPageId == null) {
            return null;
        }

        if (Objects.equals(parentPageId, currentPageId)) {
            throw new BadRequestException("A page cannot be its own parent.");
        }

        return pageRepository.findById(parentPageId)
            .orElseThrow(() -> new BadRequestException("Parent page not found: " + parentPageId));
    }

    private FileAsset resolveFileAsset(UUID fileAssetId) {
        if (fileAssetId == null) {
            return null;
        }

        return fileAssetRepository.findById(fileAssetId)
            .orElseThrow(() -> new BadRequestException("File asset not found: " + fileAssetId));
    }

    private long extractRevision(JsonNode currentRevisionNode) {
        if (currentRevisionNode == null || currentRevisionNode.isNull()) {
            return 0L;
        }
        if (!currentRevisionNode.canConvertToLong()) {
            throw new BadRequestException("Template snapshotData.currentRevision must be a non-negative integer.");
        }

        long revision = currentRevisionNode.asLong();
        if (revision < 0) {
            throw new BadRequestException("Template snapshotData.currentRevision must be a non-negative integer.");
        }
        return revision;
    }

    private BigDecimal extractPosition(JsonNode positionNode, String fieldName) {
        if (positionNode == null || positionNode.isNull()) {
            throw new BadRequestException(fieldName + " is required.");
        }

        try {
            BigDecimal position = positionNode.decimalValue();
            if (position.compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException(fieldName + " must be greater than or equal to 0.");
            }
            return position;
        } catch (Exception exception) {
            throw new BadRequestException(fieldName + " must be a valid number.");
        }
    }

    private UUID extractOptionalUuid(JsonNode node, String fieldName) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isTextual() || !StringUtils.hasText(node.asText())) {
            throw new BadRequestException(fieldName + " must be a UUID string.");
        }

        try {
            return UUID.fromString(node.asText());
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException(fieldName + " must be a valid UUID.");
        }
    }

    private String requiredText(JsonNode node, String fieldName) {
        String value = optionalText(node, fieldName);
        if (!StringUtils.hasText(value)) {
            throw new BadRequestException(fieldName + " is required.");
        }
        return value;
    }

    private String optionalText(JsonNode node, String fieldName) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isTextual()) {
            throw new BadRequestException(fieldName + " must be a string.");
        }
        return node.asText();
    }

    private PageTemplate getTemplateEntity(UUID id) {
        return pageTemplateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Page template not found: " + id));
    }

    private PageTemplateResponse toResponse(PageTemplate template) {
        return new PageTemplateResponse(
            template.getId(),
            template.getName(),
            template.getDescription(),
            template.getSnapshotData(),
            template.isActive(),
            template.getCreatedAt(),
            template.getUpdatedAt()
        );
    }

    private record TemplateSnapshot(
        String title,
        long currentRevision,
        List<TemplateBlockSnapshot> blocks
    ) {
    }

    private record TemplateBlockSnapshot(
        UUID effectiveId,
        UUID parentBlockId,
        String blockType,
        JsonNode content,
        BigDecimal position,
        UUID fileAssetId
    ) {
    }
}
