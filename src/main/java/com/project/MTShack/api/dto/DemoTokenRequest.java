package com.project.MTShack.api.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record DemoTokenRequest(@NotNull UUID userId) {
}
