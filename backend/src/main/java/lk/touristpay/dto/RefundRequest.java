package lk.touristpay.dto;

import jakarta.validation.constraints.Size;

/** Administrator action marking a settled payment as refunded. */
public record RefundRequest(
        @Size(max = 400, message = "Reason must be 400 characters or fewer")
        String reason) {
}
