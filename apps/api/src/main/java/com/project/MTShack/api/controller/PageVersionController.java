package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.PageRestoreResponse;
import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageVersionResponse;
import com.project.MTShack.service.PageService;
import com.project.MTShack.service.PageVersioningService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pages/{pageId}/versions")
public class PageVersionController {

    private final PageVersioningService pageVersioningService;
    private final PageService pageService;

    public PageVersionController(PageVersioningService pageVersioningService, PageService pageService) {
        this.pageVersioningService = pageVersioningService;
        this.pageService = pageService;
    }

    @GetMapping
    public ResponseEntity<List<PageVersionResponse>> listVersions(@PathVariable UUID pageId) {
        return ResponseEntity.ok(pageVersioningService.listVersions(pageId));
    }

    @PostMapping("/{versionId}/restore")
    public ResponseEntity<PageRestoreResponse> restoreVersion(
        @PathVariable UUID pageId,
        @PathVariable UUID versionId
    ) {
        PageVersionResponse newVersion = pageVersioningService.restoreVersion(pageId, versionId, null);
        PageResponse page = pageService.getPage(pageId);
        return ResponseEntity.ok(new PageRestoreResponse(page, versionId, newVersion.id(), newVersion.versionNo()));
    }
}
