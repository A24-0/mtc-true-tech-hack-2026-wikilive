package com.project.MTShack.api.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record PageTemplateUpsertRequest(
    @NotBlank(message = "name is required")
    String name,
    String description,
    @NotNull(message = "snapshotData is required")
    JsonNode snapshotData,
    @NotNull(message = "isActive is required")
    Boolean isActive
) {
}
