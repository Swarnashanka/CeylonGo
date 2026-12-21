package lk.touristpay.domain;

/**
 * What a payment attempt covers.
 */
public enum PaymentType {
    /** First instalment (deposit percentage of the booking total). */
    DEPOSIT,
    /** Remaining balance after a deposit. */
    BALANCE,
    /** Whole booking total in one transaction. */
    FULL
}
