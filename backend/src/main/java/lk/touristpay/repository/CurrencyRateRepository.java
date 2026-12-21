package lk.touristpay.repository;

import lk.touristpay.domain.CurrencyRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CurrencyRateRepository extends JpaRepository<CurrencyRate, String> {

    List<CurrencyRate> findByEnabledTrueOrderByCode();

    List<CurrencyRate> findAllByOrderByCode();
}
