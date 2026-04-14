package com.project.MTShack.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.project.MTShack.api.dto.AiCompletionRequest;
import com.project.MTShack.api.dto.AiCompletionResponse;
import com.project.MTShack.config.AiGatewayProperties;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.service.AiGatewayService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Service
public class AiGatewayServiceImpl implements AiGatewayService {

    private static final Logger log = LoggerFactory.getLogger(AiGatewayServiceImpl.class);
    private static final String DEFAULT_SYSTEM_PROMPT =
        "You are an intelligent assistant for WikiLive, a collaborative knowledge platform. " +
        "Help users with their wiki content: summarize pages, suggest improvements, explain concepts, " +
        "and answer questions. Keep answers concise and helpful.";

    private final WebClient webClient;
    private final AiGatewayProperties aiGatewayProperties;
    private final ObjectMapper objectMapper;

    public AiGatewayServiceImpl(
        WebClient webClient,
        AiGatewayProperties aiGatewayProperties,
        ObjectMapper objectMapper
    ) {
        this.webClient = webClient;
        this.aiGatewayProperties = aiGatewayProperties;
        this.objectMapper = objectMapper;
    }

    @Override
    public AiCompletionResponse complete(AiCompletionRequest request) {
        String model = StringUtils.hasText(request.model())
            ? request.model()
            : aiGatewayProperties.getModel();
        int maxTokens = request.maxTokens() != null
            ? request.maxTokens()
            : aiGatewayProperties.getMaxTokens();
        String systemPrompt = StringUtils.hasText(request.systemPrompt())
            ? request.systemPrompt()
            : DEFAULT_SYSTEM_PROMPT;

        ObjectNode body = objectMapper.createObjectNode();
        body.put("model", model);
        body.put("max_tokens", maxTokens);

        ArrayNode messages = body.putArray("messages");
        messages.addObject().put("role", "system").put("content", systemPrompt);
        messages.addObject().put("role", "user").put("content", request.prompt());

        try {
            JsonNode response = webClient.post()
                .uri(aiGatewayProperties.getBaseUrl() + "/chat/completions")
                .header("Authorization", "Bearer " + aiGatewayProperties.getApiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .block();

            if (response == null) {
                throw new BadRequestException("Empty response from AI gateway");
            }

            String content = response.at("/choices/0/message/content").asText("");
            int promptTokens = response.at("/usage/prompt_tokens").asInt(0);
            int completionTokens = response.at("/usage/completion_tokens").asInt(0);
            String usedModel = response.at("/model").asText(model);

            return new AiCompletionResponse(
                content,
                usedModel,
                promptTokens,
                completionTokens,
                promptTokens + completionTokens
            );
        } catch (WebClientResponseException e) {
            log.error("AI Gateway error: {} {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new BadRequestException("AI Gateway returned error: " + e.getStatusCode());
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to call AI Gateway: {}", e.getMessage());
            throw new BadRequestException("Failed to connect to AI Gateway");
        }
    }
}
