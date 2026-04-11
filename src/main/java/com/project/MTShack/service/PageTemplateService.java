package com.project.MTShack.service;

import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageTemplateResponse;
import com.project.MTShack.api.dto.PageTemplateUpsertRequest;
import com.project.MTShack.api.dto.TemplateInstantiateRequest;
import java.util.List;
import java.util.UUID;

public interface PageTemplateService {

    PageTemplateResponse createTemplate(PageTemplateUpsertRequest request, UUID actorId);

    PageTemplateResponse getTemplate(UUID id);

    List<PageTemplateResponse> listTemplates();

    PageTemplateResponse updateTemplate(UUID id, PageTemplateUpsertRequest request, UUID actorId);

    void deleteTemplate(UUID id);

    PageResponse instantiateTemplate(UUID id, TemplateInstantiateRequest request, UUID actorId);
}
