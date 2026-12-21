package lk.ceylongo.dto;

import java.math.BigDecimal;

/**
 * Currency used for display conversion. {@code rate} = LKR per 1 unit.
 */
public record CurrencyResponse(
        String code,
        String name,
        String symbol,
        BigDecimal rate,
        boolean enabled) {
}
