package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.Page;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PageRepository extends JpaRepository<Page, UUID> {

    List<Page> findByParentPageIsNullOrderByCreatedAtAsc();

    List<Page> findByParentPage_IdOrderByCreatedAtAsc(UUID parentPageId);
}
