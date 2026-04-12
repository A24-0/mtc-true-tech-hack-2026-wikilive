package com.project.MTShack.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "ai.gateway")
@Getter
@Setter
public class AiGatewayProperties {

    private String baseUrl = "https://api.mws.ru/v1";
    private String apiKey = "";
    private String model = "gpt-4o";
    private int maxTokens = 2048;
}
