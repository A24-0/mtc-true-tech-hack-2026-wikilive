package com.project.MTShack.config;

import com.project.MTShack.collab.WikiPresenceWebSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final WikiPresenceWebSocketHandler wikiPresenceWebSocketHandler;

    public WebSocketConfig(WikiPresenceWebSocketHandler wikiPresenceWebSocketHandler) {
        this.wikiPresenceWebSocketHandler = wikiPresenceWebSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(wikiPresenceWebSocketHandler, "/ws/wiki/presence")
            .setAllowedOrigins("*");
    }
}
