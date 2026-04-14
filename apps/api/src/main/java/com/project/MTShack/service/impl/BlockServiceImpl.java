package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.AutosaveBlockRequest;
import com.project.MTShack.api.dto.BlockReorderItemRequest;
import com.project.MTShack.api.dto.BlockReorderRequest;
import com.project.MTShack.api.dto.BlockResponse;
import com.project.MTShack.api.dto.BlockUpsertRequest;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.FileAsset;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.BlockRepository;
import com.project.MTShack.domain.repository.FileAssetRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.BlockService;
import com.project.MTShack.service.PageVersioningService;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;

@Service
@Transactional
public class BlockServiceImpl implements BlockService {

    private final BlockRepository blockRepository;
    private final PageRepository pageRepository;
    private final FileAssetRepository fileAssetRepository;
    private final ActorResolverService actorResolverService;
    private final PageVersioningService pageVersioningService;

    public BlockServiceImpl(
        BlockRepository blockRepository,
        PageRepository pageRepository,
        FileAssetRepository fileAssetRepository,
        ActorResolverService actorResolverService,
        PageVersioningService pageVersioningService
    ) {
        this.blockRepository = blockRepository;
        this.pageRepository = pageRepository;
        this.fileAssetRepository = fileAssetRepository;
        this.actorResolverService = actorResolverService;
        this.pageVersioningService = pageVersioningService;
    }

    @Override
    public BlockResponse createBlock(UUID pageId, BlockUpsertRequest request, UUID actorId) {
        Page page = getPage(pageId);
        User actor = actorResolverService.resolveRequiredActor(actorId, page.getCreatedBy());

        Block block = new Block();
        block.setPage(page);
        block.setCreatedBy(actor);

        applyBlockUpsert(block, page, request, actor, true);

        Block savedBlock = blockRepository.save(block);
        pageVersioningService.createVersionIfChanged(pageId, actor.getId());
        return toBlockResponse(savedBlock);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public BlockResponse getBlock(UUID id) {
        return toBlockResponse(getBlockEntity(id));
    }

    @Override
    public BlockResponse updateBlock(UUID id, BlockUpsertRequest request, UUID actorId) {
        Block block = getBlockEntity(id);
        User actor = actorResolverService.resolveOptionalActor(actorId, block.getCreatedBy());

        applyBlockUpsert(block, block.getPage(), request, actor, false);

        Block savedBlock = blockRepository.save(block);
        pageVersioningService.createVersionIfChanged(savedBlock.getPage().getId(), actor != null ? actor.getId() : null);
        return toBlockResponse(savedBlock);
    }

    @Override
    public void deleteBlock(UUID id, UUID actorId) {
        Block block = getBlockEntity(id);
        UUID pageId = block.getPage().getId();
        User actor = actorResolverService.resolveOptionalActor(actorId, block.getCreatedBy());
        blockRepository.delete(block);
        blockRepository.flush();
        pageVersioningService.createVersionIfChanged(pageId, actor != null ? actor.getId() : null);
    }

    @Override
    public List<BlockResponse> reorderBlocks(UUID pageId, BlockReorderRequest request, UUID actorId) {
        Page page = getPage(pageId);
        List<Block> pageBlocks = blockRepository.findByPage_IdOrderByPositionAsc(pageId);
        Map<UUID, Block> blockMap = toBlockMap(pageBlocks);
        validateReorderRequest(request.items(), blockMap);

        User actor = actorResolverService.resolveOptionalActor(actorId, page.getCreatedBy());
        BigDecimal temporaryBase = nextTemporaryBase(pageBlocks, request.items().size());

        int offset = 1;
        for (BlockReorderItemRequest item : request.items()) {
            Block block = blockMap.get(item.blockId());
            Block parent = resolveParentBlock(pageId, blockMap, block.getId(), item.parentBlockId());

            block.setParentBlock(parent);
            block.setPosition(temporaryBase.add(BigDecimal.valueOf(offset++)));
            if (actor != null) {
                block.setUpdatedBy(actor);
            }
        }

        blockRepository.flush();

        for (BlockReorderItemRequest item : request.items()) {
            Block block = blockMap.get(item.blockId());
            Block parent = resolveParentBlock(pageId, blockMap, block.getId(), item.parentBlockId());

            block.setParentBlock(parent);
            block.setPosition(item.position());
            if (actor != null) {
                block.setUpdatedBy(actor);
            }
        }

        blockRepository.saveAll(pageBlocks);
        blockRepository.flush();

        pageVersioningService.createVersionIfChanged(pageId, actor != null ? actor.getId() : null);
        return listBlocksByPage(pageId);
    }

    @Override
    public List<BlockResponse> upsertBlocksForAutosave(UUID pageId, List<AutosaveBlockRequest> requests, UUID actorId) {
        if (CollectionUtils.isEmpty(requests)) {
            return listBlocksByPage(pageId);
        }

        Page page = getPage(pageId);
        List<Block> pageBlocks = blockRepository.findByPage_IdOrderByPositionAsc(pageId);
        Map<UUID, Block> existingBlockMap = toBlockMap(pageBlocks);
        validateAutosaveRequest(requests, existingBlockMap);

        User preferredActor = actorResolverService.resolveRequiredActor(actorId, page.getCreatedBy());
        BigDecimal temporaryBase = nextTemporaryBase(pageBlocks, requests.size());
        List<Block> touchedBlocks = new ArrayList<>();

        int offset = 1;
        for (AutosaveBlockRequest request : requests) {
            Block block = resolveAutosaveBlock(page, preferredActor, existingBlockMap, request);
            Block parent = resolveParentBlock(pageId, existingBlockMap, block.getId(), request.parentBlockId());

            block.setParentBlock(parent);
            block.setBlockType(request.blockType().trim());
            block.setContent(validateContent(request.content()));
            block.setFileAsset(resolveFileAsset(request.fileAssetId()));
            block.setPosition(temporaryBase.add(BigDecimal.valueOf(offset++)));
            if (request.id() != null) {
                block.setUpdatedBy(preferredActor);
            }

            touchedBlocks.add(block);
        }

        blockRepository.saveAll(touchedBlocks);
        blockRepository.flush();

        Map<UUID, Block> refreshedBlockMap = toBlockMap(blockRepository.findByPage_IdOrderByPositionAsc(pageId));
        for (int index = 0; index < requests.size(); index++) {
            AutosaveBlockRequest request = requests.get(index);
            Block block = touchedBlocks.get(index);
            Block parent = resolveParentBlock(pageId, refreshedBlockMap, block.getId(), request.parentBlockId());

            block.setParentBlock(parent);
            block.setPosition(request.position());
            if (request.id() != null) {
                block.setUpdatedBy(preferredActor);
            }
        }

        blockRepository.saveAll(touchedBlocks);
        blockRepository.flush();

        return listBlocksByPage(pageId);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<BlockResponse> listBlocksByPage(UUID pageId) {
        pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));

        return blockRepository.findByPage_IdOrderByPositionAsc(pageId)
            .stream()
            .map(this::toBlockResponse)
            .toList();
    }

