package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.CommentRequest;
import com.project.MTShack.api.dto.CommentResponse;
import com.project.MTShack.domain.entity.Block;
import com.project.MTShack.domain.entity.Comment;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.BlockRepository;
import com.project.MTShack.domain.repository.CommentRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.exception.UnauthorizedException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.CommentService;
import com.project.MTShack.service.NotificationService;
import jakarta.transaction.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
@Transactional
public class CommentServiceImpl implements CommentService {

    private final CommentRepository commentRepository;
    private final PageRepository pageRepository;
    private final BlockRepository blockRepository;
    private final ActorResolverService actorResolverService;
    private final NotificationService notificationService;

    public CommentServiceImpl(
        CommentRepository commentRepository,
        PageRepository pageRepository,
        BlockRepository blockRepository,
        ActorResolverService actorResolverService,
        NotificationService notificationService
    ) {
        this.commentRepository = commentRepository;
        this.pageRepository = pageRepository;
        this.blockRepository = blockRepository;
        this.actorResolverService = actorResolverService;
        this.notificationService = notificationService;
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<CommentResponse> listPageComments(UUID pageId) {
        return commentRepository.findByPage_IdOrderByCreatedAtDesc(pageId).stream()
            .filter(c -> c.getParentComment() == null)
            .map(this::toResponse)
            .toList();
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<CommentResponse> listUnresolvedPageComments(UUID pageId) {
        return commentRepository.findByPage_IdAndResolvedFalseOrderByCreatedAtDesc(pageId).stream()
            .filter(c -> c.getParentComment() == null)
            .map(this::toResponse)
            .toList();
    }

    @Override
    public CommentResponse createComment(UUID pageId, CommentRequest request, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        Page page = findPage(pageId);

        Comment comment = new Comment();
        comment.setPage(page);
        comment.setAuthorUser(actor);
        comment.setBody(request.body());
        comment.setAnchor(normalizeAnchorJson(request.anchor()));

        if (request.blockId() != null) {
            Block block = blockRepository.findById(request.blockId())
                .orElseThrow(() -> new ResourceNotFoundException("Block not found: " + request.blockId()));
            comment.setBlock(block);
        }

        if (request.parentCommentId() != null) {
            Comment parent = commentRepository.findById(request.parentCommentId())
                .orElseThrow(() -> new ResourceNotFoundException("Parent comment not found: " + request.parentCommentId()));
            if (!parent.getPage().getId().equals(pageId)) {
                throw new BadRequestException("Parent comment does not belong to this page");
            }
            comment.setParentComment(parent);
        }

        Comment saved = commentRepository.save(comment);
        notificationService.notifyCommentAdded(pageId, actor.getId());
        return toResponse(saved);
    }

    @Override
    public CommentResponse updateComment(UUID commentId, String body, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        Comment comment = findComment(commentId);

        if (!comment.getAuthorUser().getId().equals(actor.getId())) {
            throw new UnauthorizedException("Only the author can edit this comment");
        }

        comment.setBody(body);
        return toResponse(commentRepository.save(comment));
    }

    @Override
    public void deleteComment(UUID commentId, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        Comment comment = findComment(commentId);

        if (!comment.getAuthorUser().getId().equals(actor.getId())) {
            throw new UnauthorizedException("Only the author can delete this comment");
        }

        commentRepository.delete(comment);
    }

    @Override
    public CommentResponse resolveComment(UUID commentId, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);
        Comment comment = findComment(commentId);

        comment.setResolved(true);
        comment.setResolvedBy(actor);
        comment.setResolvedAt(Instant.now());
        return toResponse(commentRepository.save(comment));
    }

    @Override
    public CommentResponse unresolveComment(UUID commentId, UUID actorId) {
        actorResolverService.resolveRequiredActor(actorId);
        Comment comment = findComment(commentId);

        comment.setResolved(false);
        comment.setResolvedBy(null);
        comment.setResolvedAt(null);
        return toResponse(commentRepository.save(comment));
    }

    private Page findPage(UUID pageId) {
        return pageRepository.findById(pageId)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + pageId));
    }

    private Comment findComment(UUID commentId) {
        return commentRepository.findById(commentId)
            .orElseThrow(() -> new ResourceNotFoundException("Comment not found: " + commentId));
    }

    /**
     * JSON {@code "anchor": null} даёт JsonNode «JSON null», а не SQL NULL — в jsonb это значение с типом
     * {@code null}, из‑за чего падает check {@code anchor is null or jsonb_typeof(anchor) = 'object'}.
     * В сущность пишем только Java {@code null} (SQL NULL) или настоящий JSON-объект.
     */
    private static JsonNode normalizeAnchorJson(JsonNode anchor) {
        if (anchor == null || anchor.isNull() || anchor.isMissingNode()) {
            return null;
        }
        return anchor;
    }

    private CommentResponse toResponse(Comment c) {
        List<CommentResponse> replies = c.getReplies().stream()
            .map(this::toResponse)
            .toList();

        return new CommentResponse(
            c.getId(),
            c.getPage().getId(),
            c.getBlock() != null ? c.getBlock().getId() : null,
            c.getParentComment() != null ? c.getParentComment().getId() : null,
            c.getAuthorUser().getId(),
            c.getAuthorUser().getDisplayName(),
            c.getBody(),
            c.getAnchor(),
            c.isResolved(),
            c.getResolvedBy() != null ? c.getResolvedBy().getId() : null,
            c.getResolvedAt(),
            replies,
            c.getCreatedAt(),
            c.getUpdatedAt()
        );
    }
}
