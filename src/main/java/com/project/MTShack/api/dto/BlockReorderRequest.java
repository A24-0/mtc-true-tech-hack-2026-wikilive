package com.project.MTShack.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record BlockReorderRequest(
    @NotEmpty(message = "items must not be empty")
    @Valid
    List<BlockReorderItemRequest> items
) {
}
