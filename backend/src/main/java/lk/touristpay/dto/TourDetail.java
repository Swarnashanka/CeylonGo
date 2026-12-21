package lk.touristpay.dto;

import lk.touristpay.domain.TourCategory;

import java.math.BigDecimal;
import java.util.List;

/** Full tour package detail returned by the tour detail endpoint. */
public record TourDetail(
        Long id,
        String slug,
        String title,
        String summary,
        String description,
        String destination,
        TourCategory category,
        int durationDays,
        int durationNights,
        int maxGuests,
        BigDecimal priceLkr,
        BigDecimal discountPercent,
        BigDecimal discountedPriceLkr,
        BigDecimal depositPercent,
        BigDecimal depositAmountLkr,
        BigDecimal rating,
        int reviewCount,
        List<String> highlights,
        List<String> itinerary,
        List<String> includes,
        List<String> excludes,
        String imageUrl,
        boolean featured,
        boolean active) {
}
