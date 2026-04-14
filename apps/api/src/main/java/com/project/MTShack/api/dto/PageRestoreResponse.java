package com.project.MTShack.api.dto;

import java.util.UUID;

public record PageRestoreResponse(
    PageResponse page,
    UUID restoredFromVersionId,
    UUID newVersionId,
    long newVersionNo
) {
}
