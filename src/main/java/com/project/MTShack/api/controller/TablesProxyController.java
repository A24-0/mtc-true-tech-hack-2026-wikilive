package com.project.MTShack.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.project.MTShack.service.TablesProxyService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/proxy/tables")
public class TablesProxyController {

    private final TablesProxyService tablesProxyService;

    public TablesProxyController(TablesProxyService tablesProxyService) {
        this.tablesProxyService = tablesProxyService;
    }

    /**
     * Возвращает данные таблицы из Redis кэша (или загружает с MWS Tables при cache miss).
     * ?live=true — принудительно обновляет кэш.
     */
    @GetMapping("/{tableId}")
    public ResponseEntity<JsonNode> getTableData(
        @PathVariable String tableId,
        @RequestParam(defaultValue = "false") boolean live
    ) {
        return ResponseEntity.ok(tablesProxyService.getTableData(tableId, live));
    }

    /**
     * Принудительно обновляет кэш таблицы и возвращает свежие данные.
     */
    @PostMapping("/{tableId}/refresh")
    public ResponseEntity<JsonNode> refreshTableData(@PathVariable String tableId) {
        return ResponseEntity.ok(tablesProxyService.getTableData(tableId, true));
    }

    /**
     * Универсальный проксирующий эндпоинт: пробрасывает произвольные GET запросы к MWS Tables API.
     * Например: GET /api/proxy/tables/pass?path=/api/v1/tables&limit=25
     */
    @GetMapping("/pass")
    public ResponseEntity<JsonNode> proxyPass(
        @RequestParam String path,
        HttpServletRequest request
    ) {
        Map<String, String> queryParams = new HashMap<>();
        request.getParameterMap().forEach((key, values) -> {
            if (!"path".equals(key) && values.length > 0) {
                queryParams.put(key, values[0]);
            }
        });
        return ResponseEntity.ok(tablesProxyService.proxyGet(path, queryParams));
    }
}
