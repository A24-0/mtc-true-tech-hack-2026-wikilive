package com.project.MTShack.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record BlockResponse(
    UUID id,
    UUID pageId,
    UUID parentBlockId,
    String blockType,
    JsonNode content,
    BigDecimal position,
    UUID fileAssetId,
    UUID createdById,
    UUID updatedById,
    Instant createdAt,
    Instant updatedAt
) {
}
