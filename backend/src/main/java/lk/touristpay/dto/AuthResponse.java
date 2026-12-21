package lk.touristpay.dto;

/**
 * Login / refresh result.
 *
 * @param accessToken short lived JWT sent in the Authorization header
 * @param expiresIn   access token lifetime in seconds
 * @param user        authenticated account
 */
public record AuthResponse(
        String accessToken,
        long expiresIn,
        UserResponse user) {
}
