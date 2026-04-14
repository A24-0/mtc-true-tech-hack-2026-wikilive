package com.project.MTShack.service;

import com.project.MTShack.api.dto.PageVersionResponse;
import java.util.List;
import java.util.UUID;

public interface PageVersioningService {

    void createVersionIfChanged(UUID pageId, UUID actorId);

    List<PageVersionResponse> listVersions(UUID pageId);

    PageVersionResponse restoreVersion(UUID pageId, UUID versionId, UUID actorId);
}
