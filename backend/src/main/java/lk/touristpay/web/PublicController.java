package lk.touristpay.web;

import lk.touristpay.config.AppProperties;
import lk.touristpay.dto.CurrencyResponse;
import lk.touristpay.dto.SiteConfigResponse;
import lk.touristpay.service.CurrencyService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public, cacheable configuration consumed by the frontend on first load.
 * No secrets are ever exposed here.
 */
@RestController
@RequiredArgsConstructor
public class PublicController {

    private final CurrencyService currencyService;
    private final AppProperties appProperties;

    @GetMapping("/api/currencies")
    public List<CurrencyResponse> currencies() {
        return currencyService.listEnabled();
    }

    @GetMapping("/api/site/config")
    public SiteConfigResponse siteConfig() {
        String rawNumber = appProperties.getWhatsapp().getNumber();
        return new SiteConfigResponse(
                rawNumber,
                whatsappLink(rawNumber, "Hello TouristPay, I would like to ask about a tour."),
                appProperties.getPayhere().getMode().toUpperCase(),
                "LKR",
                appProperties.getBooking().getDepositDefaultPercent(),
                "hello@touristpay.lk");
    }

    private String whatsappLink(String number, String message) {
        if (number == null) {
            return null;
        }
        String digits = number.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) {
            return null;
        }
        return "https://wa.me/" + digits + "?text="
                + java.net.URLEncoder.encode(message, java.nio.charset.StandardCharsets.UTF_8);
    }
}
