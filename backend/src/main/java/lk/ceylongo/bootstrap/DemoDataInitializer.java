package lk.ceylongo.bootstrap;

import lk.ceylongo.config.AppProperties;
import lk.ceylongo.domain.Booking;
import lk.ceylongo.domain.BookingStatus;
import lk.ceylongo.domain.Payment;
import lk.ceylongo.domain.PaymentMethod;
import lk.ceylongo.domain.PaymentPlan;
import lk.ceylongo.domain.PaymentStatus;
import lk.ceylongo.domain.PaymentTransaction;
import lk.ceylongo.domain.PaymentType;
import lk.ceylongo.domain.Role;
import lk.ceylongo.domain.TourPackage;
import lk.ceylongo.domain.UserAccount;
import lk.ceylongo.repository.BookingRepository;
import lk.ceylongo.repository.PaymentRepository;
import lk.ceylongo.repository.PaymentTransactionRepository;
import lk.ceylongo.repository.TourPackageRepository;
import lk.ceylongo.repository.UserAccountRepository;
import lk.ceylongo.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Loads believable sample data for demonstrations.
 *
 * <p>Active only with the {@code demo} profile ({@code SPRING_PROFILES_ACTIVE=local,demo}),
 * so the normal development database, the test suite and production never see it.
 * The seed is idempotent: it does nothing when the demo tourists already exist.</p>
 *
 * <p>Money figures follow exactly the same rules as {@code BookingService}
 * (discounted price x guests, deposit rounded <b>up</b>), and every settled
 * payment is paired with a ledger row, so the dashboard totals are internally
 * consistent rather than decorative.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
@Profile("demo")
public class DemoDataInitializer implements ApplicationRunner {

    /** Shared password for every demo tourist - documented in the README. */
    static final String DEMO_PASSWORD = "Demo123!";

    private final UserAccountRepository users;
    private final TourPackageRepository tours;
    private final BookingRepository bookings;
    private final PaymentRepository payments;
    private final PaymentTransactionRepository transactions;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    private record Tourist(String email, String fullName, String country, String phone) {
    }

    private static final List<Tourist> TOURISTS = List.of(
            new Tourist("amara.perera@gmail.com", "Amara Perera", "Sri Lanka", "+94771234001"),
            new Tourist("daniel.brooks@hotmail.co.uk", "Daniel Brooks", "United Kingdom",
                    "+447700900123"),
            new Tourist("sofia.rossi@outlook.com", "Sofia Rossi", "Italy", "+393331234567"),
            new Tourist("kenji.tanaka@gmail.com", "Kenji Tanaka", "Japan", "+819012345678"),
            new Tourist("priya.nair@gmail.com", "Priya Nair", "India", "+919876543210"),
            new Tourist("lucas.meyer@gmx.de", "Lucas Meyer", "Germany", "+4915112345678"));

    /** Payment shape a demo booking should show on the payments screen. */
    private enum Flow {
        /** Deposit collected - booking confirmed. */
        DEPOSIT_SETTLED,
        /** Deposit collected and the balance is still outstanding. */
        DEPOSIT_SETTLED_BALANCE_PENDING,
        /** Whole tour paid up front. */
        FULL_SETTLED,
        /** Tourist opened checkout but has not paid yet. */
        DEPOSIT_PENDING,
        /** Card declined - shows the FAILED state with a reason. */
        DEPOSIT_FAILED,
        /** Deposit settled plus a stale abandoned attempt that expired. */
        DEPOSIT_SETTLED_PLUS_EXPIRED,
        /** Deposit collected, booking cancelled, money returned. */
        DEPOSIT_REFUNDED
    }

    private record Scenario(String touristEmail, String slug, int startInDays, int guests,
                            PaymentPlan plan, BookingStatus status, Flow flow,
                            int ageDays, String specialRequests) {
    }

