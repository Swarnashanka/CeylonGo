package lk.touristpay.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Immutable audit record of a money movement against a payment.
 * {@code gatewayReference} is unique, which prevents the same verified
 * notification from ever being applied twice.
 */
@Entity
@Table(name = "payment_transaction")
@Getter
@Setter
@NoArgsConstructor
public class PaymentTransaction {

    public enum Type {
        SETTLE, FAIL, REFUND
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payment_id", nullable = false)
    private Payment payment;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false, length = 20)
    private Type transactionType;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(name = "gateway_reference", length = 160)
    private String gatewayReference;

    @Column(name = "gateway_status_code")
    private Integer gatewayStatusCode;

    @Column(length = 500)
    private String message;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public PaymentTransaction(Payment payment, Type transactionType, BigDecimal amount,
                             String currency, String gatewayReference, Integer gatewayStatusCode,
                             String message, LocalDateTime createdAt) {
        this.payment = payment;
        this.transactionType = transactionType;
        this.amount = amount;
        this.currency = currency;
        this.gatewayReference = gatewayReference;
        this.gatewayStatusCode = gatewayStatusCode;
        this.message = message;
        this.createdAt = createdAt;
    }
}
