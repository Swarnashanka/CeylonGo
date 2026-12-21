package lk.ceylongo.repository;

import lk.ceylongo.domain.CurrencyRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CurrencyRateRepository extends JpaRepository<CurrencyRate, String> {

    List<CurrencyRate> findByEnabledTrueOrderByCode();

    List<CurrencyRate> findAllByOrderByCode();
}
