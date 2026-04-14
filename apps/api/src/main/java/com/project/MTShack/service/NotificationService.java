package com.project.MTShack.service;

import com.project.MTShack.api.dto.NotificationResponse;
import java.util.List;
import java.util.UUID;

public interface NotificationService {

    // --- publish side (вызывается из других сервисов) ---

    void notifyPageUpdated(UUID pageId, UUID actorId);

    void notifyVersionRestored(UUID pageId, UUID actorId);

    void notifyCommentAdded(UUID pageId, UUID commentAuthorId);

    void notifyPageMentioned(UUID sourcePageId, UUID targetPageId, UUID actorId);

    // --- consume side (REST) ---

    List<NotificationResponse> listNotifications(UUID recipientId, int page, int size);

    long countUnread(UUID recipientId);

    NotificationResponse markRead(UUID notificationId, UUID recipientId);

    void markAllRead(UUID recipientId);
}
