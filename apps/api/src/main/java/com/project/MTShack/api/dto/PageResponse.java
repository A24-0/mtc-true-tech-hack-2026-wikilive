package com.project.MTShack.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record PageResponse(
    UUID id,
    String title,
    String description,
    UUID parentPageId,
    UUID createdFromTemplateId,
    long currentRevision,
    Instant lastAutosavedAt,
    UUID createdById,
    UUID updatedById,
    Instant createdAt,
    Instant updatedAt,
    List<BlockResponse> blocks
) {
}
