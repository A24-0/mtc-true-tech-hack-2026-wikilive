package com.project.MTShack.api.dto;

import java.time.Instant;
import java.util.UUID;

public record AuthResponse(
    String tokenType,
    String token,
    UUID userId,
    String email,
    String displayName,
    Instant expiresAt
) {}
