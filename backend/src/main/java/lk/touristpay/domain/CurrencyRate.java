package lk.touristpay.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Exchange rate used for multi-currency price display.
 *
 * <p>{@code rateVsLkr} = how many Sri Lankan Rupees one unit of the currency is
 * worth. Amounts are always stored and charged in LKR; conversion is display only.</p>
 */
@Entity
@Table(name = "currency_rate")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CurrencyRate {

    @Id
    @Column(name = "code", nullable = false, length = 3)
    private String code;

    @Column(name = "name", nullable = false, length = 60)
    private String name;

    @Column(name = "symbol", nullable = false, length = 8)
    private String symbol;

    @Column(name = "rate_vs_lkr", nullable = false, precision = 18, scale = 6)
    private BigDecimal rateVsLkr;

    @Column(name = "enabled", nullable = false)
    private boolean enabled = true;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /** Converts an amount stored in LKR into this currency. */
    public BigDecimal convertFromLkr(BigDecimal amountLkr) {
        if (rateVsLkr == null || rateVsLkr.signum() == 0 || amountLkr == null) {
            return amountLkr;
        }
        return amountLkr.divide(rateVsLkr, 2, java.math.RoundingMode.HALF_UP);
    }
}
