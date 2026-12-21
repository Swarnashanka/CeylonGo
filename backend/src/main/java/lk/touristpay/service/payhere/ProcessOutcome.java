package lk.touristpay.service.payhere;

/**
 * Result of processing one payment notification.
 *
 * @param code     machine readable outcome, e.g. ACCEPTED_PAID, DUPLICATE
 * @param message  human readable summary
 * @param accepted whether the notification was applied (or safely ignored)
 */
public record ProcessOutcome(String code, String message, boolean accepted) {

    public static ProcessOutcome accepted(String code, String message) {
        return new ProcessOutcome(code, message, true);
    }

    public static ProcessOutcome duplicate() {
        return new ProcessOutcome("DUPLICATE",
                "Notification already processed, ignored", true);
    }

    public static ProcessOutcome rejected(String code, String message) {
        return new ProcessOutcome(code, message, false);
    }
}