    private void applyBlockUpsert(Block block, Page page, BlockUpsertRequest request, User actor, boolean creating) {
        validateBlockRequest(page.getId(), block.getId(), request.parentBlockId(), request.content());

        block.setParentBlock(resolveParentBlock(page.getId(), null, block.getId(), request.parentBlockId()));
        block.setBlockType(request.blockType().trim());
        block.setContent(validateContent(request.content()));
        block.setPosition(request.position());
        block.setFileAsset(resolveFileAsset(request.fileAssetId()));

        if (!creating && actor != null) {
            block.setUpdatedBy(actor);
        }
    }

    private void validateBlockRequest(UUID pageId, UUID currentBlockId, UUID parentBlockId, JsonNode content) {
        if (parentBlockId != null && Objects.equals(parentBlockId, currentBlockId)) {
            throw new BadRequestException("A block cannot be its own parent.");
        }

        validateContent(content);

        if (parentBlockId != null) {
            getBlockForPage(parentBlockId, pageId);
        }
    }

    private Block getBlockEntity(UUID id) {
        return blockRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Block not found: " + id));
    }

    private Page getPage(UUID pageId) {
        return pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));
    }

    private Block getBlockForPage(UUID blockId, UUID pageId) {
        return blockRepository.findByIdAndPage_Id(blockId, pageId)
            .orElseThrow(() -> new BadRequestException("Block " + blockId + " does not belong to page " + pageId));
    }

    private FileAsset resolveFileAsset(UUID fileAssetId) {
        if (fileAssetId == null) {
            return null;
        }

        return fileAssetRepository.findById(fileAssetId)
            .orElseThrow(() -> new BadRequestException("File asset not found: " + fileAssetId));
    }

    private JsonNode validateContent(JsonNode content) {
        if (content == null || !content.isObject()) {
            throw new BadRequestException("Block content must be a JSON object.");
        }
        return content;
    }

    private Map<UUID, Block> toBlockMap(Collection<Block> blocks) {
        Map<UUID, Block> blockMap = new HashMap<>();
        for (Block block : blocks) {
            blockMap.put(block.getId(), block);
        }
        return blockMap;
    }

    private void validateReorderRequest(List<BlockReorderItemRequest> items, Map<UUID, Block> pageBlocks) {
        Set<UUID> blockIds = new HashSet<>();
        Set<String> finalSlots = new HashSet<>();

        for (BlockReorderItemRequest item : items) {
            if (!blockIds.add(item.blockId())) {
                throw new BadRequestException("Duplicate blockId in reorder request: " + item.blockId());
            }
            if (!pageBlocks.containsKey(item.blockId())) {
                throw new BadRequestException("Block does not belong to the requested page: " + item.blockId());
            }
            if (Objects.equals(item.blockId(), item.parentBlockId())) {
                throw new BadRequestException("A block cannot be its own parent.");
            }
            String slotKey = String.valueOf(item.parentBlockId()) + "|" + item.position().toPlainString();
            if (!finalSlots.add(slotKey)) {
                throw new BadRequestException("Duplicate target position detected in reorder request.");
            }
        }
    }

    private void validateAutosaveRequest(List<AutosaveBlockRequest> requests, Map<UUID, Block> existingBlocks) {
        Set<UUID> seenIds = new HashSet<>();

        for (AutosaveBlockRequest request : requests) {
            validateContent(request.content());

            if (request.id() != null && !seenIds.add(request.id())) {
                throw new BadRequestException("Duplicate block id in autosave payload: " + request.id());
            }
            if (request.id() != null && !existingBlocks.containsKey(request.id())) {
                throw new BadRequestException("Block does not belong to the page: " + request.id());
            }
            if (request.parentBlockId() != null && request.id() != null && Objects.equals(request.parentBlockId(), request.id())) {
                throw new BadRequestException("A block cannot be its own parent.");
            }
        }
    }

    private Block resolveAutosaveBlock(
        Page page,
        User actor,
        Map<UUID, Block> existingBlockMap,
        AutosaveBlockRequest request
    ) {
        if (request.id() != null) {
            return existingBlockMap.get(request.id());
        }

        Block block = new Block();
        block.setPage(page);
        block.setCreatedBy(actor);
        return block;
    }

    private Block resolveParentBlock(UUID pageId, Map<UUID, Block> loadedPageBlocks, UUID blockId, UUID parentBlockId) {
        if (parentBlockId == null) {
            return null;
        }

        if (Objects.equals(parentBlockId, blockId)) {
            throw new BadRequestException("A block cannot be its own parent.");
        }

        if (loadedPageBlocks != null && loadedPageBlocks.containsKey(parentBlockId)) {
            return loadedPageBlocks.get(parentBlockId);
        }

        return getBlockForPage(parentBlockId, pageId);
    }

    private BigDecimal nextTemporaryBase(List<Block> pageBlocks, int requestCount) {
        BigDecimal currentMax = pageBlocks.stream()
            .map(Block::getPosition)
            .filter(Objects::nonNull)
            .max(Comparator.naturalOrder())
            .orElse(BigDecimal.ZERO);

        return currentMax.add(BigDecimal.valueOf(requestCount + pageBlocks.size() + 1L));
    }

    private BlockResponse toBlockResponse(Block block) {
        UUID parentBlockId = block.getParentBlock() != null ? block.getParentBlock().getId() : null;
        UUID fileAssetId = block.getFileAsset() != null ? block.getFileAsset().getId() : null;
        UUID updatedById = block.getUpdatedBy() != null ? block.getUpdatedBy().getId() : null;

        return new BlockResponse(
            block.getId(),
            block.getPage().getId(),
            parentBlockId,
            block.getBlockType(),
            block.getContent(),
            block.getPosition(),
            fileAssetId,
            block.getCreatedBy().getId(),
            updatedById,
            block.getCreatedAt(),
            block.getUpdatedAt()
        );
    }
}
