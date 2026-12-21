package lk.touristpay.dto;

import jakarta.validation.constraints.NotNull;
import lk.touristpay.domain.BookingStatus;

/** Administrator action to move a booking to another status. */
public record BookingStatusUpdateRequest(
        @NotNull(message = "Status is required")
        BookingStatus status,

        String reason) {
}
