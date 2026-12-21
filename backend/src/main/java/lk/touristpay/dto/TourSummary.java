package lk.touristpay.dto;

import lk.touristpay.domain.TourCategory;

import java.math.BigDecimal;
import java.util.List;

/** Compact tour card used in listings. */
public record TourSummary(
        Long id,
        String slug,
        String title,
        String summary,
        String destination,
        TourCategory category,
        int durationDays,
        int durationNights,
        int maxGuests,
        BigDecimal priceLkr,
        BigDecimal discountPercent,
        BigDecimal discountedPriceLkr,
        BigDecimal rating,
        int reviewCount,
        String imageUrl,
        boolean featured) {
}
