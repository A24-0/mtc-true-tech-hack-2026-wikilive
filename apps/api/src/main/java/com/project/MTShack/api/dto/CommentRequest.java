package com.project.MTShack.api.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public record CommentRequest(
    @NotBlank String body,
    UUID blockId,
    UUID parentCommentId,
    JsonNode anchor
) {}
