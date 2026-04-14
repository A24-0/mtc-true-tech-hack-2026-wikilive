package com.project.MTShack.api.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record AutosaveBlockRequest(
    UUID id,
    UUID parentBlockId,
    @NotBlank(message = "blockType is required")
    String blockType,
    @NotNull(message = "content is required")
    JsonNode content,
    @NotNull(message = "position is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "position must be greater than or equal to 0")
    BigDecimal position,
    UUID fileAssetId
) {
}
