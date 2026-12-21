package lk.touristpay.dto;

import java.time.LocalDateTime;

/** Public view of the authenticated account. */
public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String country,
        String role,
        LocalDateTime createdAt) {
}
