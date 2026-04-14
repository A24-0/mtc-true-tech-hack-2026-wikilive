package com.project.MTShack.service;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;

public interface TablesProxyService {

    JsonNode getTableData(String tableId, boolean forceRefresh);

    JsonNode proxyGet(String path, Map<String, String> queryParams);

    void syncTableEmbed(String externalTableId);
}
