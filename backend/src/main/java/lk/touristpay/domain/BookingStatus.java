package lk.touristpay.domain;

/**
 * Lifecycle of a reservation.
 *
 * <p>PENDING - created, payment not yet received.<br>
 * CONFIRMED - a deposit or full payment was verified by the payment gateway.<br>
 * CANCELLED - cancelled by tourist or administrator.<br>
 * COMPLETED - tour finished.</p>
 */
public enum BookingStatus {
    PENDING,
    CONFIRMED,
    CANCELLED,
    COMPLETED
}