    private static final List<Scenario> SCENARIOS = List.of(
            new Scenario("amara.perera@gmail.com", "galle-south-coast-beach-escape", 21, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.CONFIRMED, Flow.DEPOSIT_SETTLED, 6,
                    "Anniversary trip - a quiet room away from the road please."),
            new Scenario("daniel.brooks@hotmail.co.uk", "yala-wildlife-safari-adventure", 14, 4,
                    PaymentPlan.DEPOSIT, BookingStatus.CONFIRMED, Flow.DEPOSIT_SETTLED_BALANCE_PENDING,
                    9, "Two children (8 and 11). Vegetarian lunches."),
            new Scenario("sofia.rossi@outlook.com", "sigiriya-cultural-triangle-escape", 7, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.PENDING, Flow.DEPOSIT_PENDING, 1,
                    "First time in Sri Lanka - we would love a history-focused guide."),
            new Scenario("kenji.tanaka@gmail.com", "ella-hill-country-railway-journey", 30, 3,
                    PaymentPlan.FULL, BookingStatus.CONFIRMED, Flow.FULL_SETTLED, 12,
                    "Connecting rooms if possible."),
            new Scenario("priya.nair@gmail.com", "bentota-water-sports-river-safari", -21, 2,
                    PaymentPlan.FULL, BookingStatus.COMPLETED, Flow.FULL_SETTLED, 34,
                    "Whale season - hoped for blue whales."),
            new Scenario("lucas.meyer@gmx.de", "adams-peak-sunrise-trek", -45, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.COMPLETED, Flow.FULL_SETTLED, 60, ""),
            new Scenario("amara.perera@gmail.com", "yala-wildlife-safari-adventure", 3, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.CONFIRMED,
                    Flow.DEPOSIT_SETTLED_BALANCE_PENDING, 2,
                    "Balance will be settled before departure."),
            new Scenario("daniel.brooks@hotmail.co.uk", "sigiriya-cultural-triangle-escape", 60, 6,
                    PaymentPlan.DEPOSIT, BookingStatus.PENDING, Flow.DEPOSIT_FAILED, 4,
                    "Group of six, one invoice for the company."),
            new Scenario("sofia.rossi@outlook.com", "galle-south-coast-beach-escape", -10, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.CANCELLED, Flow.DEPOSIT_REFUNDED, 40,
                    "Flight rescheduled - cancelled with a full deposit refund."),
            new Scenario("kenji.tanaka@gmail.com", "anuradhapura-mihintale-pilgrimage", 45, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.CONFIRMED,
                    Flow.DEPOSIT_SETTLED_PLUS_EXPIRED, 5, ""),
            new Scenario("priya.nair@gmail.com", "ella-hill-country-railway-journey", 90, 2,
                    PaymentPlan.DEPOSIT, BookingStatus.PENDING, Flow.DEPOSIT_PENDING, 0,
                    "Flexi dates - confirm availability first."),
            new Scenario("lucas.meyer@gmx.de", "yala-wildlife-safari-adventure", 18, 4,
                    PaymentPlan.DEPOSIT, BookingStatus.CONFIRMED, Flow.DEPOSIT_SETTLED, 3,
                    "Photography group - window seats in the jeep."));

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByEmailIgnoreCase(TOURISTS.get(0).email)) {
            log.info("Demo data already loaded - skipping");
            return;
        }

        Map<String, TourPackage> bySlug = new HashMap<>();
        tours.findAll().forEach(tour -> bySlug.putIfAbsent(tour.getSlug(), tour));
        if (bySlug.isEmpty()) {
            log.warn("No tour packages found - demo data was not loaded");
            return;
        }

        Map<String, UserAccount> tourists = new HashMap<>();
        for (Tourist spec : TOURISTS) {
            UserAccount user = new UserAccount();
            user.setEmail(spec.email());
            user.setFullName(spec.fullName());
            user.setCountry(spec.country());
            user.setPhone(spec.phone());
            user.setRole(Role.TOURIST);
            user.setEnabled(true);
            user.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
            // Stagger sign-ups so the admin user list does not look machine made.
            user.setCreatedAt(LocalDateTime.now()
                    .minusDays(30 + tourists.size() * 7L)
                    .minusHours(tourists.size()));
            tourists.put(spec.email(), users.save(user));
        }

        int created = 0;
        for (Scenario scenario : SCENARIOS) {
            TourPackage tour = bySlug.get(scenario.slug());
            if (tour == null) {
                log.warn("Demo tour {} not found - scenario skipped", scenario.slug());
                continue;
            }
            UserAccount tourist = tourists.get(scenario.touristEmail());
            Booking booking = createBooking(tourist, tour, scenario);
            applyFlow(booking, scenario.flow());
            created++;
        }

        log.warn("Loaded {} demo bookings for {} tourists (password: {}) - "
                        + "disable with SPRING_PROFILES_ACTIVE=local",
                created, tourists.size(), DEMO_PASSWORD);
    }

    // ------------------------------------------------------------- seeding

    private Booking createBooking(UserAccount tourist, TourPackage tour, Scenario scenario) {
        LocalDate start = LocalDate.now().plusDays(scenario.startInDays());
        BigDecimal total = totalFor(tour, scenario.guests());
        BigDecimal deposit = depositFor(tour, total, scenario.plan());

        Booking booking = new Booking();
        booking.setReference(ReferenceGenerator.bookingReference());
        booking.setUser(tourist);
        booking.setTour(tour);
        booking.setStartDate(start);
        booking.setEndDate(start.plusDays(tour.getDurationDays() - 1L));
        booking.setGuests(scenario.guests());
        booking.setContactPhone(tourist.getPhone());
        booking.setSpecialRequests(blankToNull(scenario.specialRequests()));
        booking.setStatus(scenario.status());
        booking.setPaymentPlan(scenario.plan());
        booking.setTotalAmount(total);
        booking.setCurrency("LKR");
        booking.setDepositAmount(deposit);
        booking.setAmountPaid(BigDecimal.ZERO);

        LocalDateTime created = LocalDateTime.now().minusDays(scenario.ageDays())
                .minusHours(scenario.ageDays() % 7);
        booking.setCreatedAt(created);
        if (scenario.status() == BookingStatus.CONFIRMED
                || scenario.status() == BookingStatus.COMPLETED) {
            booking.setConfirmedAt(created.plusHours(2));
        }
        if (scenario.status() == BookingStatus.CANCELLED) {
            booking.setCancelledAt(created.plusDays(2));
            booking.setCancellationReason("Guest cancelled - deposit refunded in full");
        }
        return bookings.save(booking);
    }

    private void applyFlow(Booking booking, Flow flow) {
        LocalDateTime settled = booking.getCreatedAt().plusHours(2);
        BigDecimal deposit = booking.getDepositAmount();
        BigDecimal total = booking.getTotalAmount();

        switch (flow) {
            case DEPOSIT_SETTLED -> {
                settle(booking, PaymentType.DEPOSIT, deposit, settled);
            }
            case DEPOSIT_SETTLED_BALANCE_PENDING -> {
                settle(booking, PaymentType.DEPOSIT, deposit, settled);
                attempt(booking, PaymentType.BALANCE, total.subtract(deposit),
                        PaymentStatus.PENDING, null, pendingAt(booking), null);
            }
            case FULL_SETTLED -> {
                settle(booking, PaymentType.FULL, total, settled);
            }
            case DEPOSIT_PENDING -> {
                attempt(booking, PaymentType.DEPOSIT, deposit, PaymentStatus.PENDING, null,
                        pendingAt(booking), null);
            }
            case DEPOSIT_FAILED -> {
                Payment failed = attempt(booking, PaymentType.DEPOSIT, deposit,
                        PaymentStatus.FAILED, PaymentMethod.CARD, settled,
                        "Card declined by issuer (do not honour)");
                record(failed, PaymentTransaction.Type.FAIL, -1, failed.getFailureReason(), settled);
            }
            case DEPOSIT_SETTLED_PLUS_EXPIRED -> {
                settle(booking, PaymentType.DEPOSIT, deposit, settled);
                attempt(booking, PaymentType.DEPOSIT, deposit, PaymentStatus.EXPIRED, null,
                        LocalDateTime.now().minusDays(3), "Payment link expired");
            }
            case DEPOSIT_REFUNDED -> {
                Payment paid = settle(booking, PaymentType.DEPOSIT, deposit, settled);
                paid.setStatus(PaymentStatus.REFUNDED);
                paid.setFailureReason("Refunded by administrator - trip cancelled");
                paid.setProcessedAt(paid.getProcessedAt().plusDays(2));
                payments.save(paid);
                record(paid, PaymentTransaction.Type.REFUND, null,
                        paid.getFailureReason(), paid.getProcessedAt());
            }
        }
        bookings.save(booking);
    }

    /** Creates a settled payment plus its SETTLE ledger row and credits the booking. */
    private Payment settle(Booking booking, PaymentType type, BigDecimal amount, LocalDateTime at) {
        Payment payment = attempt(booking, type, amount, PaymentStatus.PAID,
                PaymentMethod.SIMULATED, at, null);
        record(payment, PaymentTransaction.Type.SETTLE, 2, "Payment settled", at);
        booking.setAmountPaid(booking.getAmountPaid().add(amount));
        return payment;
    }

    private Payment attempt(Booking booking, PaymentType type, BigDecimal amount,
                           PaymentStatus status, PaymentMethod method, LocalDateTime createdAt,
                           String failureReason) {
        Payment payment = new Payment();
        payment.setReference(ReferenceGenerator.paymentReference());
        payment.setBooking(booking);
        payment.setUser(booking.getUser());
        payment.setType(type);
        payment.setAmount(amount);
        payment.setCurrency("LKR");
        payment.setStatus(status);
        payment.setMethod(method);
        payment.setGateway(appProperties.isSimulatedMode() ? "SIMULATED" : "PAYHERE");
        // Relative so the link works from localhost, a LAN address or a tunnel.
        payment.setPaymentLink("/pay/" + payment.getReference());
        payment.setFailureReason(failureReason);
        payment.setExpiresAt(createdAt.plusMinutes(appProperties.getBooking()
                .getPaymentLinkTtlMinutes()));
        payment.setCreatedAt(createdAt);
        if (status != PaymentStatus.PENDING) {
            payment.setProcessedAt(createdAt.plusMinutes(1));
        }
        return payments.save(payment);
    }

    private void record(Payment payment, PaymentTransaction.Type type, Integer statusCode,
                        String message, LocalDateTime at) {
        transactions.save(new PaymentTransaction(payment, type, payment.getAmount(),
                payment.getCurrency(), payment.getReference() + ":" + type.name(),
                statusCode, message, at));
    }

    // -------------------------------------------------------------- money

    /** Same rule as BookingService: discounted unit price x guests. */
    private static BigDecimal totalFor(TourPackage tour, int guests) {
        return tour.getDiscountedPriceLkr()
                .multiply(BigDecimal.valueOf(guests))
                .setScale(2, RoundingMode.HALF_UP);
    }

    /** Same rule as BookingService: percentage rounded up so we never under-collect. */
    private static BigDecimal depositFor(TourPackage tour, BigDecimal total, PaymentPlan plan) {
        if (plan == PaymentPlan.FULL) {
            return total;
        }
        BigDecimal percent = tour.getDepositPercent();
        if (percent == null || percent.signum() <= 0) {
            percent = BigDecimal.valueOf(20);
        }
        return total.multiply(percent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.CEILING)
                .min(total);
    }

    /**
     * A checkout opened recently, never before the booking itself existed and
     * never in the future (a future timestamp would break the expiry job).
     */
    private static LocalDateTime pendingAt(Booking booking) {
        LocalDateTime candidate = booking.getCreatedAt().plusMinutes(30);
        LocalDateTime latest = LocalDateTime.now().minusMinutes(10);
        return candidate.isAfter(latest) ? latest : candidate;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
