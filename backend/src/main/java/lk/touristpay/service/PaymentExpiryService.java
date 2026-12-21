package lk.touristpay.service;

import lk.touristpay.domain.Payment;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Expires stale pending payment attempts so an abandoned checkout can never be
 * completed later with an outdated amount or session.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentExpiryService {

    private final PaymentRepository payments;

    /** Runs every 5 minutes. */
    @Scheduled(fixedDelayString = "PT5M", initialDelayString = "PT1M")
    public void schedule() {
        int expired = expireOverduePayments();
        if (expired > 0) {
            log.info("Expired {} overdue payment attempt(s)", expired);
        }
    }

    @Transactional
    public int expireOverduePayments() {
        List<Payment> overdue = payments.findByStatusAndExpiresAtBefore(
                PaymentStatus.PENDING, LocalDateTime.now());
        for (Payment payment : overdue) {
            payment.setStatus(PaymentStatus.EXPIRED);
            payment.setFailureReason("Payment link expired");
            payment.setProcessedAt(LocalDateTime.now());
            payments.save(payment);
        }
        return overdue.size();
    }
}
