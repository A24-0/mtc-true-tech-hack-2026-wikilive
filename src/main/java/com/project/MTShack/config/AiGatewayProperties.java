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

    private String baseUrl = "https://api.gpt.mws.ru/v1";
    private String apiKey = "";
    private String model = "mws-gpt-alpha";
    private int maxTokens = 2048;
}
