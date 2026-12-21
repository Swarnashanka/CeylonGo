package lk.touristpay.web;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lk.touristpay.dto.AuthResponse;
import lk.touristpay.dto.LoginRequest;
import lk.touristpay.dto.RegisterRequest;
import lk.touristpay.dto.UserResponse;
import lk.touristpay.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Registration, login, refresh-token rotation, logout and profile.
 *
 * <p>The refresh token travels only in an {@code HttpOnly}, {@code SameSite=Strict}
 * cookie scoped to {@code /api/auth}; the access token is returned in the body and
 * sent by the frontend in the {@code Authorization} header.</p>
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        return ResponseEntity.status(201).body(authService.register(request, response));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                              HttpServletResponse response) {
        return ResponseEntity.ok(authService.login(request, response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String token,
            HttpServletResponse response) {
        return ResponseEntity.ok(authService.refresh(token, response));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String token,
            HttpServletResponse response) {
        authService.logout(token, response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public UserResponse me() {
        return authService.currentUser();
    }
}
