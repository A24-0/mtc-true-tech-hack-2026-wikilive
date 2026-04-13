package com.project.MTShack.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.MTShack.config.MwsTablesProperties;
import com.project.MTShack.domain.repository.TableEmbedRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.service.TablesProxyService;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class TablesProxyServiceImpl implements TablesProxyService {

    private static final Logger log = LoggerFactory.getLogger(TablesProxyServiceImpl.class);
    private static final String CACHE_KEY_PREFIX = "mws:table:";

    private final WebClient webClient;
    private final MwsTablesProperties mwsTablesProperties;
    private final StringRedisTemplate redisTemplate;
    private final TableEmbedRepository tableEmbedRepository;
    private final ObjectMapper objectMapper;

    public TablesProxyServiceImpl(
        WebClient webClient,
        MwsTablesProperties mwsTablesProperties,
        StringRedisTemplate redisTemplate,
        TableEmbedRepository tableEmbedRepository,
        ObjectMapper objectMapper
    ) {
        this.webClient = webClient;
        this.mwsTablesProperties = mwsTablesProperties;
        this.redisTemplate = redisTemplate;
        this.tableEmbedRepository = tableEmbedRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public JsonNode getTableData(String tableId, boolean forceRefresh) {
        String cacheKey = CACHE_KEY_PREFIX + tableId;

        if (!forceRefresh) {
            String cached = redisTemplate.opsForValue().get(cacheKey);
            if (StringUtils.hasText(cached)) {
                try {
                    return objectMapper.readTree(cached);
                } catch (JsonProcessingException e) {
                    log.warn("Failed to parse cached table data for {}", tableId);
                }
            }
        }

        JsonNode data = fetchFromMws("/datasheets/" + tableId + "/records", Map.of());
        cacheTableData(tableId, data);
        updateLastSyncedAt(tableId);
        return data;
    }

    @Override
    public JsonNode proxyGet(String path, Map<String, String> queryParams) {
        return fetchFromMws(path, queryParams);
    }

    public void syncTableEmbed(String externalTableId) {
        try {
            JsonNode data = fetchFromMws("/datasheets/" + externalTableId + "/records", Map.of());
            cacheTableData(externalTableId, data);
            updateLastSyncedAt(externalTableId);
            log.debug("Synced table embed: {}", externalTableId);
        } catch (Exception e) {
            log.warn("Failed to sync table embed {}: {}", externalTableId, e.getMessage());
        }
    }

    private JsonNode fetchFromMws(String path, Map<String, String> queryParams) {
        UriComponentsBuilder uriBuilder = UriComponentsBuilder
            .fromHttpUrl(mwsTablesProperties.getBaseUrl())
            .path(path);

        queryParams.forEach(uriBuilder::queryParam);

        try {
            String tokenValue = mwsTablesProperties.getTokenPrefix().isBlank()
                ? mwsTablesProperties.getApiToken()
                : mwsTablesProperties.getTokenPrefix() + " " + mwsTablesProperties.getApiToken();

            String response = webClient.get()
                .uri(uriBuilder.toUriString())
                .header(mwsTablesProperties.getTokenHeader(), tokenValue)
                .retrieve()
                .bodyToMono(String.class)
                .block();

            return objectMapper.readTree(response != null ? response : "{}");
        } catch (WebClientResponseException e) {
            log.error("MWS Tables API error: {} {}", e.getStatusCode(), e.getMessage());
            throw new BadRequestException("MWS Tables API returned error: " + e.getStatusCode());
        } catch (Exception e) {
            log.error("Failed to fetch from MWS Tables: {}", e.getMessage());
            throw new BadRequestException("Failed to connect to MWS Tables API");
        }
    }

    private void cacheTableData(String tableId, JsonNode data) {
        try {
            String json = objectMapper.writeValueAsString(data);
            redisTemplate.opsForValue().set(
                CACHE_KEY_PREFIX + tableId,
                json,
                Duration.ofSeconds(mwsTablesProperties.getCacheTtlSeconds())
            );
        } catch (JsonProcessingException e) {
            log.warn("Failed to cache table data for {}", tableId);
        }
    }

    void updateLastSyncedAt(String externalTableId) {
        tableEmbedRepository.findByExternalTableId(externalTableId).ifPresent(embed -> {
            embed.setLastSyncedAt(Instant.now());
            tableEmbedRepository.save(embed);
        });
    }
}
