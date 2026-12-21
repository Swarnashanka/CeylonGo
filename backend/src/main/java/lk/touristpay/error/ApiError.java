package lk.touristpay.error;

import java.time.Instant;
import java.util.Map;

/**
 * Uniform error body returned by the API.
 *
 * @param timestamp   when the error occurred
 * @param status      HTTP status code
 * @param error       HTTP reason phrase
 * @param message     human readable, safe-to-display message
 * @param path        request path that produced the error
 * @param fieldErrors validation errors keyed by field name (optional)
 */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors) {
}
