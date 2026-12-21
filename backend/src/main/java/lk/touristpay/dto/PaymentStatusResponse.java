package lk.touristpay.dto;

import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.PaymentStatus;

/**
 * Client polling result. The frontend MUST use this endpoint to learn the
 * outcome - it never decides success on its own.
 */
public record PaymentStatusResponse(
        String reference,
        PaymentStatus paymentStatus,
        BookingStatus bookingStatus,
        String message,
        String bookingReference) {
}
