package lk.touristpay.dto;

import java.time.LocalDateTime;

/** Administrator view of a registered account. */
public record AdminUserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String country,
        String role,
        boolean enabled,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt) {
}
