package lk.touristpay.dto;

import lk.touristpay.domain.PaymentMethod;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Payment history row (never exposes gateway secrets). */
public record PaymentResponse(
        Long id,
        String reference,
        PaymentType type,
        PaymentStatus status,
        PaymentMethod method,
        BigDecimal amount,
        String currency,
        String bookingReference,
        String tourTitle,
        String paymentLink,
        String failureReason,
        LocalDateTime createdAt,
        LocalDateTime processedAt,
        LocalDateTime expiresAt) {
}
