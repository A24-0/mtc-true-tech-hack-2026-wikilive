package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.FileAssetResponse;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.FileStorageService;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService fileStorageService;
    private final ActorResolverService actorResolverService;

    public FileController(FileStorageService fileStorageService, ActorResolverService actorResolverService) {
        this.fileStorageService = fileStorageService;
        this.actorResolverService = actorResolverService;
    }

    @PostMapping("/upload")
    public ResponseEntity<FileAssetResponse> upload(@RequestParam("file") MultipartFile file) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(fileStorageService.upload(file, actorId));
    }

    @GetMapping("/{fileId}")
    public ResponseEntity<FileAssetResponse> getAsset(@PathVariable UUID fileId) {
        return ResponseEntity.ok(fileStorageService.getAsset(fileId));
    }

    @GetMapping("/{fileId}/download")
    public ResponseEntity<InputStreamResource> download(@PathVariable UUID fileId) {
        FileAssetResponse asset = fileStorageService.getAsset(fileId);
        InputStream stream = fileStorageService.downloadStream(fileId);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + asset.originalFilename() + "\"")
            .contentType(MediaType.parseMediaType(asset.mimeType()))
            .body(new InputStreamResource(stream));
    }

    @DeleteMapping("/{fileId}")
    public ResponseEntity<Void> delete(@PathVariable UUID fileId) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        fileStorageService.delete(fileId, actorId);
        return ResponseEntity.noContent().build();
    }
}
