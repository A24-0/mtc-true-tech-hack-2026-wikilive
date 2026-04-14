package com.project.MTShack.api.dto;

import java.time.Instant;
import java.util.UUID;

public record PageVersionResponse(
    UUID id,
    UUID pageId,
    long versionNo,
    UUID createdById,
    UUID restoredFromVersionId,
    Instant createdAt
) {
}
