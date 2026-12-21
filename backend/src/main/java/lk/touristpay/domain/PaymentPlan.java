package lk.touristpay.domain;

/**
 * How the tourist chose to pay for a booking.
 */
public enum PaymentPlan {
    /** Pay a percentage up front and the balance before the tour. */
    DEPOSIT,
    /** Pay the full amount in a single transaction. */
    FULL
}
