package com.project.MTShack.api.dto;

import java.time.Instant;
import java.util.UUID;

public record BacklinkResponse(UUID sourcePageId, String sourceTitle, Instant linkedAt) {
}
