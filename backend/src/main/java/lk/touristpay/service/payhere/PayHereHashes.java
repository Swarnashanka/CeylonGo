package lk.touristpay.service.payhere;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

/**
 * Hash helpers implementing the signature algorithms published by PayHere.
 *
 * <p>MD5 is required by the PayHere protocol - it is used as a *keyed* integrity
 * check over the merchant secret (HMAC-like construction), not as a password
 * hash. Every signature is re-computed and compared server side before a
 * payment may be accepted. See docs/PAYMENTS.md.</p>
 */
public final class PayHereHashes {

    private PayHereHashes() {
    }

    /**
     * Notify URL signature:
     * {@code md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code
     * + md5(merchant_secret))} uppercased.
     */
    public static String notifySignature(String merchantId, String orderId, String amount,
                                         String currency, String statusCode,
                                         String merchantSecret) {
        String payload = nullSafe(merchantId) + nullSafe(orderId) + nullSafe(amount)
                + nullSafe(currency) + nullSafe(statusCode) + secretHash(merchantSecret);
        return md5Hex(payload);
    }

    /**
     * Checkout URL signature:
     * {@code md5(merchant_id + return_url + cancel_url + notify_url + order_id + amount
     * + currency + md5(merchant_secret))} uppercased.
     */
    public static String checkoutHash(String merchantId, String returnUrl, String cancelUrl,
                                      String notifyUrl, String orderId, String amount,
                                      String currency, String merchantSecret) {
        String payload = nullSafe(merchantId) + nullSafe(returnUrl) + nullSafe(cancelUrl)
                + nullSafe(notifyUrl) + nullSafe(orderId) + nullSafe(amount)
                + nullSafe(currency) + secretHash(merchantSecret);
        return md5Hex(payload);
    }

    /** {@code md5(merchant_secret)} uppercased. */
    public static String secretHash(String merchantSecret) {
        return md5Hex(nullSafe(merchantSecret));
    }

    /** Constant time comparison of two hex signatures. */
    public static boolean matches(String expected, String actual) {
        if (expected == null || actual == null) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.toUpperCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
                actual.toUpperCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
    }

    private static String md5Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("MD5");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString().toUpperCase(Locale.ROOT);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("MD5 not available", ex);
        }
    }

    private static String nullSafe(String value) {
        return value == null ? "" : value;
    }
}
