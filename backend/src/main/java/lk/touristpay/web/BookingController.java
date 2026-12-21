package lk.touristpay.web;

import jakarta.validation.Valid;
import lk.touristpay.dto.BookingRequest;
import lk.touristpay.dto.BookingResponse;
import lk.touristpay.dto.PageResponse;
import lk.touristpay.security.SecurityUtils;
import lk.touristpay.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Tourist reservation endpoints. Administrator operations live under
 * {@code /api/admin/bookings} in {@link AdminController}.
 */
@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request) {
        BookingResponse created = bookingService.create(SecurityUtils.currentUserId(), request);
        return ResponseEntity.status(201).body(created);
    }

    @GetMapping
    public PageResponse<BookingResponse> myBookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return bookingService.listMine(SecurityUtils.currentUserId(), page, size);
    }

    @GetMapping("/{reference}")
    public BookingResponse get(@PathVariable String reference) {
        return bookingService.get(reference);
    }

    @PostMapping("/{reference}/cancel")
    public BookingResponse cancel(@PathVariable String reference,
                                  @RequestBody(required = false) java.util.Map<String, String> body) {
        String reason = body == null ? null : body.get("reason");
        return bookingService.cancel(reference, reason);
    }
}
