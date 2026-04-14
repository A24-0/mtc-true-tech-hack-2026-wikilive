package com.project.MTShack.security;

import com.project.MTShack.domain.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParserBuilder;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class JwtTokenService {

    private final JwtProperties jwtProperties;
    private SecretKey signingKey;

    public JwtTokenService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
    }

    @PostConstruct
    void initialize() {
        if (!StringUtils.hasText(jwtProperties.getSecret())) {
            throw new IllegalStateException("APP_JWT_SECRET must be configured.");
        }

        byte[] secretBytes = jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < 32) {
            throw new IllegalStateException("APP_JWT_SECRET must be at least 32 bytes for HS256.");
        }

        this.signingKey = Keys.hmacShaKeyFor(secretBytes);
    }

    public AuthenticatedActor parseToken(String token) {
        Claims claims = jwtParserBuilder()
            .build()
            .parseClaimsJws(token)
            .getBody();

        UUID userId = extractUserId(claims);
        return new AuthenticatedActor(userId, claims.get("email", String.class));
    }

    public IssuedToken issueToken(User user) {
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plus(jwtProperties.getExpiration());

        String token = Jwts.builder()
            .setIssuer(jwtProperties.getIssuer())
            .setSubject(user.getId().toString())
            .claim("userId", user.getId().toString())
            .claim("email", user.getEmail())
            .setIssuedAt(Date.from(issuedAt))
            .setExpiration(Date.from(expiresAt))
            .signWith(signingKey, SignatureAlgorithm.HS256)
            .compact();

        return new IssuedToken(token, expiresAt);
    }

    private JwtParserBuilder jwtParserBuilder() {
        JwtParserBuilder parserBuilder = Jwts.parserBuilder().setSigningKey(signingKey);
        if (StringUtils.hasText(jwtProperties.getIssuer())) {
            parserBuilder.requireIssuer(jwtProperties.getIssuer());
        }
        return parserBuilder;
    }

    private UUID extractUserId(Claims claims) {
        String rawUserId = claims.get("userId", String.class);
        if (!StringUtils.hasText(rawUserId)) {
            rawUserId = claims.getSubject();
        }

        if (!StringUtils.hasText(rawUserId)) {
            throw new IllegalArgumentException("JWT does not contain a userId claim.");
        }

        return UUID.fromString(rawUserId);
    }
    public record IssuedToken(String token, Instant expiresAt) {
    }
}
