package lk.touristpay.service.payhere;

import lk.touristpay.domain.Booking;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.UserAccount;

/**
 * Abstraction over the payment provider so the rest of the application never
 * depends on PayHere specifics.
 *
 * <p>Implementations only ever build links. Money state changes exclusively
 * happen in {@link PaymentNotificationProcessor} after server side verification.</p>
 */
public interface PaymentGateway {

    /** Short provider identifier stored on the payment row. */
    String name();

    /** Whether this gateway is the active one for the current configuration. */
    boolean isActive();

    /**
     * Builds the URL the tourist opens to complete the payment.
     * The URL is also what the QR code encodes.
     */
    String buildPaymentLink(Payment payment, Booking booking, UserAccount payer);
}
