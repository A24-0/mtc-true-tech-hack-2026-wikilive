package com.project.MTShack.service;

import com.project.MTShack.api.dto.AutosaveBlockRequest;
import com.project.MTShack.api.dto.BlockReorderRequest;
import com.project.MTShack.api.dto.BlockResponse;
import com.project.MTShack.api.dto.BlockUpsertRequest;
import java.util.List;
import java.util.UUID;

public interface BlockService {

    BlockResponse createBlock(UUID pageId, BlockUpsertRequest request, UUID actorId);

    BlockResponse getBlock(UUID id);

    BlockResponse updateBlock(UUID id, BlockUpsertRequest request, UUID actorId);

    void deleteBlock(UUID id, UUID actorId);

    List<BlockResponse> reorderBlocks(UUID pageId, BlockReorderRequest request, UUID actorId);

    List<BlockResponse> upsertBlocksForAutosave(UUID pageId, List<AutosaveBlockRequest> requests, UUID actorId);

    List<BlockResponse> listBlocksByPage(UUID pageId);
}
