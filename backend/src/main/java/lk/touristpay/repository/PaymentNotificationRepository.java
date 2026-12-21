package lk.touristpay.repository;

import lk.touristpay.domain.PaymentNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentNotificationRepository extends JpaRepository<PaymentNotification, Long> {

    boolean existsByMd5sig(String md5sig);

    List<PaymentNotification> findByOrderIdOrderByReceivedAtDesc(String orderId);

    List<PaymentNotification> findTop20ByOrderByReceivedAtDesc();
}
