package lk.ceylongo.service.payhere;

import lk.ceylongo.config.AppProperties;
import lk.ceylongo.domain.Booking;
import lk.ceylongo.domain.Payment;
import lk.ceylongo.domain.UserAccount;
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
        // Relative on purpose: the same link must work when the site is opened
        // from localhost, a LAN address or a public tunnel. Absolute PayHere
        // checkout URLs (sandbox/live) are returned untouched by their gateway.
        return "/pay/" + payment.getReference();
    }
}
