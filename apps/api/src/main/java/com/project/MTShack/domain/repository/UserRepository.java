package com.project.MTShack.domain.repository;

import com.project.MTShack.domain.entity.User;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    Optional<User> findByEmailIgnoreCaseAndActiveTrue(String email);

    boolean existsByEmail(String email);

    Optional<User> findByIdAndActiveTrue(UUID id);
}
