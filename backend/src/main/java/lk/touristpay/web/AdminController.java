package lk.touristpay.web;

import lk.touristpay.domain.BookingStatus;
import lk.touristpay.domain.PaymentStatus;
import lk.touristpay.dto.AdminStatsResponse;
import lk.touristpay.dto.AdminUserResponse;
import lk.touristpay.dto.AdminUserUpdateRequest;
import lk.touristpay.dto.BookingResponse;
import lk.touristpay.dto.BookingStatusUpdateRequest;
import lk.touristpay.dto.CurrencyResponse;
import lk.touristpay.dto.CurrencyUpdateRequest;
import lk.touristpay.dto.PageResponse;
import lk.touristpay.dto.PaymentResponse;
import lk.touristpay.dto.RefundRequest;
import lk.touristpay.service.AdminService;
import lk.touristpay.service.BookingService;
import lk.touristpay.service.CurrencyService;
import lk.touristpay.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import java.util.List;

/**
 * Secure administrator dashboard API. Every route is additionally guarded by
 * the {@code /api/admin/** -> hasRole(ADMIN)} rule in {@code SecurityConfig}
 * and by method security annotations.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final BookingService bookingService;
    private final PaymentService paymentService;
    private final CurrencyService currencyService;

    // ------------------------------------------------------------ overview

    @GetMapping("/stats")
    public AdminStatsResponse stats() {
        return adminService.stats();
    }

    // ----------------------------------------------------------- bookings

    @GetMapping("/bookings")
    public PageResponse<BookingResponse> bookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return bookingService.adminList(status, page, size);
    }

    @PatchMapping("/bookings/{id}/status")
    public BookingResponse updateBookingStatus(@PathVariable Long id,
                                               @Valid @RequestBody BookingStatusUpdateRequest request) {
        return bookingService.adminUpdateStatus(id, request.status(), request.reason());
    }

    // ----------------------------------------------------------- payments

    @GetMapping("/payments")
    public PageResponse<PaymentResponse> payments(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return paymentService.adminList(status, page, size);
    }

    @PostMapping("/payments/{id}/refund")
    public PaymentResponse refund(@PathVariable Long id,
                                  @RequestBody(required = false) RefundRequest request) {
        return paymentService.refund(id, request == null ? null : request.reason());
    }

    // --------------------------------------------------------------- users

    @GetMapping("/users")
    public PageResponse<AdminUserResponse> users(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.users(page, size);
    }

    @PatchMapping("/users/{id}")
    public AdminUserResponse updateUser(@PathVariable Long id,
                                        @Valid @RequestBody AdminUserUpdateRequest request) {
        return adminService.updateUser(id, request);
    }

    // ---------------------------------------------------------- currencies

    @GetMapping("/currencies")
    public List<CurrencyResponse> currencies() {
        return currencyService.listAll();
    }

    @PutMapping("/currencies/{code}")
    public CurrencyResponse updateCurrency(@PathVariable String code,
                                           @Valid @RequestBody CurrencyUpdateRequest request) {
        if (!code.equalsIgnoreCase(request.code())) {
            throw lk.touristpay.error.ApiException.badRequest(
                    "Currency code in the path does not match the request body");
        }
        return currencyService.updateRate(request);
    }
}
