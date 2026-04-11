package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.Comment;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, UUID> {

    List<Comment> findByPage_IdOrderByCreatedAtDesc(UUID pageId);

    List<Comment> findByPage_IdAndResolvedFalseOrderByCreatedAtDesc(UUID pageId);

    List<Comment> findByBlock_IdOrderByCreatedAtAsc(UUID blockId);
}
