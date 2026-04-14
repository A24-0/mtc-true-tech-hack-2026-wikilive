package com.project.MTShack.collab;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

@Component
public class PagePresenceRoomRegistry {

    private final ConcurrentHashMap<UUID, ConcurrentHashMap<String, WebSocketSession>> rooms = new ConcurrentHashMap<>();

    public void add(UUID pageId, WebSocketSession session) {
        rooms.computeIfAbsent(pageId, k -> new ConcurrentHashMap<>()).put(session.getId(), session);
    }

    public void remove(UUID pageId, WebSocketSession session) {
        ConcurrentHashMap<String, WebSocketSession> room = rooms.get(pageId);
        if (room == null) {
            return;
        }
        room.remove(session.getId());
        if (room.isEmpty()) {
            rooms.remove(pageId, room);
        }
    }

    public List<WebSocketSession> sessions(UUID pageId) {
        ConcurrentHashMap<String, WebSocketSession> room = rooms.get(pageId);
        if (room == null || room.isEmpty()) {
            return List.of();
        }
        return new ArrayList<>(room.values());
    }

    public void broadcastText(UUID pageId, String json) throws IOException {
        for (WebSocketSession s : sessions(pageId)) {
            if (s.isOpen()) {
                s.sendMessage(new TextMessage(json));
            }
        }
    }
}
