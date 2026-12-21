package lk.touristpay.dto;

import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Result of creating a payment: the link the tourist opens (or the QR code is
 * generated from) plus everything needed to poll for the outcome.
 */
public record PaymentIntentResponse(
        String paymentReference,
        PaymentType type,
        BigDecimal amount,
        String currency,
        PaymentStatus status,
        String paymentLink,
        LocalDateTime expiresAt,
        boolean simulated) {
}
