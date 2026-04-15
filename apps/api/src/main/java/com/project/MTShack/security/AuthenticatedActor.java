package com.project.MTShack.security;

import java.security.Principal;
import java.util.UUID;

public record AuthenticatedActor(UUID userId, String email) implements Principal {

    @Override
    public String getName() {
        return userId.toString();
    }
}
