package lk.touristpay.service.payhere;

import jakarta.annotation.PostConstruct;
import lk.touristpay.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * Selects the active {@link PaymentGateway} from configuration and performs
 * fail-fast validation of the payment configuration at startup.
 *
 * <p>Real money can only move when <b>both</b> {@code PAYHERE_MODE=live} and
 * {@code PAYHERE_ENABLE_LIVE_PAYMENTS=true} are set together with merchant
 * credentials from the environment.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentGatewayRouter {

    private final AppProperties properties;
    private final List<PaymentGateway> gateways;
    private final PayHereCredentials credentials;

    @PostConstruct
    void validateConfiguration() {
        String mode = properties.getPayhere().getMode() == null
                ? "" : properties.getPayhere().getMode().trim().toUpperCase();

        if (!mode.equals("SIMULATED") && !mode.equals("SANDBOX") && !mode.equals("LIVE")) {
            throw new IllegalStateException(
                    "PAYHERE_MODE must be one of SIMULATED, SANDBOX or LIVE (was: " + mode + ")");
        }

        if (mode.equals("LIVE")) {
            if (!properties.getPayhere().isEnableLivePayments()) {
                throw new IllegalStateException(
                        "PAYHERE_MODE=LIVE requires PAYHERE_ENABLE_LIVE_PAYMENTS=true as an "
                                + "independent second switch. Live payments stay disabled.");
            }
            requireCredentials(mode);
            log.warn("===============================================================");
            log.warn("  REAL PAYMENTS ENABLED (PayHere LIVE). Card data will be");
            log.warn("  processed by PayHere only. Verify onboarding, webhook");
            log.warn("  allow-listing and transport security before go-live.");
            log.warn("===============================================================");
        } else if (mode.equals("SANDBOX")) {
            requireCredentials(mode);
            log.info("PayHere integration running in SANDBOX mode (test money)");
        } else {
            log.info("PayHere integration running in SIMULATED mode - no external "
                    + "calls will be made and no real money can move");
        }

        long active = gateways.stream().filter(PaymentGateway::isActive).count();
        if (active != 1) {
            throw new IllegalStateException(
                    "Exactly one payment gateway must be active, found " + active);
        }
    }

    private void requireCredentials(String mode) {
        if (!StringUtils.hasText(properties.getPayhere().getMerchantId())
                || !StringUtils.hasText(properties.getPayhere().getMerchantSecret())) {
            throw new IllegalStateException("PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET "
                    + "must be set in the environment when PAYHERE_MODE=" + mode);
        }
        if (!StringUtils.hasText(properties.getPayhere().getNotifyUrl())) {
            throw new IllegalStateException("PAYHERE_NOTIFY_URL must be set when PAYHERE_MODE=" + mode);
        }
    }

    /** The gateway used for building payment links in the current mode. */
    public PaymentGateway activeGateway() {
        return gateways.stream()
                .filter(PaymentGateway::isActive)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No active payment gateway"));
    }

    public String activeGatewayName() {
        return activeGateway().name();
    }

    public boolean isSimulated() {
        return properties.isSimulatedMode();
    }

    public String merchantId() {
        return credentials.merchantId();
    }

    public String merchantSecret() {
        return credentials.merchantSecret();
    }
}
