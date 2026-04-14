package com.project.MTShack.api.dto;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CommentResponse(
    UUID id,
    UUID pageId,
    UUID blockId,
    UUID parentCommentId,
    UUID authorUserId,
    String authorDisplayName,
    String body,
    JsonNode anchor,
    boolean resolved,
    UUID resolvedBy,
    Instant resolvedAt,
    List<CommentResponse> replies,
    Instant createdAt,
    Instant updatedAt
) {}
