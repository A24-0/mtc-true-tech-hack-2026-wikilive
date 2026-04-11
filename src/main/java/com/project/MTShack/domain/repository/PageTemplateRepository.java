package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.PageTemplate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PageTemplateRepository extends JpaRepository<PageTemplate, UUID> {

    List<PageTemplate> findAllByOrderByNameAsc();

    List<PageTemplate> findByActiveTrueOrderByNameAsc();
}
