package lk.ceylongo.web;

import jakarta.validation.Valid;
import lk.ceylongo.dto.NotificationResponse;
import lk.ceylongo.dto.PageResponse;
import lk.ceylongo.dto.PaymentIntentRequest;
import lk.ceylongo.dto.PaymentIntentResponse;
import lk.ceylongo.dto.PaymentResponse;
import lk.ceylongo.dto.PaymentStatusResponse;
import lk.ceylongo.dto.SimulatePaymentRequest;
import lk.ceylongo.security.SecurityUtils;
import lk.ceylongo.service.PaymentService;
import lk.ceylongo.service.QrCodeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.Map;

/**
 * Payment entry points used by tourists.
 *
 * <ul>
 *   <li>{@code POST /api/payments/notify} - server-to-server callback from
 *       PayHere. Public but cryptographically verified; see
 *       {@link lk.ceylongo.service.payhere.PaymentNotificationProcessor}.</li>
 *   <li>{@code GET /api/payments/{ref}/status} - the ONLY way the frontend
 *       learns whether a payment succeeded.</li>
 *   <li>{@code POST /api/payments/simulate} - development helper that emits a
 *       signed notification through the same pipeline (simulated mode only).</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;
    private final QrCodeService qrCodeService;

    /** Creates (or reuses) a deposit / balance / full payment attempt. */
    @PostMapping("/intent")
    public PaymentIntentResponse intent(@Valid @RequestBody PaymentIntentRequest request) {
        return paymentService.createIntent(SecurityUtils.currentUserId(), request);
    }

    @GetMapping
    public PageResponse<PaymentResponse> myPayments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return paymentService.listMine(SecurityUtils.currentUserId(), page, size);
    }

    /** Polling endpoint used by the checkout result page. */
    @GetMapping("/{reference}/status")
    public PaymentStatusResponse status(@PathVariable String reference) {
        return paymentService.status(reference);
    }

    /** Full payment record for the checkout page (owner or administrator). */
    @GetMapping("/{reference}")
    public PaymentResponse detail(@PathVariable String reference) {
        return paymentService.detail(reference);
    }

    /** PNG QR code of the payment link (owner or administrator). */
    @GetMapping("/{reference}/qr")
    public ResponseEntity<byte[]> qr(@PathVariable String reference) {
        String link = paymentService.paymentLink(reference);
        // A QR payload must be absolute, so resolve the relative simulated
        // checkout link against the origin the visitor is actually using.
        if (link.startsWith("/")) {
            link = ServletUriComponentsBuilder.fromCurrentContextPath().build().toUriString() + link;
        }
        byte[] png = qrCodeService.paymentQrPng(link);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"ceylongo-" + reference + ".png\"")
                .body(png);
    }

    /**
     * PayHere notify URL. Always answers 200 so the provider stops retrying;
     * rejected notifications are logged and stored for audit.
     */
    @PostMapping("/notify")
    public ResponseEntity<NotificationResponse> notify(@RequestParam Map<String, String> params) {
        NotificationResponse result = paymentService.handleGatewayNotification(params);
        return ResponseEntity.ok(result);
    }

    /**
     * Development only: drives the simulated checkout. Disabled automatically
     * as soon as the API runs in SANDBOX or LIVE mode.
     */
    @PostMapping("/simulate")
    public NotificationResponse simulate(@Valid @RequestBody SimulatePaymentRequest request) {
        return paymentService.simulate(SecurityUtils.currentUserId(), request);
    }
}
