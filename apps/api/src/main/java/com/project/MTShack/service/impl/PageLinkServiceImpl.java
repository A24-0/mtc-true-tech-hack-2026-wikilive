package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.api.dto.BacklinkResponse;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.PageLink;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.PageLinkRepository;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.service.PageLinkService;
import jakarta.transaction.Transactional;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class PageLinkServiceImpl implements PageLinkService {

    private static final Pattern WIKI_PAGE_LINK = Pattern.compile(
        "wikilive://page/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
    );

    private final PageLinkRepository pageLinkRepository;
    private final PageRepository pageRepository;
    private final UserRepository userRepository;

    public PageLinkServiceImpl(
        PageLinkRepository pageLinkRepository,
        PageRepository pageRepository,
        UserRepository userRepository
    ) {
        this.pageLinkRepository = pageLinkRepository;
        this.pageRepository = pageRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void accumulateWikiLinkTargets(JsonNode tiptapDocRoot, Set<UUID> sink) {
        collectLinkTargets(tiptapDocRoot, sink);
    }

    @Override
    @Transactional
    public void replaceOutgoingLinkTargets(UUID sourcePageId, UUID actorUserId, Set<UUID> targetPageIds) {
        pageLinkRepository.deleteBySourcePageId(sourcePageId);

        Page sourcePage = pageRepository.findById(sourcePageId).orElse(null);
        User actor = userRepository.findByIdAndActiveTrue(actorUserId).orElse(null);
        if (sourcePage == null || actor == null) {
            return;
        }

        for (UUID targetId : targetPageIds) {
            if (targetId.equals(sourcePageId)) {
                continue;
            }
            Page targetPage = pageRepository.findById(targetId).orElse(null);
            if (targetPage == null) {
                continue;
            }
            PageLink link = new PageLink();
            link.setSourcePage(sourcePage);
            link.setTargetPage(targetPage);
            link.setCreatedBy(actor);
            pageLinkRepository.save(link);
        }
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<BacklinkResponse> listBacklinks(UUID targetPageId) {
        List<PageLink> links = pageLinkRepository.findByTargetPage_IdOrderByCreatedAtDesc(targetPageId);
        List<BacklinkResponse> out = new ArrayList<>(links.size());
        for (PageLink pl : links) {
            Page src = pl.getSourcePage();
            out.add(new BacklinkResponse(src.getId(), src.getTitle(), pl.getCreatedAt()));
        }
        return out;
    }

    private static void collectLinkTargets(JsonNode node, Set<UUID> out) {
        if (node == null || node.isNull()) {
            return;
        }
        if (node.isObject()) {
            JsonNode marks = node.get("marks");
            if (marks != null && marks.isArray()) {
                for (JsonNode mark : marks) {
                    if (!"link".equals(textOrNull(mark.get("type")))) {
                        continue;
                    }
                    JsonNode attrs = mark.get("attrs");
                    if (attrs == null || !attrs.isObject()) {
                        continue;
                    }
                    String href = textOrNull(attrs.get("href"));
                    if (href != null) {
                        Matcher m = WIKI_PAGE_LINK.matcher(href.trim());
                        if (m.find()) {
                            try {
                                out.add(UUID.fromString(m.group(1)));
                            } catch (IllegalArgumentException ignored) {
                                // skip malformed uuid
                            }
                        }
                    }
                }
            }
            JsonNode content = node.get("content");
            if (content != null && content.isArray()) {
                for (JsonNode child : content) {
                    collectLinkTargets(child, out);
                }
            }
        } else if (node.isArray()) {
            for (JsonNode child : node) {
                collectLinkTargets(child, out);
            }
        }
    }

    private static String textOrNull(JsonNode n) {
        return n != null && n.isTextual() ? n.asText() : null;
    }
}
