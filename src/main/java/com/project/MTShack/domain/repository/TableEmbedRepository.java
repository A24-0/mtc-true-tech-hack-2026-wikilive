package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.TableEmbed;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TableEmbedRepository extends JpaRepository<TableEmbed, UUID> {

    Optional<TableEmbed> findByBlock_Id(UUID blockId);

    Optional<TableEmbed> findByExternalTableId(String externalTableId);
}
