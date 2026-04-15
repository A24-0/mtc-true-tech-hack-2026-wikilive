package com.project.MTShack.api.dto;

import com.project.MTShack.domain.entity.NotificationType;
import java.time.Instant;
import java.util.UUID;

public record NotificationResponse(
    UUID id,
    UUID recipientId,
    NotificationType type,
    UUID pageId,
    String pageTitle,
    UUID actorId,
    String actorDisplayName,
    String message,
    boolean read,
    Instant readAt,
    Instant createdAt
) {}
