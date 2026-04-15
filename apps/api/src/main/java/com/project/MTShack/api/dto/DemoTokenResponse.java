package com.project.MTShack.api.dto;

import java.time.Instant;
import java.util.UUID;

public record DemoTokenResponse(String tokenType, String accessToken, UUID userId, Instant expiresAt) {
}
