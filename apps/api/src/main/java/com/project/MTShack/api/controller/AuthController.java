package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.AuthResponse;
import com.project.MTShack.api.dto.DemoTokenRequest;
import com.project.MTShack.api.dto.DemoTokenResponse;
import com.project.MTShack.api.dto.LoginRequest;
import com.project.MTShack.api.dto.RegisterRequest;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.exception.BadRequestException;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.exception.UnauthorizedException;
import com.project.MTShack.security.JwtTokenService;
import jakarta.validation.Valid;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final JwtTokenService jwtTokenService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
        UserRepository userRepository,
        JwtTokenService jwtTokenService,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.jwtTokenService = jwtTokenService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BadRequestException("Email is already registered: " + request.email());
        }

        User user = new User();
        user.setEmail(request.email().toLowerCase().strip());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setDisplayName(request.displayName().strip());

        User saved = userRepository.save(user);
        JwtTokenService.IssuedToken issued = jwtTokenService.issueToken(saved);

        return ResponseEntity.status(HttpStatus.CREATED).body(
            new AuthResponse("Bearer", issued.token(), saved.getId(), saved.getEmail(), saved.getDisplayName(), issued.expiresAt())
        );
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCaseAndActiveTrue(request.email())
            .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        JwtTokenService.IssuedToken issued = jwtTokenService.issueToken(user);
        return ResponseEntity.ok(
            new AuthResponse("Bearer", issued.token(), user.getId(), user.getEmail(), user.getDisplayName(), issued.expiresAt())
        );
    }

    @PostMapping("/demo-token")
    public ResponseEntity<DemoTokenResponse> issueDemoToken(@Valid @RequestBody DemoTokenRequest request) {
        User user = userRepository.findByIdAndActiveTrue(request.userId())
            .orElseThrow(() -> new ResourceNotFoundException("Active user not found: " + request.userId()));

        JwtTokenService.IssuedToken issuedToken = jwtTokenService.issueToken(user);
        DemoTokenResponse response = new DemoTokenResponse("Bearer", issuedToken.token(), user.getId(), issuedToken.expiresAt());
        return ResponseEntity.ok(response);
    }
}
