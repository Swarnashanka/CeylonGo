package lk.ceylongo.dto;

import lk.ceylongo.domain.PaymentStatus;
import lk.ceylongo.domain.PaymentType;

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
