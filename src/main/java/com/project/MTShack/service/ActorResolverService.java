package com.project.MTShack.service;

import com.project.MTShack.domain.entity.User;
import java.util.UUID;

public interface ActorResolverService {

    User resolveRequiredActor(UUID actorId);

    User resolveRequiredActor(UUID actorId, User fallbackActor);

    User resolveOptionalActor(UUID actorId, User fallbackActor);
}
