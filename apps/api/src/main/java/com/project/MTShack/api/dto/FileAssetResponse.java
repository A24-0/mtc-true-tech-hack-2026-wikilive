package com.project.MTShack.api.dto;

import java.time.Instant;
import java.util.UUID;

public record FileAssetResponse(
    UUID id,
    String originalFilename,
    String mimeType,
    long sizeBytes,
    String url,
    UUID uploadedBy,
    Instant createdAt
) {}
