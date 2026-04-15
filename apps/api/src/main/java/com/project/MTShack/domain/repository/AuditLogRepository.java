package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.AuditLog;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    List<AuditLog> findByReferenceTypeAndReferenceIdOrderByOccurredAtDesc(String referenceType, UUID referenceId);

    List<AuditLog> findByUser_IdOrderByOccurredAtDesc(UUID userId);
}
