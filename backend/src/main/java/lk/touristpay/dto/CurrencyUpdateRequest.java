package lk.touristpay.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Administrator payload for editing an exchange rate. */
public record CurrencyUpdateRequest(
        @NotBlank
        @Pattern(regexp = "^[A-Z]{3}$", message = "Currency code must be 3 uppercase letters")
        String code,

        @Size(max = 60) String name,

        @Size(max = 8) String symbol,

        @NotNull(message = "Rate is required")
        @DecimalMin(value = "0.000001", message = "Rate must be greater than zero")
        @DecimalMax(value = "1000000", message = "Rate is implausibly high")
        BigDecimal rate,

        Boolean enabled) {
}
