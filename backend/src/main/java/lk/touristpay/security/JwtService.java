package lk.touristpay.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.UserAccount;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Date;

/**
 * Issues and validates short lived HS256 access tokens.
 *
 * <p>The signing secret comes from the {@code JWT_SECRET} environment variable.
 * Startup fails fast when the secret is missing, too short, or still the
 * development placeholder while running outside the local profile.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class JwtService {

    /** Development placeholder - rejected outside the "local" profile. */
    static final String DEV_SECRET_PLACEHOLDER =
            "dev-only-change-me-0123456789abcdef0123456789abcdef";

    private final AppProperties appProperties;
    private final Environment environment;
    private SecretKey key;

    @PostConstruct
    void init() {
        String secret = appProperties.getJwt().getSecret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET must be provided and be at least 32 bytes long. "
                            + "Generate one with: openssl rand -base64 48");
        }
        boolean local = Arrays.stream(environment.getActiveProfiles())
                .anyMatch(p -> "local".equalsIgnoreCase(p) || "test".equalsIgnoreCase(p));
        if (!local && DEV_SECRET_PLACEHOLDER.equals(secret)) {
            throw new IllegalStateException(
                    "The development JWT_SECRET placeholder is not allowed outside the local profile. "
                            + "Set a strong JWT_SECRET environment variable before starting.");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        log.info("JWT signing key initialised (algorithm HS256, access token TTL {} minutes)",
                appProperties.getJwt().getAccessTtlMinutes());
    }

    public String generateAccessToken(UserAccount user) {
        Instant now = Instant.now();
        Duration ttl = Duration.ofMinutes(appProperties.getJwt().getAccessTtlMinutes());
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("uid", user.getId())
                .claim("name", user.getFullName())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public String extractUsername(String token) {
        return parse(token).getSubject();
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        try {
            Claims claims = parse(token);
            return claims.getSubject().equalsIgnoreCase(userDetails.getUsername())
                    && claims.getExpiration().after(new Date());
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public long accessTtlSeconds() {
        return appProperties.getJwt().getAccessTtlMinutes() * 60L;
    }

    public long refreshTtlSeconds() {
        return appProperties.getJwt().getRefreshTtlDays() * 24 * 60 * 60L;
    }

    private Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .clockSkewSeconds(60)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
