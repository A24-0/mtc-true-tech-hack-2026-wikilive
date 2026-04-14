package com.project.MTShack.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.Instant;
import java.util.List;

public record PageAutosaveRequest(
    @NotBlank(message = "title is required")
    String title,
    String description,
    @NotNull(message = "currentRevision is required")
    @PositiveOrZero(message = "currentRevision must be greater than or equal to 0")
    Long currentRevision,
    @Valid
    List<AutosaveBlockRequest> blocks,
    Instant lastAutosavedAt
) {
}
