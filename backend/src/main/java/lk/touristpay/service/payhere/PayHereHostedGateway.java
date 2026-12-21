package lk.touristpay.service.payhere;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Booking;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.UserAccount;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Builds a hosted PayHere checkout URL (sandbox or live).
 *
 * <p>The URL is signed with the merchant secret so PayHere can verify that the
 * amount, order id and notify URL were produced by us. No card details ever
 * touch this server - the tourist types them directly into PayHere's page.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PayHereHostedGateway implements PaymentGateway {

    private static final String SANDBOX_BASE = "https://sandbox.payhere.lk/pay/checkout";
    private static final String LIVE_BASE = "https://www.payhere.lk/pay/checkout";

    private final AppProperties properties;
    private final PayHereCredentials credentials;

    @Override
    public String name() {
        return "PAYHERE";
    }

    @Override
    public boolean isActive() {
        return !properties.isSimulatedMode();
    }

    @Override
    public String buildPaymentLink(Payment payment, Booking booking, UserAccount payer) {
        String baseUrl = properties.getPayhere().isEnableLivePayments() ? LIVE_BASE : SANDBOX_BASE;
        String amount = String.format(Locale.ROOT, "%.2f", payment.getAmount());
        String currency = payment.getCurrency();
        String returnUrl = properties.getPayhere().getReturnUrl();
        String cancelUrl = properties.getPayhere().getCancelUrl();
        String notifyUrl = properties.getPayhere().getNotifyUrl();

        String hash = PayHereHashes.checkoutHash(
                credentials.merchantId(), returnUrl, cancelUrl, notifyUrl,
                payment.getReference(), amount, currency, credentials.merchantSecret());

        String[] nameParts = splitName(payer.getFullName());

        StringBuilder url = new StringBuilder(baseUrl)
                .append("?merchant_id=").append(enc(credentials.merchantId()))
                .append("&return_url=").append(enc(returnUrl))
                .append("&cancel_url=").append(enc(cancelUrl))
                .append("&notify_url=").append(enc(notifyUrl))
                .append("&order_id=").append(enc(payment.getReference()))
                .append("&items=").append(enc(booking.getTour().getTitle()))
                .append("&amount=").append(enc(amount))
                .append("&currency=").append(enc(currency))
                .append("&first_name=").append(enc(nameParts[0]))
                .append("&last_name=").append(enc(nameParts[1]))
                .append("&email=").append(enc(payer.getEmail()));

        if (payer.getPhone() != null && !payer.getPhone().isBlank()) {
            url.append("&phone=").append(enc(payer.getPhone()));
        }
        url.append("&hash=").append(hash);

        log.info("Built PayHere {} checkout link for order {}",
                properties.getPayhere().isEnableLivePayments() ? "LIVE" : "SANDBOX",
                payment.getReference());
        return url.toString();
    }

    private String[] splitName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return new String[]{"Tourist", ""};
        }
        String trimmed = fullName.trim();
        int space = trimmed.indexOf(' ');
        if (space < 0) {
            return new String[]{trimmed, ""};
        }
        return new String[]{trimmed.substring(0, space), trimmed.substring(space + 1)};
    }

    private String enc(String value) {
        try {
            return URLEncoder.encode(value == null ? "" : value, StandardCharsets.UTF_8.name());
        } catch (UnsupportedEncodingException ex) {
            throw new IllegalStateException("UTF-8 not supported", ex);
        }
    }
}
