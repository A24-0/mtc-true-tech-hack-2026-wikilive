package com.project.MTShack.api.dto;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.UUID;

public record PageTemplateResponse(
    UUID id,
    String name,
    String description,
    JsonNode snapshotData,
    boolean isActive,
    Instant createdAt,
    Instant updatedAt
) {
}
