package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.BlockResponse;
import com.project.MTShack.api.dto.BlockUpsertRequest;
import com.project.MTShack.service.BlockService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api")
public class BlockController {

    private final BlockService blockService;

    public BlockController(BlockService blockService) {
        this.blockService = blockService;
    }

    @PostMapping("/pages/{pageId}/blocks")
    public ResponseEntity<BlockResponse> createBlock(
        @PathVariable UUID pageId,
        @Valid @RequestBody BlockUpsertRequest request
    ) {
        BlockResponse response = blockService.createBlock(pageId, request, null);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
            .path("/api/blocks/{id}")
            .buildAndExpand(response.id())
            .toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/blocks/{id}")
    public ResponseEntity<BlockResponse> getBlock(@PathVariable UUID id) {
        return ResponseEntity.ok(blockService.getBlock(id));
    }

    @PutMapping("/blocks/{id}")
    public ResponseEntity<BlockResponse> updateBlock(
        @PathVariable UUID id,
        @Valid @RequestBody BlockUpsertRequest request
    ) {
        return ResponseEntity.ok(blockService.updateBlock(id, request, null));
    }

    @DeleteMapping("/blocks/{id}")
    public ResponseEntity<Void> deleteBlock(@PathVariable UUID id) {
        blockService.deleteBlock(id, null);
        return ResponseEntity.noContent().build();
    }
}
