package lk.touristpay.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lk.touristpay.domain.PaymentPlan;

import java.time.LocalDate;

/** Payload used to create a reservation. */
public record BookingRequest(
        @NotNull(message = "Tour is required")
        Long tourId,

        @NotNull(message = "Start date is required")
        LocalDate startDate,

        @Min(value = 1, message = "At least one guest is required")
        @Max(value = 50, message = "A maximum of 50 guests can be booked online")
        int guests,

        @Pattern(regexp = "^$|^\\+?[0-9 ()\\-]{7,20}$",
                message = "Contact phone must be a valid international number")
        String contactPhone,

        @Size(max = 2000, message = "Special requests must be 2000 characters or fewer")
        String specialRequests,

        @NotNull(message = "Please choose how you want to pay")
        PaymentPlan paymentPlan) {
}
