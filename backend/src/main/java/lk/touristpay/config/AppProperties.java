package lk.touristpay.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Strongly typed access to the {@code touristpay.*} configuration tree.
 *
 * <p>All secrets (JWT secret, PayHere merchant credentials) are supplied through
 * environment variables only - never through source control.</p>
 */
@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "touristpay")
public class AppProperties {

    private String baseUrl = "http://localhost:5173";
    private String apiUrl = "http://localhost:8080";

    private final Cors cors = new Cors();
    private final Cookies cookies = new Cookies();
    private final Jwt jwt = new Jwt();
    private final Admin admin = new Admin();
    private final Whatsapp whatsapp = new Whatsapp();
    private final Booking booking = new Booking();
    private final Payhere payhere = new Payhere();

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>(List.of("http://localhost:5173"));
    }

    @Getter
    @Setter
    public static class Cookies {
        /** Must be true when the site is served over HTTPS. */
        private boolean secure = false;
    }

    @Getter
    @Setter
    public static class Jwt {
        private String secret = "";
        private long accessTtlMinutes = 30;
        private long refreshTtlDays = 7;
    }

    @Getter
    @Setter
    public static class Admin {
        private String email = "";
        private String password = "";
        private String fullName = "TouristPay Administrator";
    }

    @Getter
    @Setter
    public static class Whatsapp {
        /** International format without spaces, e.g. +94771234567. */
        private String number = "+94771234567";
    }

    @Getter
    @Setter
    public static class Booking {
        private int depositDefaultPercent = 20;
        private int paymentLinkTtlMinutes = 30;
    }

    @Getter
    @Setter
    public static class Payhere {
        /** SIMULATED | SANDBOX | LIVE - see docs/PAYMENTS.md */
        private String mode = "SIMULATED";
        private String merchantId = "";
        private String merchantSecret = "";
        private String notifyUrl = "";
        private String returnUrl = "";
        private String cancelUrl = "";
        private String currency = "LKR";
        /** Second independent switch required before real money can move. */
        private boolean enableLivePayments = false;
    }

    /** True only when real PayHere payments are explicitly configured and enabled. */
    public boolean isLivePaymentsEnabled() {
        return "LIVE".equalsIgnoreCase(payhere.getMode()) && payhere.isEnableLivePayments();
    }

    public boolean isSimulatedMode() {
        return !"SANDBOX".equalsIgnoreCase(payhere.getMode()) && !"LIVE".equalsIgnoreCase(payhere.getMode());
    }
}
