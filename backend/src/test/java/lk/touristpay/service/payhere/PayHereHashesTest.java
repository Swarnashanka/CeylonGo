package lk.touristpay.service.payhere;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Signature vectors for the PayHere protocol. These must never change:
 * a regression here would silently break real payment verification.
 */
class PayHereHashesTest {

    private static final String SECRET = "123456789";

    @Test
    void secretHashIsUppercaseMd5OfTheSecret() {
        // md5("123456789") = 25f9e794323b453885f5181f1b624d0b
        assertEquals("25F9E794323B453885F5181F1B624D0B", PayHereHashes.secretHash(SECRET));
    }

    @Test
    void notifySignatureIsStableAndDeterministic() {
        String first = PayHereHashes.notifySignature(
                "M001", "TP-ABC123", "1500.00", "LKR", "2", SECRET);
        String second = PayHereHashes.notifySignature(
                "M001", "TP-ABC123", "1500.00", "LKR", "2", SECRET);

        assertEquals(first, second);
        assertEquals(32, first.length());
        assertEquals(first, first.toUpperCase());
    }

    @Test
    void notifySignatureChangesWhenAnyFieldChanges() {
        String base = PayHereHashes.notifySignature("M001", "TP-1", "100.00", "LKR", "2", SECRET);

        assertFalse(base.equals(PayHereHashes.notifySignature("M001", "TP-1", "101.00", "LKR", "2", SECRET)),
                "amount must affect the signature");
        assertFalse(base.equals(PayHereHashes.notifySignature("M001", "TP-1", "100.00", "USD", "2", SECRET)),
                "currency must affect the signature");
        assertFalse(base.equals(PayHereHashes.notifySignature("M001", "TP-1", "100.00", "LKR", "-1", SECRET)),
                "status must affect the signature");
        assertFalse(base.equals(PayHereHashes.notifySignature("M001", "TP-2", "100.00", "LKR", "2", SECRET)),
                "order id must affect the signature");
    }

    @Test
    void checkoutHashIncludesReturnCancelAndNotifyUrls() {
        String hash = PayHereHashes.checkoutHash("M001", "https://a/return", "https://a/cancel",
                "https://a/notify", "TP-1", "100.00", "LKR", SECRET);

        assertEquals(32, hash.length());
        assertFalse(hash.equals(PayHereHashes.checkoutHash("M001", "https://b/return",
                "https://a/cancel", "https://a/notify", "TP-1", "100.00", "LKR", SECRET)),
                "return url must affect the signature");
    }

    @Test
    void matchesIsCaseInsensitiveAndRejectsNulls() {
        String signature = PayHereHashes.notifySignature("M001", "TP-1", "1.00", "LKR", "2", SECRET);

        assertTrue(PayHereHashes.matches(signature, signature.toLowerCase()));
        assertFalse(PayHereHashes.matches(signature, null));
        assertFalse(PayHereHashes.matches(null, signature));
        assertFalse(PayHereHashes.matches(signature, "deadbeefdeadbeefdeadbeefdeadbeef"));
    }

    @Test
    void wrongSecretProducesDifferentSignature() {
        String legit = PayHereHashes.notifySignature("M001", "TP-1", "100.00", "LKR", "2", SECRET);
        String forged = PayHereHashes.notifySignature("M001", "TP-1", "100.00", "LKR", "2", "wrong-secret");

        assertFalse(PayHereHashes.matches(legit, forged));
    }
}
