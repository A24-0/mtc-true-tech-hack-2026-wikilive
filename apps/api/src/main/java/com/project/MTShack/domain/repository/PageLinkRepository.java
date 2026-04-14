package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.PageLink;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PageLinkRepository extends JpaRepository<PageLink, UUID> {

    List<PageLink> findBySourcePage_IdOrderByCreatedAtDesc(UUID sourcePageId);

    List<PageLink> findByTargetPage_IdOrderByCreatedAtDesc(UUID targetPageId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from PageLink pl where pl.sourcePage.id = :sourcePageId")
    void deleteBySourcePageId(@Param("sourcePageId") UUID sourcePageId);
}
