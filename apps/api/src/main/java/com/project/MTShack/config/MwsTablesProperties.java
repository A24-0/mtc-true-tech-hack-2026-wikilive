package com.project.MTShack.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "mws.tables")
@Getter
@Setter
public class MwsTablesProperties {

    private String baseUrl = "https://tables.mws.ru/fusion/v1";
    private String apiToken = "";
    private String tokenHeader = "Authorization";
    private String tokenPrefix = "Bearer";
    private int cacheTtlSeconds = 30;
    private long syncRateMs = 300_000;
}
