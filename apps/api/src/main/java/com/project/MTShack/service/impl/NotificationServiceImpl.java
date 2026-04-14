package com.project.MTShack.service.impl;

import com.project.MTShack.api.dto.NotificationResponse;
import com.project.MTShack.domain.entity.Notification;
import com.project.MTShack.domain.entity.NotificationType;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.NotificationRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.service.NotificationService;
import jakarta.transaction.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

@Service
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationServiceImpl.class);

    private final NotificationRepository notificationRepository;
    private final PageRepository pageRepository;
    private final UserRepository userRepository;

    public NotificationServiceImpl(
        NotificationRepository notificationRepository,
        PageRepository pageRepository,
        UserRepository userRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.pageRepository = pageRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void notifyPageUpdated(UUID pageId, UUID actorId) {
        Page page = findPage(pageId);
        User actor = actorId != null ? findUser(actorId) : null;

        // не уведомляем владельца, если он сам же и обновил
        if (actor != null && Objects.equals(page.getCreatedBy().getId(), actor.getId())) {
            return;
        }

        String actorName = actor != null ? actor.getDisplayName() : "Система";
        String message = "Страница «" + page.getTitle() + "» обновлена пользователем " + actorName;

        persist(page.getCreatedBy(), NotificationType.PAGE_UPDATED, page, actor, message);
    }

    @Override
    public void notifyVersionRestored(UUID pageId, UUID actorId) {
        Page page = findPage(pageId);
        User actor = actorId != null ? findUser(actorId) : null;

        if (actor != null && Objects.equals(page.getCreatedBy().getId(), actor.getId())) {
            return;
        }

        String actorName = actor != null ? actor.getDisplayName() : "Система";
        String message = "Страница «" + page.getTitle() + "» восстановлена до предыдущей версии пользователем " + actorName;

        persist(page.getCreatedBy(), NotificationType.VERSION_RESTORED, page, actor, message);
    }

    @Override
    public void notifyCommentAdded(UUID pageId, UUID commentAuthorId) {
        Page page = findPage(pageId);
        User author = commentAuthorId != null ? findUser(commentAuthorId) : null;

        if (author != null && Objects.equals(page.getCreatedBy().getId(), author.getId())) {
            return;
        }

        String authorName = author != null ? author.getDisplayName() : "Кто-то";
        String message = authorName + " оставил комментарий на странице «" + page.getTitle() + "»";

        persist(page.getCreatedBy(), NotificationType.COMMENT_ADDED, page, author, message);
    }

    @Override
    public void notifyPageMentioned(UUID sourcePageId, UUID targetPageId, UUID actorId) {
        Page sourcePage = findPage(sourcePageId);
        Page targetPage = findPage(targetPageId);
        User actor = actorId != null ? findUser(actorId) : null;

        if (actor != null && Objects.equals(targetPage.getCreatedBy().getId(), actor.getId())) {
            return;
        }

        String actorName = actor != null ? actor.getDisplayName() : "Кто-то";
        String message = "Страница «" + sourcePage.getTitle() + "» упомянула вашу страницу «" + targetPage.getTitle() + "» — добавил " + actorName;

        persist(targetPage.getCreatedBy(), NotificationType.PAGE_MENTIONED, targetPage, actor, message);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<NotificationResponse> listNotifications(UUID recipientId, int page, int size) {
        return notificationRepository
            .findByRecipient_IdOrderByCreatedAtDesc(recipientId, PageRequest.of(page, size))
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public long countUnread(UUID recipientId) {
        return notificationRepository.countByRecipient_IdAndReadFalse(recipientId);
    }

    @Override
    public NotificationResponse markRead(UUID notificationId, UUID recipientId) {
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));

        if (!Objects.equals(notification.getRecipient().getId(), recipientId)) {
            throw new ResourceNotFoundException("Notification not found: " + notificationId);
        }

        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(Instant.now());
            notificationRepository.save(notification);
        }

        return toResponse(notification);
    }

    @Override
    public void markAllRead(UUID recipientId) {
        int updated = notificationRepository.markAllReadByRecipientId(recipientId);
        log.debug("Marked {} notifications as read for recipient {}", updated, recipientId);
    }

    private void persist(User recipient, NotificationType type, Page page, User actor, String message) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setPage(page);
        notification.setActor(actor);
        notification.setMessage(message);
        notificationRepository.save(notification);
    }

    private Page findPage(UUID pageId) {
        return pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));
    }

    private User findUser(UUID userId) {
        return userRepository.findByIdAndActiveTrue(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found or inactive: " + userId));
    }

    private NotificationResponse toResponse(Notification n) {
        UUID pageId = n.getPage() != null ? n.getPage().getId() : null;
        String pageTitle = n.getPage() != null ? n.getPage().getTitle() : null;
        UUID actorId = n.getActor() != null ? n.getActor().getId() : null;
        String actorName = n.getActor() != null ? n.getActor().getDisplayName() : null;

        return new NotificationResponse(
            n.getId(),
            n.getRecipient().getId(),
            n.getType(),
            pageId,
            pageTitle,
            actorId,
            actorName,
            n.getMessage(),
            n.isRead(),
            n.getReadAt(),
            n.getCreatedAt()
        );
    }
}
