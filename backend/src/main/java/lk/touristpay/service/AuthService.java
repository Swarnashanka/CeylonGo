package lk.touristpay.service;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.RefreshToken;
import lk.touristpay.domain.Role;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.dto.AuthResponse;
import lk.touristpay.dto.LoginRequest;
import lk.touristpay.dto.RegisterRequest;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.RefreshTokenRepository;
import lk.touristpay.repository.UserAccountRepository;
import lk.touristpay.security.JwtService;
import lk.touristpay.security.SecurityUtils;
import lk.touristpay.security.UserPrincipal;
import lk.touristpay.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;

/**
 * Registration, login, refresh-token rotation and logout.
 *
 * <p>Refresh tokens are opaque random values delivered in an {@code HttpOnly},
 * {@code SameSite=Strict} cookie scoped to {@code /api/auth}. Only the SHA-256
 * hash is persisted. Re-use of a rotated token revokes the whole family.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    public static final String REFRESH_COOKIE = "tp_refresh";

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties appProperties;

    @Transactional
    public AuthResponse register(@Valid RegisterRequest request, HttpServletResponse response) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }
        validatePasswordStrength(request.password());

        UserAccount user = new UserAccount();
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(trimToNull(request.phone()));
        user.setCountry(trimToNull(request.country()));
        user.setRole(Role.TOURIST);
        user.setEnabled(true);
        users.save(user);

        log.info("Registered new tourist account {}", maskEmail(email));
        return issueTokens(user, response);
    }

    @Transactional
    public AuthResponse login(@Valid LoginRequest request, HttpServletResponse response) {
        String email = normalizeEmail(request.email());
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (BadCredentialsException ex) {
            log.warn("Failed login attempt for {}", maskEmail(email));
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Invalid email or password");
        }

        UserAccount user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));
        if (!user.isEnabled()) {
            throw ApiException.forbidden("This account has been disabled, contact support");
        }
        user.setLastLoginAt(LocalDateTime.now());
        users.save(user);
        log.info("Login successful for {} ({})", maskEmail(email), user.getRole());
        return issueTokens(user, response);
    }

    /**
     * Rotates the refresh token and returns a new access token.
     * Detection of a revoked (re-used) token revokes the entire family.
     */
    @Transactional
    public AuthResponse refresh(String rawToken, HttpServletResponse response) {
        if (!StringUtils.hasText(rawToken)) {
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Missing refresh token");
        }
        RefreshToken stored = refreshTokens.findByTokenHash(sha256(rawToken))
                .orElseThrow(() -> new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"));

        if (stored.isRevoked()) {
            refreshTokens.revokeAllForUser(stored.getUser().getId());
            log.warn("Refresh token reuse detected for user id {} - all sessions revoked",
                    stored.getUser().getId());
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Session expired, please sign in again");
        }
        if (stored.isExpired()) {
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Session expired, please sign in again");
        }

        UserAccount user = stored.getUser();
        if (!user.isEnabled()) {
            throw ApiException.forbidden("This account has been disabled, contact support");
        }

        stored.setRevoked(true);
        refreshTokens.save(stored);
        return issueTokens(user, response);
    }

    /** Revokes the presented refresh token and clears the cookie. */
    @Transactional
    public void logout(String rawToken, HttpServletResponse response) {
        if (StringUtils.hasText(rawToken)) {
            refreshTokens.findByTokenHash(sha256(rawToken)).ifPresent(token -> {
                token.setRevoked(true);
                refreshTokens.save(token);
            });
        }
        response.addHeader(HttpHeaders.SET_COOKIE, clearRefreshCookie());
        log.info("User {} signed out", currentEmailOrAnonymous());
    }

    private String currentEmailOrAnonymous() {
        var authentication = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal) {
            return maskEmail(principal.getUsername());
        }
        return "anonymous";
    }

    @Transactional(readOnly = true)
    public lk.touristpay.dto.UserResponse currentUser() {
        Long userId = SecurityUtils.currentUserId();
        UserAccount user = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Account not found"));
        return Mappers.toUser(user);
    }

    // ------------------------------------------------------------ internals

    private AuthResponse issueTokens(UserAccount user, HttpServletResponse response) {
        String accessToken = jwtService.generateAccessToken(user);

        String rawRefresh = ReferenceGenerator.opaqueToken(32);
        RefreshToken stored = new RefreshToken();
        stored.setTokenHash(sha256(rawRefresh));
        stored.setUser(user);
        stored.setExpiresAt(LocalDateTime.now().plusDays(appProperties.getJwt().getRefreshTtlDays()));
        stored.setRevoked(false);
        refreshTokens.save(stored);

        response.addHeader(HttpHeaders.SET_COOKIE, buildRefreshCookie(rawRefresh));
        return new AuthResponse(accessToken, jwtService.accessTtlSeconds(), Mappers.toUser(user));
    }

    private String buildRefreshCookie(String rawToken) {
        return org.springframework.http.ResponseCookie.from(REFRESH_COOKIE, rawToken)
                .httpOnly(true)
                .secure(appProperties.getCookies().isSecure())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(jwtService.refreshTtlSeconds())
                .build()
                .toString();
    }

    private String clearRefreshCookie() {
        return org.springframework.http.ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(appProperties.getCookies().isSecure())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(0)
                .build()
                .toString();
    }

    private void validatePasswordStrength(String password) {
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            throw ApiException.unprocessable(
                    "Password must contain at least one letter and one number");
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 not available", ex);
        }
    }

    /** Never log a full email address. */
    static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 2) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }
}
