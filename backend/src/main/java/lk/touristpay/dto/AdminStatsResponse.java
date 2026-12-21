package lk.touristpay.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aggregated figures for the administrator dashboard.
 */
public record AdminStatsResponse(
        long totalTours,
        long activeTours,
        long totalBookings,
        long pendingBookings,
        long confirmedBookings,
        long totalTourists,
        BigDecimal totalRevenueLkr,
        BigDecimal pendingRevenueLkr,
        long successfulPayments,
        long pendingPayments,
        List<BookingSummary> recentBookings) {

    /** Compact booking row used in the dashboard table. */
    public record BookingSummary(
            String reference,
            String touristName,
            String tourTitle,
            String startDate,
            int guests,
            String status,
            BigDecimal totalAmount,
            String createdAt) {
    }
}
