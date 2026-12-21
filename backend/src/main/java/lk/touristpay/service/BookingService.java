package lk.touristpay.service;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentPlan;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.TourPackage;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.dto.BookingRequest;
import lk.touristpay.dto.BookingResponse;
import lk.touristpay.dto.PageResponse;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.TourPackageRepository;
import lk.touristpay.repository.UserAccountRepository;
import lk.touristpay.security.SecurityUtils;
import lk.touristpay.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Reservation lifecycle: availability checks, pricing, deposit computation,
 * cancellation and administrator status changes.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private static final int MAX_PAGE_SIZE = 60;

    private final BookingRepository bookings;
    private final TourPackageRepository tours;
    private final PaymentRepository payments;
    private final UserAccountRepository users;
    private final AppProperties appProperties;

    @Transactional
    public BookingResponse create(Long userId, BookingRequest request) {
        TourPackage tour = tours.findById(request.tourId())
                .orElseThrow(() -> ApiException.notFound("Tour not found"));
        if (!tour.isActive()) {
            throw ApiException.unprocessable("This tour is no longer available for booking");
        }

        LocalDate today = LocalDate.now();
        LocalDate start = request.startDate();
        if (start == null || start.isBefore(today)) {
            throw ApiException.unprocessable("Start date cannot be in the past");
        }
        if (start.isAfter(today.plusYears(2))) {
            throw ApiException.unprocessable("Start date must be within the next two years");
        }

        int guests = request.guests();
        if (guests < 1) {
            throw ApiException.unprocessable("At least one guest is required");
        }
        if (guests > tour.getMaxGuests()) {
            throw ApiException.unprocessable(
                    "This tour supports a maximum of " + tour.getMaxGuests() + " guests");
        }

        LocalDate end = start.plusDays(tour.getDurationDays() - 1L);

        long alreadyTaken = bookings.sumGuestsInPeriod(tour.getId(), start, end, null);
        if (alreadyTaken + guests > tour.getMaxGuests()) {
            long remaining = Math.max(tour.getMaxGuests() - alreadyTaken, 0);
            throw ApiException.conflict(remaining == 0
                    ? "This tour is fully booked for the selected dates"
                    : "Only " + remaining + " guest place(s) remain for the selected dates");
        }

        BigDecimal unitPrice = tour.getDiscountedPriceLkr();
        BigDecimal total = unitPrice.multiply(BigDecimal.valueOf(guests))
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal deposit = computeDeposit(tour, total, request.paymentPlan());

        UserAccount user = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Account not found"));

        Booking booking = new Booking();
        booking.setReference(ReferenceGenerator.bookingReference());
        booking.setUser(user);
        booking.setTour(tour);
        booking.setStartDate(start);
        booking.setEndDate(end);
        booking.setGuests(guests);
        booking.setContactPhone(blankToNull(request.contactPhone()));
        booking.setSpecialRequests(blankToNull(request.specialRequests()));
        booking.setStatus(BookingStatus.PENDING);
        booking.setPaymentPlan(request.paymentPlan());
        booking.setTotalAmount(total);
        booking.setCurrency("LKR");
        booking.setDepositAmount(deposit);
        booking.setAmountPaid(BigDecimal.ZERO);
        bookings.save(booking);

        log.info("Created booking {} for tour {} ({} guests, {})", booking.getReference(),
                tour.getSlug(), guests, total);
        return Mappers.toBooking(booking, List.of());
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listMine(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Booking> result = bookings.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return new PageResponse<>(hydrate(result.getContent()), result.getNumber(),
                result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    /** Owner or administrator may read a booking. */
    @Transactional(readOnly = true)
    public BookingResponse get(String reference) {
        Booking booking = require(reference);
        assertCanAccess(booking);
        return Mappers.toBooking(booking, payments.findByBookingIdOrderByCreatedAtDesc(booking.getId()));
    }

    /** Tourist self-cancellation while the tour has not started. */
    @Transactional
    public BookingResponse cancel(String reference, String reason) {
        Booking booking = require(reference);
        assertCanAccess(booking);

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return Mappers.toBooking(booking,
                    payments.findByBookingIdOrderByCreatedAtDesc(booking.getId()));
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw ApiException.conflict("A completed booking cannot be cancelled");
        }
        if (!booking.getStartDate().isAfter(LocalDate.now())) {
            throw ApiException.conflict("Bookings can only be cancelled before the start date");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(java.time.LocalDateTime.now());
        booking.setCancellationReason(blankToNull(reason) == null
                ? "Cancelled by tourist" : blankToNull(reason).substring(0,
                        Math.min(blankToNull(reason).length(), 400)));
        bookings.save(booking);

        // Outstanding payment attempts are no longer collectable.
        for (Payment payment : payments.findByBookingIdAndStatusOrderByCreatedAtDesc(
                booking.getId(), PaymentStatus.PENDING)) {
            payment.setStatus(PaymentStatus.EXPIRED);
            payment.setFailureReason("Booking cancelled");
            payment.setProcessedAt(java.time.LocalDateTime.now());
        }

        log.info("Booking {} cancelled", reference);
        return Mappers.toBooking(booking,
                payments.findByBookingIdOrderByCreatedAtDesc(booking.getId()));
    }

    // ------------------------------------------------------- administrator

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> adminList(BookingStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Booking> result = status == null
                ? bookings.findAllByOrderByCreatedAtDesc(pageable)
                : bookings.findByStatusOrderByCreatedAtDesc(status, pageable);
        return new PageResponse<>(hydrate(result.getContent()), result.getNumber(),
                result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public BookingResponse adminUpdateStatus(Long id, BookingStatus target, String reason) {
        Booking booking = bookings.findById(id)
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
        BookingStatus current = booking.getStatus();

        if (target == current) {
            return Mappers.toBooking(booking,
                    payments.findByBookingIdOrderByCreatedAtDesc(booking.getId()));
        }
        if (current == BookingStatus.COMPLETED) {
            throw ApiException.conflict("A completed booking cannot be changed");
        }
        if (target == BookingStatus.COMPLETED && current != BookingStatus.CONFIRMED) {
            throw ApiException.conflict("Only confirmed bookings can be completed");
        }

        booking.setStatus(target);
        if (target == BookingStatus.CANCELLED) {
            booking.setCancelledAt(java.time.LocalDateTime.now());
            booking.setCancellationReason(reason == null || reason.isBlank()
                    ? "Cancelled by administrator" : reason.substring(0, Math.min(reason.length(), 400)));
            for (Payment payment : payments.findByBookingIdAndStatusOrderByCreatedAtDesc(
                    booking.getId(), PaymentStatus.PENDING)) {
                payment.setStatus(PaymentStatus.EXPIRED);
                payment.setFailureReason("Booking cancelled");
                payment.setProcessedAt(java.time.LocalDateTime.now());
            }
        } else if (target == BookingStatus.CONFIRMED && booking.getConfirmedAt() == null) {
            booking.setConfirmedAt(java.time.LocalDateTime.now());
        } else if (target == BookingStatus.PENDING) {
            booking.setConfirmedAt(null);
        }
        bookings.save(booking);
        log.info("Administrator changed booking {} from {} to {}", booking.getReference(),
                current, target);
        return Mappers.toBooking(booking,
                payments.findByBookingIdOrderByCreatedAtDesc(booking.getId()));
    }

    // ------------------------------------------------------------ internals

    private BigDecimal computeDeposit(TourPackage tour, BigDecimal total, PaymentPlan plan) {
        if (plan == PaymentPlan.FULL) {
            return total;
        }
        BigDecimal percent = tour.getDepositPercent();
        if (percent == null || percent.signum() <= 0) {
            percent = BigDecimal.valueOf(appProperties.getBooking().getDepositDefaultPercent());
        }
        // Round up so the deposit is never less than the advertised percentage.
        BigDecimal deposit = total.multiply(percent)
                .divide(new BigDecimal("100"), 2, RoundingMode.CEILING);
        return deposit.min(total);
    }

    private List<BookingResponse> hydrate(List<Booking> pageContent) {
        if (pageContent.isEmpty()) {
            return List.of();
        }
        List<Long> ids = pageContent.stream().map(Booking::getId).toList();
        Map<Long, List<Payment>> paymentsByBooking = payments
                .findByBookingIdInOrderByCreatedAtDesc(ids).stream()
                .collect(Collectors.groupingBy(p -> p.getBooking().getId()));
        return pageContent.stream()
                .map(b -> Mappers.toBooking(b, paymentsByBooking.getOrDefault(b.getId(), List.of())))
                .toList();
    }

    private Booking require(String reference) {
        return bookings.findByReference(reference)
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
    }

    private void assertCanAccess(Booking booking) {
        Long currentUserId = SecurityUtils.currentUserId();
        boolean owner = booking.getUser().getId().equals(currentUserId);
        if (!owner && !SecurityUtils.isCurrentUserAdmin()) {
            log.warn("User id {} attempted to access booking {}", currentUserId,
                    booking.getReference());
            throw ApiException.forbidden("You do not have access to this booking");
        }
    }

    private int clampSize(int size) {
        return size <= 0 ? 12 : Math.min(size, MAX_PAGE_SIZE);
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
