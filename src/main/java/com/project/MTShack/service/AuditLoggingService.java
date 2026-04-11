package com.project.MTShack.service;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.UUID;

public interface AuditLoggingService {

    void logMutation(String action, String referenceType, UUID referenceId, JsonNode payload, UUID actorId);
}
