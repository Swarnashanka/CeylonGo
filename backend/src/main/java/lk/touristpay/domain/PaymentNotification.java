package lk.touristpay.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Every inbound payment notification (real or simulated) is persisted before
 * processing. The unique {@code md5sig} column is what makes gateway retries
 * idempotent at the database level.
 */
@Entity
@Table(name = "payment_notification",
        indexes = {@Index(name = "ix_payment_notification_order", columnList = "order_id")})
@Getter
@Setter
@NoArgsConstructor
public class PaymentNotification {

    public enum Source {
        PAYHERE, SIMULATED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_id")
    private Long paymentId;

    @Column(name = "merchant_id", length = 64)
    private String merchantId;

    @Column(name = "order_id", nullable = false, length = 64)
    private String orderId;

    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(length = 6)
    private String currency;

    @Column(name = "status_code")
    private Integer statusCode;

    @Column(name = "md5sig", nullable = false, length = 64)
    private String md5sig;

    @Column(name = "signature_valid", nullable = false)
    private boolean signatureValid;

    @Column(nullable = false, length = 40)
    private String outcome;

    @Column(nullable = false)
    private boolean processed;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Source source = Source.PAYHERE;

    @Column(name = "received_at", nullable = false, updatable = false)
    private LocalDateTime receivedAt;

    @PrePersist
    void onCreate() {
        if (receivedAt == null) {
            receivedAt = LocalDateTime.now();
        }
    }
}
