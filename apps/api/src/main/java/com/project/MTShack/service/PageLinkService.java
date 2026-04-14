package com.project.MTShack.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.BacklinkResponse;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface PageLinkService {

    void accumulateWikiLinkTargets(JsonNode tiptapDocRoot, Set<UUID> sink);

    void replaceOutgoingLinkTargets(UUID sourcePageId, UUID actorUserId, Set<UUID> targetPageIds);

    List<BacklinkResponse> listBacklinks(UUID targetPageId);
}
