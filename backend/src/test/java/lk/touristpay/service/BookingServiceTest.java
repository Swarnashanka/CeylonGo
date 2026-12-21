package lk.touristpay.service;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.PaymentPlan;
import lk.touristpay.domain.TourCategory;
import lk.touristpay.domain.TourPackage;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.dto.BookingRequest;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.TourPackageRepository;
import lk.touristpay.repository.UserAccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

/**
 * Pricing, availability and validation rules for reservations.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BookingServiceTest {

    @Mock private BookingRepository bookings;
    @Mock private TourPackageRepository tours;
    @Mock private PaymentRepository payments;
    @Mock private UserAccountRepository users;

    private BookingService bookingService;
    private TourPackage tour;
    private UserAccount tourist;

    @BeforeEach
    void setUp() {
        bookingService = new BookingService(bookings, tours, payments, users, new AppProperties());

        tour = new TourPackage();
        tour.setId(1L);
        tour.setSlug("test-tour");
        tour.setTitle("Test Tour");
        tour.setCategory(TourCategory.BEACH);
        tour.setDurationDays(3);
        tour.setMaxGuests(8);
        tour.setPriceLkr(new BigDecimal("10000.00"));
        tour.setDiscountPercent(new BigDecimal("10.00"));
        tour.setDepositPercent(new BigDecimal("20.00"));
        tour.setActive(true);

        tourist = new UserAccount();
        tourist.setId(9L);
        tourist.setEmail("tourist@example.com");
        tourist.setFullName("Test Tourist");

        when(tours.findById(1L)).thenReturn(Optional.of(tour));
        when(users.findById(9L)).thenReturn(Optional.of(tourist));
        when(bookings.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(bookings.sumGuestsInPeriod(anyLong(), any(), any(), any())).thenReturn(0L);
        when(payments.findByBookingIdOrderByCreatedAtDesc(anyLong())).thenReturn(java.util.List.of());
        when(payments.findByBookingIdAndStatusOrderByCreatedAtDesc(anyLong(), any()))
                .thenReturn(java.util.List.of());
    }

    private BookingRequest request(int guests, PaymentPlan plan) {
        return new BookingRequest(1L, LocalDate.now().plusDays(30), guests,
                "+441234567890", "", plan);
    }

    @Test
    void depositPlanChargesDepositPercentRoundedUp() {
        BookingResponseCapture capture = create(request(2, PaymentPlan.DEPOSIT));

        // discounted unit price = 10000 - 10% = 9000; total = 18000
        assertEquals(0, new BigDecimal("18000.00").compareTo(capture.total));
        // deposit = 20% of 18000 = 3600
        assertEquals(0, new BigDecimal("3600.00").compareTo(capture.deposit));
        assertEquals(BookingStatus.PENDING, capture.status);
    }

    @Test
    void depositRoundsUpInsteadOfUnderCollecting() {
        tour.setPriceLkr(new BigDecimal("999.99"));
        tour.setDiscountPercent(BigDecimal.ZERO);
        tour.setDepositPercent(new BigDecimal("15.00"));

        BookingResponseCapture capture = create(request(1, PaymentPlan.DEPOSIT));

        // 15% of 999.99 = 149.9985 -> 150.00 (CEILING, never under-collect)
        assertEquals(0, new BigDecimal("150.00").compareTo(capture.deposit));
    }

    @Test
    void fullPlanRequiresWholeAmountUpFront() {
        BookingResponseCapture capture = create(request(3, PaymentPlan.FULL));

        assertEquals(0, new BigDecimal("27000.00").compareTo(capture.total));
        assertEquals(0, capture.total.compareTo(capture.deposit));
    }

    @Test
    void rejectsPastStartDate() {
        BookingRequest request = new BookingRequest(1L, LocalDate.now().minusDays(1), 2,
                "", "", PaymentPlan.DEPOSIT);
        ApiException ex = assertThrows(ApiException.class, () -> create(request));
        assertTrue(ex.getMessage().contains("past"));
    }

    @Test
    void rejectsGuestCountAboveCapacity() {
        ApiException ex = assertThrows(ApiException.class,
                () -> create(request(9, PaymentPlan.DEPOSIT)));
        assertTrue(ex.getMessage().contains("maximum of 8"));
    }

    @Test
    void rejectsWhenDatesAreAlreadyFullyBooked() {
        when(bookings.sumGuestsInPeriod(anyLong(), any(), any(), any())).thenReturn(7L);

        ApiException ex = assertThrows(ApiException.class,
                () -> create(request(2, PaymentPlan.DEPOSIT)));
        assertTrue(ex.getMessage().contains("remain"));
    }

    @Test
    void rejectsInactiveTour() {
        tour.setActive(false);
        ApiException ex = assertThrows(ApiException.class,
                () -> create(request(1, PaymentPlan.DEPOSIT)));
        assertTrue(ex.getMessage().contains("no longer available"));
    }

    @Test
    void storesEndDateFromTourDuration() {
        LocalDate start = LocalDate.now().plusDays(10);
        BookingRequest request = new BookingRequest(1L, start, 2, "", "", PaymentPlan.DEPOSIT);
        BookingResponseCapture capture = create(request);

        assertEquals(start, capture.startDate);
        assertEquals(start.plusDays(2), capture.endDate);
        assertEquals("LKR", capture.currency);
    }

    // ------------------------------------------------------------- helpers

    private record BookingResponseCapture(BigDecimal total, BigDecimal deposit,
                                          BookingStatus status, LocalDate startDate,
                                          LocalDate endDate, String currency) {
    }

    private BookingResponseCapture create(BookingRequest request) {
        var response = bookingService.create(9L, request);
        ArgumentCaptor<Booking> captor = ArgumentCaptor.forClass(Booking.class);
        org.mockito.Mockito.verify(bookings).save(captor.capture());
        Booking saved = captor.getValue();
        return new BookingResponseCapture(saved.getTotalAmount(), saved.getDepositAmount(),
                saved.getStatus(), saved.getStartDate(), saved.getEndDate(), saved.getCurrency());
    }
}
