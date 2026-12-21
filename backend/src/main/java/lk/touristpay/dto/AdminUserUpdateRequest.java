package lk.touristpay.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Payload for enabling/disabling an account from the admin dashboard. */
public record AdminUserUpdateRequest(
        Boolean enabled,
        @Size(max = 20) String role) {
}
