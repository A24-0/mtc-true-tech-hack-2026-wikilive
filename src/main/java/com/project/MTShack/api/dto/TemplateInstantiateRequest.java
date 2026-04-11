package com.project.MTShack.api.dto;

import java.util.UUID;

public record TemplateInstantiateRequest(
    String title,
    UUID parentPageId
) {
}
