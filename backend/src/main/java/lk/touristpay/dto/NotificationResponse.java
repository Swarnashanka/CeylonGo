package lk.touristpay.dto;

/** Acknowledgement returned to the payment gateway (or the simulator). */
public record NotificationResponse(String message, boolean accepted) {
}
