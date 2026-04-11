package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.PageLink;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PageLinkRepository extends JpaRepository<PageLink, UUID> {

    List<PageLink> findBySourcePage_IdOrderByCreatedAtDesc(UUID sourcePageId);

    List<PageLink> findByTargetPage_IdOrderByCreatedAtDesc(UUID targetPageId);
}
