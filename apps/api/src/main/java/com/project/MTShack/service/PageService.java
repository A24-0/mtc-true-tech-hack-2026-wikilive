package com.project.MTShack.service;

import com.project.MTShack.api.dto.PageAutosaveRequest;
import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageUpsertRequest;
import java.util.List;
import java.util.UUID;

public interface PageService {

    List<PageResponse> listPages();

    PageResponse createPage(PageUpsertRequest request, UUID actorId);

    PageResponse getPage(UUID id);

    PageResponse updatePage(UUID id, PageUpsertRequest request, UUID actorId);

    void deletePage(UUID id);

    PageResponse autosavePage(UUID id, PageAutosaveRequest request, UUID actorId);
}
