package com.project.MTShack.service.impl;

import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.UnauthorizedException;
import com.project.MTShack.security.AuthenticatedActor;
import com.project.MTShack.service.ActorResolverService;
import java.util.UUID;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class ActorResolverServiceImpl implements ActorResolverService {

    private final UserRepository userRepository;

    public ActorResolverServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public User resolveRequiredActor(UUID actorId) {
        return resolveRequiredActor(actorId, null);
    }

    @Override
    public User resolveRequiredActor(UUID actorId, User fallbackActor) {
        User actor = resolveOptionalActor(actorId, fallbackActor);
        if (actor != null) {
            return actor;
        }

        throw new UnauthorizedException("Authenticated user is required for this operation.");
    }

    @Override
    public User resolveOptionalActor(UUID actorId, User fallbackActor) {
        UUID authenticatedActorId = resolveSecurityContextActorId();
        if (authenticatedActorId != null) {
            return findActiveUser(authenticatedActorId, true);
        }

        if (actorId != null) {
            return findActiveUser(actorId, false);
        }

        return fallbackActor;
    }

    private User findActiveUser(UUID actorId, boolean authenticatedPrincipal) {
        return userRepository.findByIdAndActiveTrue(actorId)
            .orElseThrow(() -> authenticatedPrincipal
                ? new UnauthorizedException("Authenticated user not found or inactive: " + actorId)
                : new BadRequestException("Actor user not found or inactive: " + actorId));
    }

    private UUID resolveSecurityContextActorId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken) {
            return null;
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof AuthenticatedActor authenticatedActor) {
            return authenticatedActor.userId();
        }

        if (principal instanceof String principalValue && !principalValue.isBlank() && !"anonymousUser".equals(principalValue)) {
            try {
                return UUID.fromString(principalValue);
            } catch (IllegalArgumentException ignored) {
                return null;
            }
        }

        return null;
    }
}
