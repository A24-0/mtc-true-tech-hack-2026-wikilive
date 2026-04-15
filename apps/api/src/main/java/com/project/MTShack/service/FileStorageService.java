package com.project.MTShack.service;

import com.project.MTShack.api.dto.FileAssetResponse;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {

    FileAssetResponse upload(MultipartFile file, UUID actorId);

    FileAssetResponse getAsset(UUID fileId);

    String generateDownloadUrl(UUID fileId);

    InputStream downloadStream(UUID fileId);

    void delete(UUID fileId, UUID actorId);
}
