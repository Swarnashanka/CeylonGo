package lk.touristpay.repository;

import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByReference(String reference);

    Page<Booking> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Booking> findByStatusOrderByCreatedAtDesc(BookingStatus status, Pageable pageable);

    Page<Booking> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /**
     * Guests already committed to overlapping dates for a tour.
     * Used for availability checks before a new reservation is accepted.
     */
    @Query("""
            select coalesce(sum(b.guests), 0) from Booking b
            where b.tour.id = :tourId
              and b.status in (lk.touristpay.domain.BookingStatus.PENDING,
                               lk.touristpay.domain.BookingStatus.CONFIRMED)
              and b.startDate <= :endDate
              and b.endDate   >= :startDate
              and (:excludeBookingId is null or b.id <> :excludeBookingId)
            """)
    long sumGuestsInPeriod(@Param("tourId") Long tourId,
                           @Param("startDate") LocalDate startDate,
                           @Param("endDate") LocalDate endDate,
                           @Param("excludeBookingId") Long excludeBookingId);

    @Query("select coalesce(sum(b.amountPaid), 0) from Booking b where b.status = :status")
    BigDecimal sumPaidByStatus(@Param("status") BookingStatus status);

    long countByStatus(BookingStatus status);

    List<Booking> findTop5ByOrderByCreatedAtDesc();
}
