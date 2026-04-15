package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.project.MTShack.domain.entity.AuditLog;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.AuditLogRepository;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.AuditLoggingService;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLoggingServiceImpl implements AuditLoggingService {

    private final AuditLogRepository auditLogRepository;
    private final ActorResolverService actorResolverService;
    private final EntityManager entityManager;

    public AuditLoggingServiceImpl(
        AuditLogRepository auditLogRepository,
        ActorResolverService actorResolverService,
        EntityManager entityManager
    ) {
        this.auditLogRepository = auditLogRepository;
        this.actorResolverService = actorResolverService;
        this.entityManager = entityManager;
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logMutation(String action, String referenceType, UUID referenceId, JsonNode payload, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);

        AuditLog auditLog = new AuditLog();
        auditLog.setUser(actor);
        auditLog.setAction(action);
        auditLog.setReferenceType(referenceType);
        auditLog.setReferenceId(referenceId);
        auditLog.setPayload(copyPayload(payload));

        AuditLog persistedAuditLog = auditLogRepository.saveAndFlush(auditLog);
        entityManager.detach(persistedAuditLog);
    }

    private JsonNode copyPayload(JsonNode payload) {
        return payload == null ? JsonNodeFactory.instance.objectNode() : payload.deepCopy();
    }
}
