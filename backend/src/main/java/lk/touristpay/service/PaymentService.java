package lk.touristpay.service;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Booking;
import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentNotification;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.PaymentTransaction;
import lk.touristpay.domain.PaymentType;
import lk.touristpay.dto.NotificationResponse;
import lk.touristpay.dto.PageResponse;
import lk.touristpay.dto.PaymentIntentRequest;
import lk.touristpay.dto.PaymentIntentResponse;
import lk.touristpay.dto.PaymentResponse;
import lk.touristpay.dto.PaymentStatusResponse;
import lk.touristpay.dto.SimulatePaymentRequest;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.PaymentTransactionRepository;
import lk.touristpay.security.SecurityUtils;
import lk.touristpay.service.payhere.PayHereHashes;
import lk.touristpay.service.payhere.PaymentGatewayRouter;
import lk.touristpay.service.payhere.PaymentNotificationProcessor;
import lk.touristpay.service.payhere.ProcessOutcome;
import lk.touristpay.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;

/**
 * Payment orchestration: creating payment attempts (deposit / balance / full),
 * exposing status to the owner, and receiving gateway notifications.
 *
 * <p>Money state is only ever changed by {@link PaymentNotificationProcessor}
 * after server side signature verification. The API never accepts a
 * client-side "payment successful" claim.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private static final int MAX_PAGE_SIZE = 60;

    private final PaymentRepository payments;
    private final BookingRepository bookings;
    private final PaymentTransactionRepository transactions;
    private final PaymentNotificationProcessor processor;
    private final PaymentGatewayRouter gatewayRouter;
    private final AppProperties appProperties;

    /**
     * Starts a deposit, balance or full payment for a booking.
     * Re-invoking with an identical pending attempt returns the same payment
     * (idempotent) instead of creating a second one.
     */
    @Transactional
    public PaymentIntentResponse createIntent(Long userId, PaymentIntentRequest request) {
        Booking booking = bookings.findByReference(request.bookingReference())
                .orElseThrow(() -> ApiException.notFound("Booking not found"));
        assertOwnerOrAdmin(booking, userId);

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw ApiException.conflict("This booking has been cancelled");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw ApiException.conflict("This booking is already completed");
        }

        BigDecimal amount = resolveAmount(booking, request.type());
        if (amount.signum() <= 0) {
            throw ApiException.conflict("This booking is already fully paid");
        }

        for (Payment existing : payments.findByBookingIdAndStatusOrderByCreatedAtDesc(
                booking.getId(), PaymentStatus.PENDING)) {
            if (!existing.isExpiredByTime()
                    && existing.getType() == request.type()
                    && existing.getAmount().compareTo(amount) == 0) {
                log.info("Reusing pending payment {} for booking {}",
                        existing.getReference(), booking.getReference());
                return toIntent(existing);
            }
        }

        Payment payment = new Payment();
        payment.setReference(ReferenceGenerator.paymentReference());
        payment.setBooking(booking);
        payment.setUser(booking.getUser());
        payment.setType(request.type());
        payment.setAmount(amount);
        payment.setCurrency(booking.getCurrency());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setGateway(gatewayRouter.activeGatewayName());
        payment.setExpiresAt(LocalDateTime.now()
                .plusMinutes(appProperties.getBooking().getPaymentLinkTtlMinutes()));
        payments.save(payment);

        payment.setPaymentLink(gatewayRouter.activeGateway()
                .buildPaymentLink(payment, booking, booking.getUser()));
        payments.save(payment);

        log.info("Created {} payment {} of {} {} for booking {}",
                payment.getType(), payment.getReference(), payment.getAmount(),
                payment.getCurrency(), booking.getReference());
        return toIntent(payment);
    }

    /**
     * The only status the frontend trusts. It reflects what the verified
     * gateway notifications have done to the payment and its booking.
     */
    @Transactional(readOnly = true)
    public PaymentStatusResponse status(String reference) {
        Payment payment = require(reference);
        assertOwnerOrAdmin(payment.getBooking(), SecurityUtils.currentUserId());

        String message = switch (payment.getStatus()) {
            case PENDING -> payment.isExpiredByTime()
                    ? "Payment session expired"
                    : "Waiting for payment confirmation";
            case PAID -> "Payment received";
            case FAILED -> payment.getFailureReason() == null
                    ? "Payment failed" : payment.getFailureReason();
            case EXPIRED -> "Payment session expired";
            case REFUNDED -> "Payment refunded";
        };
        return new PaymentStatusResponse(payment.getReference(), payment.getStatus(),
                payment.getBooking().getStatus(), message,
                payment.getBooking().getReference());
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> listMine(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Payment> result = payments.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return new PageResponse<>(result.getContent().stream().map(Mappers::toPayment).toList(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> adminList(PaymentStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Payment> result = status == null
                ? payments.findAllByOrderByCreatedAtDesc(pageable)
                : payments.findByStatusOrderByCreatedAtDesc(status, pageable);
        return new PageResponse<>(result.getContent().stream().map(Mappers::toPayment).toList(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    /**
     * Full payment record for the checkout page. The owner (or an
     * administrator) uses it to render amount, expiry and the payment link.
     */
    @Transactional(readOnly = true)
    public PaymentResponse detail(String reference) {
        Payment payment = payments.findByReferenceWithGraph(reference)
                .orElseThrow(() -> ApiException.notFound("Payment not found"));
        assertOwnerOrAdmin(payment.getBooking(), SecurityUtils.currentUserId());
        return Mappers.toPayment(payment);
    }

    /** Payment link used to render the QR code (owner or administrator). */
    @Transactional(readOnly = true)
    public String paymentLink(String reference) {
        Payment payment = require(reference);
        assertOwnerOrAdmin(payment.getBooking(), SecurityUtils.currentUserId());
        if (payment.getPaymentLink() == null) {
            throw ApiException.notFound("Payment link not available");
        }
        return payment.getPaymentLink();
    }

    /** Marks a settled payment as refunded (administrator only). */
    @Transactional
    public PaymentResponse refund(Long id, String reason) {
        Payment payment = payments.findById(id)
                .orElseThrow(() -> ApiException.notFound("Payment not found"));
        if (payment.getStatus() != PaymentStatus.PAID) {
            throw ApiException.conflict("Only settled payments can be refunded");
        }
        LocalDateTime now = LocalDateTime.now();
        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setFailureReason(reason == null || reason.isBlank() ? "Refunded by administrator" : reason);
        payment.setProcessedAt(now);
        payments.save(payment);

        transactions.save(new PaymentTransaction(payment, PaymentTransaction.Type.REFUND,
                payment.getAmount(), payment.getCurrency(),
                payment.getReference() + ":REFUND", null,
                payment.getFailureReason(), now));

        log.warn("Administrator refunded payment {} ({} {}): {}",
                payment.getReference(), payment.getAmount(), payment.getCurrency(),
                payment.getFailureReason());
        return Mappers.toPayment(payment);
    }

    /**
     * Receives a signed notification from the PayHere notify URL.
     * Runs without an outer transaction on purpose: a duplicate-key violation
     * from a gateway retry must be catchable without poisoning a transaction.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public NotificationResponse handleGatewayNotification(Map<String, String> payload) {
        try {
            ProcessOutcome outcome = processor.process(payload, PaymentNotification.Source.PAYHERE);
            return new NotificationResponse(outcome.message(), outcome.accepted());
        } catch (DataIntegrityViolationException ex) {
            log.info("Duplicate gateway notification ignored (order {})",
                    payload == null ? "?" : payload.get("order_id"));
            return new NotificationResponse("Notification already processed", true);
        }
    }

    /**
     * Development only helper: emits a properly signed notification for the
     * simulated checkout page through the exact same verification pipeline.
     * Available only while {@code PAYHERE_MODE=SIMULATED}.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public NotificationResponse simulate(Long userId, SimulatePaymentRequest request) {
        if (!gatewayRouter.isSimulated()) {
            throw ApiException.notFound("Simulation is disabled in this environment");
        }

        Payment payment = payments.findByReferenceWithGraph(request.paymentReference())
                .orElseThrow(() -> ApiException.notFound("Payment not found"));

        if (!SecurityUtils.isCurrentUserAdmin()
                && !payment.getUser().getId().equals(userId)) {
            log.warn("User id {} attempted to simulate foreign payment {}",
                    userId, payment.getReference());
            throw ApiException.forbidden("You can only complete your own payments");
        }
        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw ApiException.conflict("This payment has already been processed");
        }
        if (payment.isExpiredByTime()) {
            throw ApiException.conflict("This payment link has expired, create a new one");
        }

        boolean success = "SUCCESS".equalsIgnoreCase(request.outcome());
        String statusCode = success ? "2" : "-1";
        String amount = String.format(Locale.ROOT, "%.2f", payment.getAmount());
        String signature = PayHereHashes.notifySignature(
                gatewayRouter.merchantId(), payment.getReference(), amount,
                payment.getCurrency(), statusCode, gatewayRouter.merchantSecret());

        Map<String, String> payload = Map.of(
                "merchant_id", gatewayRouter.merchantId(),
                "order_id", payment.getReference(),
                "payhere_amount", amount,
                "payhere_currency", payment.getCurrency(),
                "status_code", statusCode,
                "status_message", success ? "Simulated successful payment" : "Simulated cancelled payment",
                "md5sig", signature);

        ProcessOutcome outcome;
        try {
            outcome = processor.process(payload, PaymentNotification.Source.SIMULATED);
        } catch (DataIntegrityViolationException ex) {
            // concurrent retry of the same notification
            return new NotificationResponse("Notification already processed", true);
        }
        log.info("Simulated {} notification for {}: {}", request.outcome(),
                payment.getReference(), outcome.code());
        return new NotificationResponse(outcome.message(), outcome.accepted());
    }

    // ------------------------------------------------------------ internals

    private BigDecimal resolveAmount(Booking booking, PaymentType type) {
        if (type == PaymentType.DEPOSIT
                && booking.getPaymentPlan() == lk.touristpay.domain.PaymentPlan.DEPOSIT) {
            return booking.getDepositAmount().subtract(booking.getAmountPaid())
                    .max(BigDecimal.ZERO).setScale(2);
        }
        return booking.getBalanceDue().max(BigDecimal.ZERO).setScale(2);
    }

    private PaymentIntentResponse toIntent(Payment payment) {
        return new PaymentIntentResponse(payment.getReference(), payment.getType(),
                payment.getAmount(), payment.getCurrency(), payment.getStatus(),
                payment.getPaymentLink(), payment.getExpiresAt(), gatewayRouter.isSimulated());
    }

    private Payment require(String reference) {
        return payments.findByReference(reference)
                .orElseThrow(() -> ApiException.notFound("Payment not found"));
    }

    private void assertOwnerOrAdmin(Booking booking, Long userId) {
        if (SecurityUtils.isCurrentUserAdmin()) {
            return;
        }
        if (!booking.getUser().getId().equals(userId)) {
            log.warn("User id {} attempted to access payment for booking {}",
                    userId, booking.getReference());
            throw ApiException.forbidden("You do not have access to this payment");
        }
    }

    private int clampSize(int size) {
        return size <= 0 ? 20 : Math.min(size, MAX_PAGE_SIZE);
    }
}
