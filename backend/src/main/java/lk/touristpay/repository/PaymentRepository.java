package lk.touristpay.repository;

import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByReference(String reference);

    /**
     * Loads a payment together with its booking, tour and payer so the detached
     * graph can safely be read outside a transaction (e.g. simulated checkout).
     */
    @Query("""
            select p from Payment p
            join fetch p.booking b
            join fetch b.tour
            join fetch p.user
            where p.reference = :reference
            """)
    Optional<Payment> findByReferenceWithGraph(@Param("reference") String reference);

    /**
     * Row lock used while applying a gateway notification so that concurrent
     * callbacks for the same payment are serialised.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.reference = :reference")
    Optional<Payment> findByReferenceForUpdate(@Param("reference") String reference);

    boolean existsByBookingIdAndStatus(Long bookingId, PaymentStatus status);

    Page<Payment> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Payment> findByStatusOrderByCreatedAtDesc(PaymentStatus status, Pageable pageable);

    Page<Payment> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<Payment> findByBookingIdAndStatusOrderByCreatedAtDesc(Long bookingId, PaymentStatus status);

    List<Payment> findByBookingIdOrderByCreatedAtDesc(Long bookingId);

    List<Payment> findByBookingIdInOrderByCreatedAtDesc(java.util.Collection<Long> bookingIds);

    List<Payment> findByStatusAndExpiresAtBefore(PaymentStatus status, LocalDateTime cutoff);

    long countByStatus(PaymentStatus status);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.status = :status")
    java.math.BigDecimal sumAmountByStatus(@Param("status") PaymentStatus status);
}
