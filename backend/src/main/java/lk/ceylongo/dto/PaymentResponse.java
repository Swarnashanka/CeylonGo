package lk.ceylongo.dto;

import lk.ceylongo.domain.PaymentMethod;
import lk.ceylongo.domain.PaymentStatus;
import lk.ceylongo.domain.PaymentType;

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
