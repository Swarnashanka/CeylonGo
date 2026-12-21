package lk.touristpay.dto;

import jakarta.validation.constraints.NotNull;
import lk.touristpay.domain.PaymentType;

/** Request to start a deposit, balance or full payment for a booking. */
public record PaymentIntentRequest(
        @NotNull(message = "Booking reference is required")
        String bookingReference,

        @NotNull(message = "Payment type is required")
        PaymentType type) {
}
