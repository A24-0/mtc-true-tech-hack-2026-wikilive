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

    private String baseUrl = "https://tables.mws.ru";
    private String apiToken = "";
    private String tokenHeader = "xc-token";
    private int cacheTtlSeconds = 30;
    private long syncRateMs = 300_000;
}
