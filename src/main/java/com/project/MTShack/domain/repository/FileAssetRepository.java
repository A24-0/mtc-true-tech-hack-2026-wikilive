package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.FileAsset;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileAssetRepository extends JpaRepository<FileAsset, UUID> {

    List<FileAsset> findByUploadedBy_IdOrderByCreatedAtDesc(UUID uploadedById);
}
