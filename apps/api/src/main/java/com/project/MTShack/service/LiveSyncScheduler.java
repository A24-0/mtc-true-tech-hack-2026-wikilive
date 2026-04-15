package com.project.MTShack.service;

import com.project.MTShack.domain.repository.TableEmbedRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class LiveSyncScheduler {

    private static final Logger log = LoggerFactory.getLogger(LiveSyncScheduler.class);

    private final TableEmbedRepository tableEmbedRepository;
    private final TablesProxyService tablesProxyService;

    public LiveSyncScheduler(
        TableEmbedRepository tableEmbedRepository,
        TablesProxyService tablesProxyService
    ) {
        this.tableEmbedRepository = tableEmbedRepository;
        this.tablesProxyService = tablesProxyService;
    }

    @Scheduled(fixedRateString = "${mws.tables.sync-rate-ms:300000}")
    public void syncActiveTables() {
        var activeEmbeds = tableEmbedRepository.findAll().stream()
            .filter(embed -> "active".equals(embed.getSyncStatus()))
            .toList();

        if (activeEmbeds.isEmpty()) {
            return;
        }

        log.info("Syncing {} active table embeds", activeEmbeds.size());
        activeEmbeds.forEach(embed ->
            tablesProxyService.syncTableEmbed(embed.getExternalTableId())
        );
    }
}
