package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.Block;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BlockRepository extends JpaRepository<Block, UUID> {

    List<Block> findByPage_IdOrderByPositionAsc(UUID pageId);

    List<Block> findByPage_IdAndParentBlockIsNullOrderByPositionAsc(UUID pageId);

    List<Block> findByPage_IdAndParentBlock_IdOrderByPositionAsc(UUID pageId, UUID parentBlockId);

    java.util.Optional<Block> findByIdAndPage_Id(UUID id, UUID pageId);

    @Modifying
    @Query(value = "delete from blocks where page_id = :pageId", nativeQuery = true)
    void deleteAllByPageId(@Param("pageId") UUID pageId);
}
