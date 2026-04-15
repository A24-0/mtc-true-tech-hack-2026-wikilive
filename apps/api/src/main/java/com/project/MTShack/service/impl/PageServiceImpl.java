package com.project.MTShack.service.impl;

import com.project.MTShack.api.dto.BlockResponse;
import com.project.MTShack.api.dto.PageAutosaveRequest;
import com.project.MTShack.api.dto.PageResponse;
import com.project.MTShack.api.dto.PageUpsertRequest;
import com.project.MTShack.domain.entity.Page;
import com.project.MTShack.domain.entity.PageTemplate;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.PageRepository;
import com.project.MTShack.domain.repository.PageTemplateRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.service.ActorResolverService;
import com.project.MTShack.service.BlockService;
import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.service.NotificationService;
import com.project.MTShack.service.PageLinkService;
import com.project.MTShack.service.PageService;
import com.project.MTShack.service.PageVersioningService;
import jakarta.transaction.Transactional;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
@Transactional
public class PageServiceImpl implements PageService {

    private final PageRepository pageRepository;
    private final PageTemplateRepository pageTemplateRepository;
    private final ActorResolverService actorResolverService;
    private final BlockService blockService;
    private final PageVersioningService pageVersioningService;
    private final NotificationService notificationService;
    private final PageLinkService pageLinkService;

    public PageServiceImpl(
        PageRepository pageRepository,
        PageTemplateRepository pageTemplateRepository,
        ActorResolverService actorResolverService,
        BlockService blockService,
        PageVersioningService pageVersioningService,
        NotificationService notificationService,
        PageLinkService pageLinkService
    ) {
        this.pageRepository = pageRepository;
        this.pageTemplateRepository = pageTemplateRepository;
        this.actorResolverService = actorResolverService;
        this.blockService = blockService;
        this.pageVersioningService = pageVersioningService;
        this.notificationService = notificationService;
        this.pageLinkService = pageLinkService;
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<PageResponse> listPages() {
        return pageRepository.findByParentPageIsNullOrderByCreatedAtAsc()
            .stream()
            .map(p -> toPageResponse(p, List.of()))
            .toList();
    }

    @Override
    public PageResponse createPage(PageUpsertRequest request, UUID actorId) {
        User actor = actorResolverService.resolveRequiredActor(actorId);

        Page page = new Page();
        page.setCreatedBy(actor);
        applyPageUpsert(page, request, false);

        Page savedPage = pageRepository.save(page);
        pageVersioningService.createVersionIfChanged(savedPage.getId(), actor.getId());
        return toPageResponse(savedPage, List.of());
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public PageResponse getPage(UUID id) {
        Page page = getPageEntity(id);
        return toPageResponse(page, blockService.listBlocksByPage(id));
    }

    @Override
    public PageResponse updatePage(UUID id, PageUpsertRequest request, UUID actorId) {
        Page page = getPageEntity(id);
        User actor = actorResolverService.resolveOptionalActor(actorId, page.getCreatedBy());

        applyPageUpsert(page, request, true);
        if (actor != null) {
            page.setUpdatedBy(actor);
        }

        Page savedPage = pageRepository.save(page);
        UUID actorIdForVersion = actor != null ? actor.getId() : null;
        pageVersioningService.createVersionIfChanged(savedPage.getId(), actorIdForVersion);
        notificationService.notifyPageUpdated(savedPage.getId(), actorIdForVersion);
        return toPageResponse(savedPage, blockService.listBlocksByPage(savedPage.getId()));
    }

    @Override
    public void deletePage(UUID id) {
        Page page = getPageEntity(id);
        pageRepository.delete(page);
    }

    @Override
    public PageResponse autosavePage(UUID id, PageAutosaveRequest request, UUID actorId) {
        Page page = getPageEntity(id);
        User actor = actorResolverService.resolveOptionalActor(actorId, page.getCreatedBy());

        page.setTitle(request.title().trim());
        page.setDescription(request.description() != null ? request.description().trim() : "");
        page.setCurrentRevision(request.currentRevision());
        page.setLastAutosavedAt(request.lastAutosavedAt() != null ? request.lastAutosavedAt() : Instant.now());
        if (actor != null) {
            page.setUpdatedBy(actor);
        }

        pageRepository.save(page);

        List<BlockResponse> blocks = request.blocks() == null
            ? blockService.listBlocksByPage(id)
            : blockService.upsertBlocksForAutosave(id, request.blocks(), actorId);

        UUID actorIdForAutosave = actor != null ? actor.getId() : null;
        if (request.blocks() != null) {
            UUID linkActor = actorIdForAutosave != null ? actorIdForAutosave : page.getCreatedBy().getId();
            Set<UUID> wikiTargets = new LinkedHashSet<>();
            for (var block : request.blocks()) {
                if (!"wikilive_tiptap_v1".equals(block.blockType()) || block.content() == null) {
                    continue;
                }
                JsonNode doc = block.content().get("doc");
                if (doc != null && !doc.isNull()) {
                    pageLinkService.accumulateWikiLinkTargets(doc, wikiTargets);
                }
            }
            pageLinkService.replaceOutgoingLinkTargets(page.getId(), linkActor, wikiTargets);
        }

        pageVersioningService.createVersionIfChanged(id, actorIdForAutosave);
        notificationService.notifyPageUpdated(id, actorIdForAutosave);

        return toPageResponse(page, blocks);
    }

    private void applyPageUpsert(Page page, PageUpsertRequest request, boolean updating) {
        if (updating && Objects.equals(page.getId(), request.parentPageId())) {
            throw new BadRequestException("A page cannot be its own parent.");
        }

        page.setTitle(request.title().trim());
        page.setParentPage(resolveParentPage(request.parentPageId(), page.getId()));
        page.setCreatedFromTemplate(resolveTemplate(request.createdFromTemplateId()));
    }

    private Page resolveParentPage(UUID parentPageId, UUID currentPageId) {
        if (parentPageId == null) {
            return null;
        }

        if (Objects.equals(parentPageId, currentPageId)) {
            throw new BadRequestException("A page cannot be its own parent.");
        }

        return pageRepository.findById(parentPageId)
            .orElseThrow(() -> new BadRequestException("Parent page not found: " + parentPageId));
    }

    private PageTemplate resolveTemplate(UUID templateId) {
        if (templateId == null) {
            return null;
        }

        return pageTemplateRepository.findById(templateId)
            .orElseThrow(() -> new BadRequestException("Page template not found: " + templateId));
    }

    private Page getPageEntity(UUID id) {
        return pageRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Page not found: " + id));
    }

    private PageResponse toPageResponse(Page page, List<BlockResponse> blocks) {
        UUID parentPageId = page.getParentPage() != null ? page.getParentPage().getId() : null;
        UUID templateId = page.getCreatedFromTemplate() != null ? page.getCreatedFromTemplate().getId() : null;
        UUID updatedById = page.getUpdatedBy() != null ? page.getUpdatedBy().getId() : null;

        return new PageResponse(
            page.getId(),
            page.getTitle(),
            page.getDescription() != null ? page.getDescription() : "",
            parentPageId,
            templateId,
            page.getCurrentRevision(),
            page.getLastAutosavedAt(),
            page.getCreatedBy().getId(),
            updatedById,
            page.getCreatedAt(),
            page.getUpdatedAt(),
            blocks
        );
    }
}
