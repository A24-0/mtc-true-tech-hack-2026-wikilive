package com.project.MTShack.api.dto;

public record AppStatusResponse(
    String appName,
    String status,
    String message
) {
}
