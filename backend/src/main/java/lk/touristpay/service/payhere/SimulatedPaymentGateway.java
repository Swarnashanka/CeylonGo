package lk.touristpay.service.payhere;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Booking;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.UserAccount;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Development gateway: points the tourist at the local simulated checkout page
 * ({@code /pay/{reference}}). No external call, no card data, no money.
 *
 * <p>Completing this checkout triggers {@code POST /api/payments/simulate},
 * which emits a properly signed notification through the exact same
 * verification pipeline used for real PayHere callbacks.</p>
 */
@Component
@RequiredArgsConstructor
public class SimulatedPaymentGateway implements PaymentGateway {

    private final AppProperties properties;

    @Override
    public String name() {
        return "SIMULATED";
    }

    @Override
    public boolean isActive() {
        return properties.isSimulatedMode();
    }

    @Override
    public String buildPaymentLink(Payment payment, Booking booking, UserAccount payer) {
        String baseUrl = trimTrailingSlash(properties.getBaseUrl());
        return baseUrl + "/pay/" + payment.getReference();
    }

    private String trimTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
