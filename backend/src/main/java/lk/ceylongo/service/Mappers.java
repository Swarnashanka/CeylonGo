package lk.ceylongo.service;

import lk.ceylongo.domain.Booking;
import lk.ceylongo.domain.CurrencyRate;
import lk.ceylongo.domain.Payment;
import lk.ceylongo.domain.TourPackage;
import lk.ceylongo.domain.UserAccount;
import lk.ceylongo.dto.AdminUserResponse;
import lk.ceylongo.dto.BookingResponse;
import lk.ceylongo.dto.CurrencyResponse;
import lk.ceylongo.dto.PaymentResponse;
import lk.ceylongo.dto.TourDetail;
import lk.ceylongo.dto.TourSummary;
import lk.ceylongo.dto.UserResponse;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Stateless entity to DTO conversions shared by several services.
 */
public final class Mappers {

    private Mappers() {
    }

    public static UserResponse toUser(UserAccount user) {
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(),
                user.getPhone(), user.getCountry(),
                user.getRole() == null ? "TOURIST" : user.getRole().name(),
                user.getCreatedAt());
    }

    public static AdminUserResponse toAdminUser(UserAccount user) {
        return new AdminUserResponse(user.getId(), user.getFullName(), user.getEmail(),
                user.getPhone(), user.getCountry(),
                user.getRole() == null ? "TOURIST" : user.getRole().name(),
                user.isEnabled(), user.getLastLoginAt(), user.getCreatedAt());
    }

    public static CurrencyResponse toCurrency(CurrencyRate rate) {
        return new CurrencyResponse(rate.getCode(), rate.getName(), rate.getSymbol(),
                rate.getRateVsLkr(), rate.isEnabled());
    }

    public static TourSummary toSummary(TourPackage tour) {
        return new TourSummary(tour.getId(), tour.getSlug(), tour.getTitle(), tour.getSummary(),
                tour.getDestination(), tour.getCategory(), tour.getDurationDays(),
                tour.getDurationNights(), tour.getMaxGuests(), tour.getPriceLkr(),
                tour.getDiscountPercent(), tour.getDiscountedPriceLkr(),
                tour.getRating(), tour.getReviewCount(), tour.getImageUrl(),
                tour.isFeatured(), tour.isActive());
    }

    public static TourDetail toDetail(TourPackage tour) {
        BigDecimal discounted = tour.getDiscountedPriceLkr();
        BigDecimal depositPercent = tour.getDepositPercent() == null ? BigDecimal.ZERO : tour.getDepositPercent();
        BigDecimal depositAmount = discounted.multiply(depositPercent)
                .divide(new BigDecimal("100"), 2, java.math.RoundingMode.CEILING);

        return new TourDetail(tour.getId(), tour.getSlug(), tour.getTitle(), tour.getSummary(),
                tour.getDescription(), tour.getDestination(), tour.getCategory(),
                tour.getDurationDays(), tour.getDurationNights(), tour.getMaxGuests(),
                tour.getPriceLkr(), tour.getDiscountPercent(), discounted,
                depositPercent, depositAmount,
                tour.getRating(), tour.getReviewCount(),
                splitLines(tour.getHighlights()),
                splitLines(tour.getItinerary()),
                splitLines(tour.getIncludesList()),
                splitLines(tour.getExcludesList()),
                tour.getImageUrl(), tour.isFeatured(), tour.isActive());
    }

    public static PaymentResponse toPayment(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getReference(),
                payment.getType(),
                payment.getStatus(),
                payment.getMethod(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getBooking() == null ? null : payment.getBooking().getReference(),
                payment.getBooking() == null || payment.getBooking().getTour() == null
                        ? null : payment.getBooking().getTour().getTitle(),
                payment.getPaymentLink(),
                payment.getFailureReason(),
                payment.getCreatedAt(),
                payment.getProcessedAt(),
                payment.getExpiresAt());
    }

    public static BookingResponse toBooking(Booking booking, List<Payment> payments) {
        return new BookingResponse(
                booking.getId(),
                booking.getReference(),
                booking.getStatus(),
                booking.getPaymentPlan(),
                booking.getTour() == null ? null : booking.getTour().getSlug(),
                booking.getTour() == null ? null : booking.getTour().getTitle(),
                booking.getTour() == null ? null : booking.getTour().getImageUrl(),
                booking.getTour() == null ? null : booking.getTour().getDestination(),
                booking.getStartDate(),
                booking.getEndDate(),
                booking.getTour() == null ? 0 : booking.getTour().getDurationDays(),
                booking.getGuests(),
                booking.getContactPhone(),
                booking.getSpecialRequests(),
                booking.getCurrency(),
                booking.getTotalAmount(),
                booking.getDepositAmount(),
                booking.getAmountPaid(),
                booking.getBalanceDue(),
                booking.getConfirmedAt(),
                booking.getCancelledAt(),
                booking.getCancellationReason(),
                booking.getCreatedAt(),
                payments == null ? List.of() : payments.stream().map(Mappers::toPayment).toList());
    }

    /**
     * Line based text fields store their items separated by '|'.
     */
    public static List<String> splitLines(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        return Arrays.stream(value.split("\\|"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public static String joinLines(List<String> items) {
        if (items == null || items.isEmpty()) {
            return null;
        }
        List<String> cleaned = new ArrayList<>();
        for (String item : items) {
            if (item != null && !item.isBlank()) {
                cleaned.add(item.trim());
            }
        }
        return cleaned.isEmpty() ? null : String.join("|", cleaned);
    }
}
