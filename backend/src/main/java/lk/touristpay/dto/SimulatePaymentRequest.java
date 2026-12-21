package lk.touristpay.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Development only: asks the simulated gateway to emit a signed notification.
 * Rejected with 404 unless the API runs in SIMULATED mode.
 */
public record SimulatePaymentRequest(
        @NotBlank(message = "Payment reference is required")
        String paymentReference,

        @NotBlank(message = "Outcome is required")
        @Pattern(regexp = "^(SUCCESS|FAILURE)$",
                message = "Outcome must be SUCCESS or FAILURE")
        String outcome) {
}
