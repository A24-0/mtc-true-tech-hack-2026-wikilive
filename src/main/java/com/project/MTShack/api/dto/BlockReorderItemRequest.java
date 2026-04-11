package com.project.MTShack.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record BlockReorderItemRequest(
    @NotNull(message = "blockId is required")
    UUID blockId,
    UUID parentBlockId,
    @NotNull(message = "position is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "position must be greater than or equal to 0")
    BigDecimal position
) {
}
