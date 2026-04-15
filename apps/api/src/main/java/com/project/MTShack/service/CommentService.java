package com.project.MTShack.service;

import com.project.MTShack.api.dto.CommentRequest;
import com.project.MTShack.api.dto.CommentResponse;
import java.util.List;
import java.util.UUID;

public interface CommentService {

    List<CommentResponse> listPageComments(UUID pageId);

    List<CommentResponse> listUnresolvedPageComments(UUID pageId);

    CommentResponse createComment(UUID pageId, CommentRequest request, UUID actorId);

    CommentResponse updateComment(UUID commentId, String body, UUID actorId);

    void deleteComment(UUID commentId, UUID actorId);

    CommentResponse resolveComment(UUID commentId, UUID actorId);

    CommentResponse unresolveComment(UUID commentId, UUID actorId);
}
