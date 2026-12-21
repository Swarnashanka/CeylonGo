package lk.touristpay.service;

import lk.touristpay.domain.CurrencyRate;
import lk.touristpay.dto.CurrencyResponse;
import lk.touristpay.dto.CurrencyUpdateRequest;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.CurrencyRateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Multi-currency price display. Amounts are always stored and charged in LKR;
 * exchange rates only affect how prices are shown to the tourist.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CurrencyService {

    private final CurrencyRateRepository rates;

    @Transactional(readOnly = true)
    public List<CurrencyResponse> listEnabled() {
        return rates.findByEnabledTrueOrderByCode().stream()
                .map(Mappers::toCurrency)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CurrencyResponse> listAll() {
        return rates.findAllByOrderByCode().stream()
                .map(Mappers::toCurrency)
                .toList();
    }

    @Transactional
    public CurrencyResponse updateRate(CurrencyUpdateRequest request) {
        CurrencyRate rate = rates.findById(request.code())
                .orElseThrow(() -> ApiException.notFound("Unknown currency " + request.code()));
        rate.setRateVsLkr(request.rate());
        if (request.name() != null && !request.name().isBlank()) {
            rate.setName(request.name().trim());
        }
        if (request.symbol() != null && !request.symbol().isBlank()) {
            rate.setSymbol(request.symbol().trim());
        }
        if (request.enabled() != null) {
            rate.setEnabled(request.enabled());
        }
        rates.save(rate);
        log.info("Administrator updated exchange rate {} to {} LKR", rate.getCode(),
                rate.getRateVsLkr());
        return Mappers.toCurrency(rate);
    }
}
