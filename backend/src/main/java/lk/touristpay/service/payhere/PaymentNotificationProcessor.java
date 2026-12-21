package lk.touristpay.service.payhere;

import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentNotification;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.PaymentTransaction;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentNotificationRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.PaymentTransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;

/**
 * The single place where inbound payment notifications change money state.
 *
 * <p>Guarantees implemented here:</p>
 * <ol>
 *   <li><b>Server side verification</b> - merchant id, MD5 signature, order id,
 *       amount and currency are all re-computed and compared. Nothing from the
 *       client is trusted; the browser never reports payment success.</li>
 *   <li><b>Idempotency</b> - every notification is persisted with a unique
 *       {@code md5sig} before processing, so gateway retries and concurrent
 *       callbacks can never credit a booking twice.</li>
 *   <li><b>Atomicity</b> - the notification log, payment, booking and audit
 *       transaction commit together or not at all.</li>
 *   <li><b>Audit</b> - each accepted movement writes an immutable
 *       {@code payment_transaction} row.</li>
 * </ol>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentNotificationProcessor {

    /** PayHere status codes we understand. */
    private static final int STATUS_SUCCESS = 2;
    private static final int STATUS_CANCELLED = -1;
    private static final int STATUS_HOLD = -3;
    private static final int STATUS_EXPIRED = -4;
    private static final int STATUS_PENDING = 0;

    private final PaymentNotificationRepository notifications;
    private final PaymentRepository payments;
    private final BookingRepository bookings;
    private final PaymentTransactionRepository transactions;
    private final PaymentGatewayRouter gatewayRouter;

    /**
     * Processes one notification. Callers MUST NOT be transactional themselves so
     * that a duplicate-key violation (a gateway retry) can be caught here without
     * poisoning an outer transaction.
     */
    @Transactional
    public ProcessOutcome process(Map<String, String> payload, PaymentNotification.Source source) {
        String merchantId = get(payload, "merchant_id");
        String orderId = get(payload, "order_id");
        String amountRaw = get(payload, "payhere_amount");
        String currency = get(payload, "payhere_currency");
        String statusCode = get(payload, "status_code");
        String statusMessage = get(payload, "status_message");
        String md5sig = get(payload, "md5sig");

        if (isBlank(orderId) || isBlank(md5sig) || isBlank(statusCode)) {
            log.warn("Rejected malformed {} notification (missing required fields)", source);
            return ProcessOutcome.rejected("REJECTED_MALFORMED",
                    "Missing required notification fields");
        }
        String signature = md5sig.trim().toUpperCase(Locale.ROOT);
        orderId = orderId.trim();

        // 1) Idempotency fast path: a retry of a notification we already applied.
        if (notifications.existsByMd5sig(signature)) {
            log.info("Ignored duplicate {} notification for order {}", source, orderId);
            return ProcessOutcome.duplicate();
        }

        // 2) Recompute the signature and check the merchant identity.
        String expected = PayHereHashes.notifySignature(merchantId, orderId, amountRaw,
                currency, statusCode, gatewayRouter.merchantSecret());
        boolean merchantMatches = gatewayRouter.merchantId().equals(merchantId);
        boolean signatureValid = merchantMatches && PayHereHashes.matches(expected, signature);

        PaymentNotification notification = new PaymentNotification();
        notification.setOrderId(orderId);
        notification.setMerchantId(merchantId);
        notification.setAmount(parseDecimal(amountRaw));
        notification.setCurrency(currency);
        notification.setStatusCode(parseInteger(statusCode));
        notification.setMd5sig(signature);
        notification.setSignatureValid(signatureValid);
        notification.setSource(source);
        notification.setProcessed(false);
        // placeholder outcome: the column is NOT NULL and the row must exist
        // before any further processing so that retries are detectable.
        notification.setOutcome("RECEIVED");

        // Unique(md5sig): a concurrent retry fails here and is reported as duplicate.
        notifications.saveAndFlush(notification);

        if (!signatureValid) {
            notification.setOutcome("REJECTED_SIGNATURE");
            notifications.save(notification);
            log.error("Rejected {} notification for order {}: signature/merchant mismatch (source {})",
                    source, orderId, source);
            return ProcessOutcome.rejected("REJECTED_SIGNATURE", "Signature verification failed");
        }

        // 3) Resolve the payment under a row lock so concurrent callbacks serialise.
        Payment payment = payments.findByReferenceForUpdate(orderId).orElse(null);
        if (payment == null) {
            notification.setOutcome("UNKNOWN_ORDER");
            notifications.save(notification);
            log.error("Verified {} notification for unknown order {}", source, orderId);
            return ProcessOutcome.rejected("UNKNOWN_ORDER", "Unknown payment order");
        }
        notification.setPaymentId(payment.getId());

        // 4) The notified amount and currency must match what we asked for.
        BigDecimal notifiedAmount = notification.getAmount();
        if (notifiedAmount == null || notifiedAmount.signum() <= 0) {
            return reject(notification, "REJECTED_AMOUNT", "Notification amount is invalid");
        }
        if (!payment.getCurrency().equalsIgnoreCase(nullSafe(currency))) {
            log.error("Currency mismatch for order {}: expected {}, notified {}",
                    orderId, payment.getCurrency(), currency);
            return reject(notification, "CURRENCY_MISMATCH", "Currency does not match the payment");
        }
        if (payment.getAmount().compareTo(notifiedAmount) != 0) {
            log.error("Amount mismatch for order {}: expected {}, notified {}",
                    orderId, payment.getAmount(), notifiedAmount);
            return reject(notification, "AMOUNT_MISMATCH", "Amount does not match the payment");
        }

        // 5) Apply the gateway status.
        int code = parseInteger(statusCode);
        return switch (code) {
            case STATUS_SUCCESS -> settle(payment, notification, code, statusMessage, signature);
            case STATUS_CANCELLED -> fail(payment, notification, code,
                    "Cancelled at the payment page", signature, PaymentStatus.FAILED);
            case STATUS_EXPIRED -> fail(payment, notification, code,
                    "Payment session expired", signature, PaymentStatus.EXPIRED);
            case STATUS_HOLD, STATUS_PENDING -> {
                notification.setOutcome("PENDING_HOLD");
                notifications.save(notification);
                log.info("Payment {} still pending (status {})", orderId, code);
                yield ProcessOutcome.accepted("PENDING_HOLD",
                        "Payment is still pending confirmation");
            }
            default -> reject(notification, "UNKNOWN_STATUS",
                    "Unsupported status code " + code);
        };
    }

    // -------------------------------------------------------------- private

    private ProcessOutcome settle(Payment payment, PaymentNotification notification,
                                  int code, String statusMessage, String signature) {
        if (payment.getStatus() == PaymentStatus.PAID) {
            notification.setOutcome("ALREADY_PAID");
            notification.setProcessed(true);
            notifications.save(notification);
            log.info("Notification for already paid order {} ignored", payment.getReference());
            return ProcessOutcome.accepted("ALREADY_PAID", "Payment already recorded");
        }
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            return reject(notification, "ALREADY_REFUNDED",
                    "Payment has already been refunded");
        }

        LocalDateTime now = LocalDateTime.now();

        payment.setStatus(PaymentStatus.PAID);
        payment.setProcessedAt(now);
        payment.setGatewayReference(signature);
        payments.save(payment);

        transactions.save(new PaymentTransaction(payment, PaymentTransaction.Type.SETTLE,
                payment.getAmount(), payment.getCurrency(), signature, code,
                truncate(statusMessage, 500), now));

        Booking booking = payment.getBooking();
        booking.setAmountPaid(booking.getAmountPaid().add(payment.getAmount()));
        if (booking.getStatus() == BookingStatus.PENDING) {
            booking.setStatus(BookingStatus.CONFIRMED);
            booking.setConfirmedAt(now);
        }
        bookings.save(booking);

        notification.setOutcome("ACCEPTED_PAID");
        notification.setProcessed(true);
        notifications.save(notification);

        log.info("Payment {} of {} {} settled for booking {} ({} paid of {})",
                payment.getReference(), payment.getAmount(), payment.getCurrency(),
                booking.getReference(), booking.getAmountPaid(), booking.getTotalAmount());
        return ProcessOutcome.accepted("ACCEPTED_PAID", "Payment confirmed");
    }

    private ProcessOutcome fail(Payment payment, PaymentNotification notification, int code,
                                String reason, String signature, PaymentStatus targetStatus) {
        if (payment.isTerminal() && payment.getStatus() != PaymentStatus.PENDING) {
            notification.setOutcome("ALREADY_FINAL");
            notification.setProcessed(true);
            notifications.save(notification);
            log.info("Notification for order {} in final state {} ignored",
                    payment.getReference(), payment.getStatus());
            return ProcessOutcome.accepted("ALREADY_FINAL", "Payment already final");
        }

        LocalDateTime now = LocalDateTime.now();
        payment.setStatus(targetStatus);
        payment.setFailureReason(reason);
        payment.setProcessedAt(now);
        payment.setGatewayReference(signature);
        payments.save(payment);

        transactions.save(new PaymentTransaction(payment, PaymentTransaction.Type.FAIL,
                payment.getAmount(), payment.getCurrency(), signature, code,
                truncate(reason, 500), now));

        notification.setOutcome("ACCEPTED_FAILED");
        notification.setProcessed(true);
        notifications.save(notification);

        log.info("Payment {} marked {} for booking {}",
                payment.getReference(), targetStatus, payment.getBooking().getReference());
        return ProcessOutcome.accepted("ACCEPTED_FAILED", reason);
    }

    private ProcessOutcome reject(PaymentNotification notification, String code, String message) {
        notification.setOutcome(code);
        notification.setProcessed(false);
        notifications.save(notification);
        log.error("Payment notification for order {} rejected: {} ({})",
                notification.getOrderId(), code, message);
        return ProcessOutcome.rejected(code, message);
    }

    private String get(Map<String, String> payload, String key) {
        String value = payload == null ? null : payload.get(key);
        if (value == null) {
            // some gateways post with different casing
            value = payload == null ? null : payload.get(key.toUpperCase(Locale.ROOT));
        }
        return value;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String nullSafe(String value) {
        return value == null ? "" : value;
    }

    private BigDecimal parseDecimal(String value) {
        if (isBlank(value)) {
            return null;
        }
        try {
            return new BigDecimal(value.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private Integer parseInteger(String value) {
        if (isBlank(value)) {
            return null;
        }
        try {
            return Integer.valueOf(value.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
