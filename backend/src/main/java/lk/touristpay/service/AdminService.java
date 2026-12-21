package lk.touristpay.service;

import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.domain.Role;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.dto.AdminStatsResponse;
import lk.touristpay.dto.AdminUserResponse;
import lk.touristpay.dto.AdminUserUpdateRequest;
import lk.touristpay.dto.BookingResponse;
import lk.touristpay.dto.PageResponse;
import lk.touristpay.error.ApiException;
import lk.touristpay.repository.BookingRepository;
import lk.touristpay.repository.PaymentRepository;
import lk.touristpay.repository.TourPackageRepository;
import lk.touristpay.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aggregated dashboard figures and account administration.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AdminService {

    private final TourPackageRepository tours;
    private final BookingRepository bookings;
    private final PaymentRepository payments;
    private final UserAccountRepository users;

    @Transactional(readOnly = true)
    public AdminStatsResponse stats() {
        long totalTours = tours.count();
        long activeTours = tours.countByActiveTrue();
        long totalBookings = bookings.count();
        long pendingBookings = bookings.countByStatus(BookingStatus.PENDING);
        long confirmedBookings = bookings.countByStatus(BookingStatus.CONFIRMED);
        long totalTourists = users.count();

        BigDecimal revenue = payments.sumAmountByStatus(PaymentStatus.PAID);
        BigDecimal pendingPaymentsAmount = payments.sumAmountByStatus(PaymentStatus.PENDING);

        List<AdminStatsResponse.BookingSummary> recent = bookings.findTop5ByOrderByCreatedAtDesc()
                .stream()
                .map(b -> new AdminStatsResponse.BookingSummary(
                        b.getReference(),
                        b.getUser().getFullName(),
                        b.getTour().getTitle(),
                        b.getStartDate() == null ? null : b.getStartDate().toString(),
                        b.getGuests(),
                        b.getStatus().name(),
                        b.getTotalAmount(),
                        b.getCreatedAt() == null ? null : b.getCreatedAt().toString()))
                .toList();

        long successfulPayments = payments.countByStatus(PaymentStatus.PAID);
        long pendingPaymentsCount = payments.countByStatus(PaymentStatus.PENDING);

        return new AdminStatsResponse(totalTours, activeTours, totalBookings,
                pendingBookings, confirmedBookings, totalTourists,
                revenue == null ? BigDecimal.ZERO : revenue,
                pendingPaymentsAmount == null ? BigDecimal.ZERO : pendingPaymentsAmount,
                successfulPayments, pendingPaymentsCount, recent);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> users(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<UserAccount> result = users.findAll(pageable);
        return new PageResponse<>(result.getContent().stream().map(Mappers::toAdminUser).toList(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public AdminUserResponse updateUser(Long id, AdminUserUpdateRequest request) {
        UserAccount user = users.findById(id)
                .orElseThrow(() -> ApiException.notFound("Account not found"));

        if (Boolean.FALSE.equals(request.enabled()) && user.getRole() == Role.ADMIN) {
            long admins = users.findAll().stream().filter(u -> u.getRole() == Role.ADMIN
                    && u.isEnabled() && !u.getId().equals(id)).count();
            if (admins == 0) {
                throw ApiException.conflict("At least one enabled administrator must remain");
            }
        }

        if (request.enabled() != null) {
            user.setEnabled(request.enabled());
        }
        if (request.role() != null && !request.role().isBlank()) {
            String role = request.role().trim().toUpperCase();
            if (!role.equals("TOURIST") && !role.equals("ADMIN")) {
                throw ApiException.badRequest("Unknown role " + role);
            }
            user.setRole(Role.valueOf(role));
        }
        users.save(user);
        log.info("Administrator updated account {} (enabled={}, role={})",
                user.getEmail(), user.isEnabled(), user.getRole());
        return Mappers.toAdminUser(user);
    }
}
