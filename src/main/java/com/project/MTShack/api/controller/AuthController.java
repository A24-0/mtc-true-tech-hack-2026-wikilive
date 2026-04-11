package com.project.MTShack.api.controller;

import com.project.MTShack.api.dto.DemoTokenRequest;
import com.project.MTShack.api.dto.DemoTokenResponse;
import com.project.MTShack.domain.entity.User;
import com.project.MTShack.domain.repository.UserRepository;
import com.project.MTShack.exception.ResourceNotFoundException;
import com.project.MTShack.security.JwtTokenService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final JwtTokenService jwtTokenService;

    public AuthController(UserRepository userRepository, JwtTokenService jwtTokenService) {
        this.userRepository = userRepository;
        this.jwtTokenService = jwtTokenService;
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
