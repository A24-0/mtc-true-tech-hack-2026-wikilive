package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.PageVersion;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PageVersionRepository extends JpaRepository<PageVersion, UUID> {

    List<PageVersion> findByPage_IdOrderByVersionNoDesc(UUID pageId);

    Optional<PageVersion> findTopByPage_IdOrderByVersionNoDesc(UUID pageId);

    Optional<PageVersion> findByIdAndPage_Id(UUID id, UUID pageId);
}
