package lk.touristpay.service.payhere;

import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentNotification;
import lk.touristpay.domain.PaymentPlan;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.PaymentType;
import lk.touristpay.domain.TourPackage;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentNotificationRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.PaymentTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for the notification pipeline: forged signatures, wrong amounts,
 * unknown orders and duplicate (retry) notifications must never credit a booking.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PaymentNotificationProcessorTest {

    private static final String MERCHANT_ID = "SIMULATED-MERCHANT-ID";
    private static final String SECRET = "simulated-merchant-secret-dev-only";

    @Mock private PaymentNotificationRepository notifications;
    @Mock private PaymentRepository payments;
    @Mock private BookingRepository bookings;
    @Mock private PaymentTransactionRepository transactions;
    @Mock private PaymentGatewayRouter router;

    private PaymentNotificationProcessor processor;
    private Payment payment;
    private Booking booking;

    @BeforeEach
    void setUp() {
        processor = new PaymentNotificationProcessor(notifications, payments, bookings,
                transactions, router);
        when(router.merchantId()).thenReturn(MERCHANT_ID);
        when(router.merchantSecret()).thenReturn(SECRET);
        when(notifications.existsByMd5sig(any())).thenReturn(false);
        when(notifications.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(notifications.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        when(payments.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(bookings.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(transactions.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UserAccount user = new UserAccount();
        user.setId(7L);
        user.setEmail("tourist@example.com");

        TourPackage tour = new TourPackage();
        tour.setId(3L);
        tour.setTitle("Test tour");

        booking = new Booking();
        booking.setId(11L);
        booking.setReference("BK-TEST01");
        booking.setUser(user);
        booking.setTour(tour);
        booking.setStatus(BookingStatus.PENDING);
        booking.setPaymentPlan(PaymentPlan.DEPOSIT);
        booking.setTotalAmount(new BigDecimal("200.00"));
        booking.setDepositAmount(new BigDecimal("40.00"));
        booking.setAmountPaid(BigDecimal.ZERO);

        payment = new Payment();
        payment.setId(5L);
        payment.setReference("TP-TEST01");
        payment.setBooking(booking);
        payment.setUser(user);
        payment.setType(PaymentType.DEPOSIT);
        payment.setAmount(new BigDecimal("40.00"));
        payment.setCurrency("LKR");
        payment.setStatus(PaymentStatus.PENDING);
        payment.setExpiresAt(LocalDateTime.now().plusMinutes(30));

        when(payments.findByReferenceForUpdate("TP-TEST01")).thenReturn(Optional.of(payment));
    }

    private Map<String, String> payload(String amount, String statusCode, String signature) {
        Map<String, String> map = new HashMap<>();
        map.put("merchant_id", MERCHANT_ID);
        map.put("order_id", "TP-TEST01");
        map.put("payhere_amount", amount);
        map.put("payhere_currency", "LKR");
        map.put("status_code", statusCode);
        map.put("status_message", "test");
        map.put("md5sig", signature);
        return map;
    }

    private String sign(String amount, String statusCode) {
        return PayHereHashes.notifySignature(MERCHANT_ID, "TP-TEST01", amount, "LKR",
                statusCode, SECRET);
    }

    @Test
    void forgedSignatureIsRejectedAndNeverTouchesThePayment() {
        Map<String, String> body = payload("40.00", "2", "deadbeefdeadbeefdeadbeefdeadbeef");

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertFalse(outcome.accepted());
        assertEquals("REJECTED_SIGNATURE", outcome.code());
        assertEquals(PaymentStatus.PENDING, payment.getStatus(), "payment must stay pending");
        verify(payments, never()).save(any());
        verify(bookings, never()).save(any());
    }

    @Test
    void wrongMerchantIsRejected() {
        Map<String, String> body = payload("40.00", "2", sign("40.00", "2"));
        body.put("merchant_id", "ATTACKER-MERCHANT");

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertFalse(outcome.accepted());
        assertEquals("REJECTED_SIGNATURE", outcome.code());
        assertEquals(PaymentStatus.PENDING, payment.getStatus());
    }

    @Test
    void amountMismatchIsRejected() {
        // correct signature, but computed for a different amount
        Map<String, String> body = payload("4000.00", "2", sign("4000.00", "2"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertFalse(outcome.accepted());
        assertEquals("AMOUNT_MISMATCH", outcome.code());
        assertEquals(PaymentStatus.PENDING, payment.getStatus());
        verify(bookings, never()).save(any());
    }

    @Test
    void unknownOrderIsRejected() {
        when(payments.findByReferenceForUpdate(any())).thenReturn(Optional.empty());
        Map<String, String> body = payload("40.00", "2", sign("40.00", "2"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertFalse(outcome.accepted());
        assertEquals("UNKNOWN_ORDER", outcome.code());
    }

    @Test
    void duplicateNotificationIsIgnoredWithoutReprocessing() {
        when(notifications.existsByMd5sig(any())).thenReturn(true);
        Map<String, String> body = payload("40.00", "2", sign("40.00", "2"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertTrue(outcome.accepted());
        assertEquals("DUPLICATE", outcome.code());
        verify(payments, never()).save(any());
        verify(bookings, never()).save(any());
    }

    @Test
    void validSuccessNotificationSettlesPaymentAndConfirmsBooking() {
        Map<String, String> body = payload("40.00", "2", sign("40.00", "2"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertTrue(outcome.accepted());
        assertEquals("ACCEPTED_PAID", outcome.code());
        assertEquals(PaymentStatus.PAID, payment.getStatus());
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        assertEquals(0, new BigDecimal("40.00").compareTo(booking.getAmountPaid()));

        ArgumentCaptor<lk.touristpay.domain.PaymentTransaction> txCaptor =
                ArgumentCaptor.forClass(lk.touristpay.domain.PaymentTransaction.class);
        verify(transactions).save(txCaptor.capture());
        assertEquals(lk.touristpay.domain.PaymentTransaction.Type.SETTLE,
                txCaptor.getValue().getTransactionType());
        assertEquals(sign("40.00", "2"), txCaptor.getValue().getGatewayReference());
    }

    @Test
    void cancelledNotificationMarksPaymentFailedButKeepsBookingPending() {
        Map<String, String> body = payload("40.00", "-1", sign("40.00", "-1"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.SIMULATED);

        assertTrue(outcome.accepted());
        assertEquals("ACCEPTED_FAILED", outcome.code());
        assertEquals(PaymentStatus.FAILED, payment.getStatus());
        assertEquals(BookingStatus.PENDING, booking.getStatus());
        assertEquals(0, BigDecimal.ZERO.compareTo(booking.getAmountPaid()));
    }

    @Test
    void paymentAlreadyPaidIsNotCreditedTwice() {
        payment.setStatus(PaymentStatus.PAID);
        booking.setAmountPaid(new BigDecimal("40.00"));
        Map<String, String> body = payload("40.00", "2", sign("40.00", "2"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertTrue(outcome.accepted());
        assertEquals("ALREADY_PAID", outcome.code());
        assertEquals(0, new BigDecimal("40.00").compareTo(booking.getAmountPaid()),
                "booking must not be credited twice");
    }

    @Test
    void pendingHoldDoesNotChangePaymentState() {
        Map<String, String> body = payload("40.00", "-3", sign("40.00", "-3"));

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertTrue(outcome.accepted());
        assertEquals("PENDING_HOLD", outcome.code());
        assertEquals(PaymentStatus.PENDING, payment.getStatus());
        verify(bookings, never()).save(any());
    }

    @Test
    void malformedNotificationIsRejectedBeforeAnyLookup() {
        Map<String, String> body = new HashMap<>();
        body.put("order_id", "TP-TEST01");

        ProcessOutcome outcome = processor.process(body, PaymentNotification.Source.PAYHERE);

        assertFalse(outcome.accepted());
        assertEquals("REJECTED_MALFORMED", outcome.code());
    }
}
