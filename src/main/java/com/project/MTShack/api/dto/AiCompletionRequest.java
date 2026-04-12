package com.project.MTShack.api.dto;

import jakarta.validation.constraints.NotBlank;

public record AiCompletionRequest(
    @NotBlank String prompt,
    String model,
    Integer maxTokens,
    String systemPrompt
) {}
