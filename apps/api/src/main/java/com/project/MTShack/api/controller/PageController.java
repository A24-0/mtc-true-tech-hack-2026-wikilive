package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.BacklinkResponse;
import com.project.MTShack.api.dto.BlockReorderRequest;
import com.project.MTShack.api.dto.BlockResponse;
import com.project.MTShack.api.dto.PageAutosaveRequest;
import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageUpsertRequest;
import com.project.MTShack.service.BlockService;
import com.project.MTShack.service.PageLinkService;
import com.project.MTShack.service.PageService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/pages")
public class PageController {

    private final PageService pageService;
    private final BlockService blockService;
    private final PageLinkService pageLinkService;

    public PageController(PageService pageService, BlockService blockService, PageLinkService pageLinkService) {
        this.pageService = pageService;
        this.blockService = blockService;
        this.pageLinkService = pageLinkService;
    }

    @GetMapping
    public ResponseEntity<List<PageResponse>> listPages() {
        return ResponseEntity.ok(pageService.listPages());
    }

    @PostMapping
    public ResponseEntity<PageResponse> createPage(@Valid @RequestBody PageUpsertRequest request) {
        PageResponse response = pageService.createPage(request, null);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(response.id())
            .toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PageResponse> getPage(@PathVariable UUID id) {
        return ResponseEntity.ok(pageService.getPage(id));
    }

    @GetMapping("/{id}/backlinks")
    public ResponseEntity<List<BacklinkResponse>> listBacklinks(@PathVariable UUID id) {
        return ResponseEntity.ok(pageLinkService.listBacklinks(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PageResponse> updatePage(
        @PathVariable UUID id,
        @Valid @RequestBody PageUpsertRequest request
    ) {
        return ResponseEntity.ok(pageService.updatePage(id, request, null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePage(@PathVariable UUID id) {
        pageService.deletePage(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/autosave")
    public ResponseEntity<PageResponse> autosavePage(
        @PathVariable UUID id,
        @Valid @RequestBody PageAutosaveRequest request
    ) {
        return ResponseEntity.ok(pageService.autosavePage(id, request, null));
    }

    @PatchMapping("/{pageId}/blocks/reorder")
    public ResponseEntity<List<BlockResponse>> reorderBlocks(
        @PathVariable UUID pageId,
        @Valid @RequestBody BlockReorderRequest request
    ) {
        return ResponseEntity.ok(blockService.reorderBlocks(pageId, request, null));
    }
}
