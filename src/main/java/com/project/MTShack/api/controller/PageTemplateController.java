package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageTemplateResponse;
import com.project.MTShack.api.dto.PageTemplateUpsertRequest;
import com.project.MTShack.api.dto.TemplateInstantiateRequest;
import com.project.MTShack.service.PageTemplateService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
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
@RequestMapping("/api/templates")
public class PageTemplateController {

    private final PageTemplateService pageTemplateService;

    public PageTemplateController(PageTemplateService pageTemplateService) {
        this.pageTemplateService = pageTemplateService;
    }

    @PostMapping
    public ResponseEntity<PageTemplateResponse> createTemplate(@Valid @RequestBody PageTemplateUpsertRequest request) {
        PageTemplateResponse response = pageTemplateService.createTemplate(request, null);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(response.id())
            .toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PageTemplateResponse> getTemplate(@PathVariable UUID id) {
        return ResponseEntity.ok(pageTemplateService.getTemplate(id));
    }

    @GetMapping
    public ResponseEntity<List<PageTemplateResponse>> listTemplates() {
        return ResponseEntity.ok(pageTemplateService.listTemplates());
    }

    @PutMapping("/{id}")
    public ResponseEntity<PageTemplateResponse> updateTemplate(
        @PathVariable UUID id,
        @Valid @RequestBody PageTemplateUpsertRequest request
    ) {
        return ResponseEntity.ok(pageTemplateService.updateTemplate(id, request, null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable UUID id) {
        pageTemplateService.deleteTemplate(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/instantiate")
    public ResponseEntity<PageResponse> instantiateTemplate(
        @PathVariable UUID id,
        @RequestBody(required = false) TemplateInstantiateRequest request
    ) {
        PageResponse response = pageTemplateService.instantiateTemplate(
            id,
            request != null ? request : new TemplateInstantiateRequest(null, null),
            null
        );
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
            .path("/api/pages/{id}")
            .buildAndExpand(response.id())
            .toUri();
        return ResponseEntity.created(location).body(response);
    }
}
