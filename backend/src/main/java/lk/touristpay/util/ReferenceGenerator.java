package lk.touristpay.util;

import java.security.SecureRandom;

/**
 * Generates unguessable public references (booking / payment order ids).
 * Uses {@link SecureRandom} so references cannot be enumerated by attackers.
 */
public final class ReferenceGenerator {

    private static final char[] ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private ReferenceGenerator() {
    }

    /** e.g. {@code TP-7K3MQ9XZ2A} */
    public static String paymentReference() {
        return "TP-" + random(10);
    }

    /** e.g. {@code BK-4HNP8WQ2} */
    public static String bookingReference() {
        return "BK-" + random(8);
    }

    private static String random(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHABET[RANDOM.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }

    /** URL-safe opaque token (used for refresh tokens). */
    public static String opaqueToken(int byteLength) {
        byte[] bytes = new byte[byteLength];
        RANDOM.nextBytes(bytes);
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
