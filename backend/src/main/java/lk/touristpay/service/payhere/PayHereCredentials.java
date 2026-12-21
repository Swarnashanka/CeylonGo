package lk.touristpay.service.payhere;

import lk.touristpay.config.AppProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Resolves the merchant credentials used for signing and verifying payloads.
 *
 * <p>In SIMULATED mode no real credentials exist, so a fixed development-only
 * pair is used so the full signature pipeline can still be exercised. In
 * SANDBOX/LIVE mode blank credentials are rejected at startup.</p>
 */
@Component
public class PayHereCredentials {

    /** Development-only placeholder, never valid against a real merchant. */
    static final String SIMULATED_MERCHANT_ID = "SIMULATED-MERCHANT-ID";
    static final String SIMULATED_MERCHANT_SECRET = "simulated-merchant-secret-dev-only";

    private final AppProperties properties;

    public PayHereCredentials(AppProperties properties) {
        this.properties = properties;
    }

    public String merchantId() {
        String configured = properties.getPayhere().getMerchantId();
        return StringUtils.hasText(configured) ? configured.trim() : SIMULATED_MERCHANT_ID;
    }

    public String merchantSecret() {
        String configured = properties.getPayhere().getMerchantSecret();
        return StringUtils.hasText(configured) ? configured.trim() : SIMULATED_MERCHANT_SECRET;
    }

    public String mode() {
        return properties.getPayhere().getMode();
    }

    public boolean isSimulated() {
        return properties.isSimulatedMode();
    }
}
