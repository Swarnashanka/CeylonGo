package lk.touristpay.dto;

/**
 * Public, non-sensitive site configuration consumed by the frontend.
 */
public record SiteConfigResponse(
        String whatsappNumber,
        String whatsappLink,
        String payhereMode,
        String baseCurrency,
        int defaultDepositPercent,
        String supportEmail) {
}
