package com.project.MTShack.api.dto;

public record AiCompletionResponse(
    String content,
    String model,
    int promptTokens,
    int completionTokens,
    int totalTokens
) {}
