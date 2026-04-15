package com.project.MTShack.collab;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.security.AuthenticatedActor;
import com.project.MTShack.security.JwtTokenService;
import io.jsonwebtoken.JwtException;
import java.io.IOException;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class WikiPresenceWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(WikiPresenceWebSocketHandler.class);

    static final String ATTR_PAGE_ID = "pageId";

    private final JwtTokenService jwtTokenService;
    private final UserRepository userRepository;
    private final PagePresenceRoomRegistry registry;
    private final ObjectMapper objectMapper;

    public WikiPresenceWebSocketHandler(
        JwtTokenService jwtTokenService,
        UserRepository userRepository,
        PagePresenceRoomRegistry registry,
        ObjectMapper objectMapper
    ) {
        this.jwtTokenService = jwtTokenService;
        this.userRepository = userRepository;
        this.registry = registry;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        URI uri = session.getUri();
        if (uri == null) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }
        MultiValueMap<String, String> q = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
        String pageIdStr = first(q.get("pageId"));
        String token = first(q.get("token"));
        if (!StringUtils.hasText(pageIdStr) || !StringUtils.hasText(token)) {
            session.close(CloseStatus.BAD_DATA.withReason("pageId and token query params are required"));
            return;
        }
        UUID pageId;
        try {
            pageId = UUID.fromString(pageIdStr);
        } catch (IllegalArgumentException e) {
            session.close(CloseStatus.BAD_DATA.withReason("Invalid pageId"));
            return;
        }
        try {
            AuthenticatedActor actor = jwtTokenService.parseToken(token);
            userRepository.findByIdAndActiveTrue(actor.userId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
            session.getAttributes().put(ATTR_PAGE_ID, pageId);
            session.getAttributes().put("userId", actor.userId());
            session.getAttributes().put("displayName", actor.email() != null ? actor.email() : actor.userId().toString());
            registry.add(pageId, session);
            broadcastPresence(pageId);
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("WS auth failed: {}", e.getMessage());
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Invalid token"));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String p = message.getPayload();
        if (p.contains("\"type\":\"ping\"") || "ping".equalsIgnoreCase(p.trim())) {
            session.sendMessage(new TextMessage("{\"type\":\"pong\"}"));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        UUID pageId = (UUID) session.getAttributes().get(ATTR_PAGE_ID);
        if (pageId != null) {
            registry.remove(pageId, session);
            try {
                broadcastPresence(pageId);
            } catch (IOException e) {
                log.warn("presence broadcast: {}", e.getMessage());
            }
        }
    }

    private void broadcastPresence(UUID pageId) throws IOException {
        List<WebSocketSession> list = registry.sessions(pageId);
        LinkedHashSet<UUID> seen = new LinkedHashSet<>();
        List<Map<String, String>> users = new java.util.ArrayList<>();
        for (WebSocketSession s : list) {
            if (!s.isOpen()) {
                continue;
            }
            UUID uid = (UUID) s.getAttributes().get("userId");
            String label = (String) s.getAttributes().get("displayName");
            if (uid == null || seen.contains(uid)) {
                continue;
            }
            seen.add(uid);
            users.add(Map.of("userId", uid.toString(), "label", label != null ? label : uid.toString()));
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "presence");
        payload.put("pageId", pageId.toString());
        payload.put("users", users);
        payload.put("sessionCount", list.size());
        String json = objectMapper.writeValueAsString(payload);
        registry.broadcastText(pageId, json);
    }

    private static String first(List<String> values) {
        return values != null && !values.isEmpty() ? values.getFirst() : null;
    }
}
