package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.NotificationResponse;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.NotificationService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final ActorResolverService actorResolverService;

    public NotificationController(
        NotificationService notificationService,
        ActorResolverService actorResolverService
    ) {
        this.notificationService = notificationService;
        this.actorResolverService = actorResolverService;
    }

    /**
     * GET /api/notifications?page=0&size=20
     * Список уведомлений текущего пользователя, свежие первыми.
     */
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> listNotifications(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        UUID currentUserId = resolveCurrentUserId();
        return ResponseEntity.ok(notificationService.listNotifications(currentUserId, page, size));
    }

    /**
     * GET /api/notifications/unread-count
     * Количество непрочитанных уведомлений.
     */
    @GetMapping("/unread-count")
    public ResponseEntity<UnreadCountResponse> unreadCount() {
        UUID currentUserId = resolveCurrentUserId();
        long count = notificationService.countUnread(currentUserId);
        return ResponseEntity.ok(new UnreadCountResponse(count));
    }

    /**
     * PATCH /api/notifications/{id}/read
     * Пометить одно уведомление как прочитанное.
     */
    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markRead(@PathVariable UUID id) {
        UUID currentUserId = resolveCurrentUserId();
        return ResponseEntity.ok(notificationService.markRead(id, currentUserId));
    }

    /**
     * PATCH /api/notifications/read-all
     * Пометить все уведомления текущего пользователя как прочитанные.
     */
    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead() {
        UUID currentUserId = resolveCurrentUserId();
        notificationService.markAllRead(currentUserId);
        return ResponseEntity.noContent().build();
    }

    private UUID resolveCurrentUserId() {
        return actorResolverService.resolveRequiredActor(null).getId();
    }

    record UnreadCountResponse(long unread) {}
}
