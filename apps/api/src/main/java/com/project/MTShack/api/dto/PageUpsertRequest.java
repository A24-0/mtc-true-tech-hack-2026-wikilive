package com.project.MTShack.api.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public record PageUpsertRequest(
    @NotBlank(message = "title is required")
    String title,
    UUID parentPageId,
    UUID createdFromTemplateId
) {
}
