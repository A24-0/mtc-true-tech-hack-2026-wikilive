package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.CommentRequest;
import com.project.MTShack.api.dto.CommentResponse;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.CommentService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CommentController {

    private final CommentService commentService;
    private final ActorResolverService actorResolverService;

    public CommentController(CommentService commentService, ActorResolverService actorResolverService) {
        this.commentService = commentService;
        this.actorResolverService = actorResolverService;
    }

    @GetMapping("/pages/{pageId}/comments")
    public ResponseEntity<List<CommentResponse>> listComments(
        @PathVariable UUID pageId,
        @RequestParam(defaultValue = "false") boolean unresolvedOnly
    ) {
        List<CommentResponse> comments = unresolvedOnly
            ? commentService.listUnresolvedPageComments(pageId)
            : commentService.listPageComments(pageId);
        return ResponseEntity.ok(comments);
    }

    @PostMapping("/pages/{pageId}/comments")
    public ResponseEntity<CommentResponse> createComment(
        @PathVariable UUID pageId,
        @Valid @RequestBody CommentRequest request
    ) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(commentService.createComment(pageId, request, actorId));
    }

    @PatchMapping("/comments/{commentId}")
    public ResponseEntity<CommentResponse> updateComment(
        @PathVariable UUID commentId,
        @RequestBody UpdateBodyRequest request
    ) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        return ResponseEntity.ok(commentService.updateComment(commentId, request.body(), actorId));
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable UUID commentId) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        commentService.deleteComment(commentId, actorId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/comments/{commentId}/resolve")
    public ResponseEntity<CommentResponse> resolveComment(@PathVariable UUID commentId) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        return ResponseEntity.ok(commentService.resolveComment(commentId, actorId));
    }

    @PostMapping("/comments/{commentId}/unresolve")
    public ResponseEntity<CommentResponse> unresolveComment(@PathVariable UUID commentId) {
        UUID actorId = actorResolverService.resolveRequiredActor(null).getId();
        return ResponseEntity.ok(commentService.unresolveComment(commentId, actorId));
    }

    record UpdateBodyRequest(String body) {}
}
