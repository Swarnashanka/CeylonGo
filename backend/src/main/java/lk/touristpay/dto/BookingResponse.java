package lk.touristpay.dto;

import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.PaymentPlan;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Booking view returned to its owner or to an administrator. */
public record BookingResponse(
        Long id,
        String reference,
        BookingStatus status,
        PaymentPlan paymentPlan,
        String tourSlug,
        String tourTitle,
        String tourImageUrl,
        String destination,
        LocalDate startDate,
        LocalDate endDate,
        int durationDays,
        int guests,
        String contactPhone,
        String specialRequests,
        String currency,
        BigDecimal totalAmount,
        BigDecimal depositAmount,
        BigDecimal amountPaid,
        BigDecimal balanceDue,
        LocalDateTime confirmedAt,
        LocalDateTime cancelledAt,
        String cancellationReason,
        LocalDateTime createdAt,
        List<PaymentResponse> payments) {
}
