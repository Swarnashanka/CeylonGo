package lk.touristpay.domain;

/**
 * Status of a single payment attempt.
 *
 * <p>Only a server side, signature verified gateway notification may move a
 * payment to PAID. Client reports are never trusted.</p>
 */
public enum PaymentStatus {
    PENDING,
    PAID,
    FAILED,
    EXPIRED,
    REFUNDED
}
