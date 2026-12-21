# CeylonGo — Architecture

## 1. Overview

```
Browser (React SPA :5173)
   │  axios + Bearer access token (memory only)
   │  HttpOnly refresh cookie  ▼
   ▼
Spring Boot API (:8080, /api/**)
   ├── security/     stateless JWT filter, role rules
   ├── web/          REST controllers (thin)
   ├── service/      business rules, transactions, mapping
   │     └── payhere/  gateway abstraction + notification verifier
   ├── repository/   Spring Data JPA
   └── domain/       entities owned by Flyway migrations
   ▼
PostgreSQL (prod)  ·  H2 in-memory (local)  ·  PayHere (SANDBOX/LIVE)
```

Two hard rules shape everything:

1. **The schema is owned by Flyway**, never by Hibernate (`ddl-auto: validate`).
2. **Money state changes only inside `PaymentNotificationProcessor`**, after server-side
   signature verification. No controller, no client claim, no browser redirect can mark a
   payment `PAID`.

---

## 2. Backend layers

| Package | Responsibility | Notes |
| --- | --- | --- |
| `config` | `SecurityConfig`, CORS, typed `AppProperties` (`ceylongo.*`) | secrets only from env |
| `security` | `JwtService`, `JwtAuthenticationFilter`, `UserPrincipal`, `SecurityUtils` | stateless, no session |
| `domain` | `UserAccount`, `Booking`, `Payment`, `PaymentTransaction`, `PaymentNotification`, `TourPackage`, `CurrencyRate`, `RefreshToken` | `@Version` optimistic locking where it matters |
| `repository` | Spring Data repositories, join-fetch graph queries | avoids N+1 with `open-in-view: false` |
| `dto` | request/response records with Jakarta validation | the API contract |
| `service` | orchestration + transactions | all DTO mapping happens inside `@Transactional` |
| `service.payhere` | `PaymentGateway` → `SimulatedPaymentGateway` / `PayHereHostedGateway`, `PaymentNotificationProcessor` | see `docs/PAYMENTS.md` |
| `web` | controllers, auth rules per route | |
| `error` | `GlobalExceptionHandler`, `ApiException`, `ApiError` | no stack traces or internal messages leak |

### Request lifecycle

```
HTTP → JwtAuthenticationFilter (optional auth)
     → Controller (@Valid DTO)
     → Service (@Transactional business rules)
     → Repository → Entity
     → Mappers.toXxx() inside the transaction
     → JSON response
```

`spring.jpa.open-in-view=false` means a lazy association **must** be resolved inside the
service transaction (or via a join-fetch query). Non-transactional entry points such as the
gateway callback use `PaymentRepository.findByReferenceWithGraph`.

### Error model

```json
{
  "timestamp": "2026-12-21T10:00:00Z",
  "status": 422,
  "error": "Unprocessable Entity",
  "message": "Validation failed",
  "path": "/api/bookings",
  "fieldErrors": { "startDate": "Start date is required" }
}
```

`401` unauthenticated · `403` forbidden · `404` not found · `409` state conflict ·
`422` validation failure · `429` reserved for rate limiting.

---

## 3. Data model

```
user_account 1──* refresh_token          (rotated, reuse detection)
          │ 1
          │
          ├──* booking *──1 tour_package
          │      │
          │      └──* payment *──1 payment_transaction
          │                    └──* payment_notification (unique md5sig)
          └──* payment (owner copy)
currency_rate (standalone, display only)
```

| Table | Purpose |
| --- | --- |
| `user_account` | tourists + administrators, bcrypt hashes, `role` |
| `refresh_token` | SHA-256 hashed opaque tokens, family revocation on reuse |
| `tour_package` | packages, pricing, `deposit_percent`, pipe-separated list columns |
| `booking` | reservation, dates, guests, `payment_plan`, money totals, status |
| `payment` | one row per attempt: amount **in LKR**, status, link, expiry |
| `payment_transaction` | append-only ledger (SETTLE, REFUND, …) |
| `payment_notification` | raw gateway callbacks, `unique(md5sig)` for idempotency |
| `currency_rate` | LKR per unit, display conversion only |

**Money invariant:** every monetary column is LKR. Multi-currency display divides by
`currency_rate.rate_vs_lkr` at render time; it never changes what is charged.

### Booking state machine

```
PENDING ──(verified payment)──► CONFIRMED ──► COMPLETED
   │                                │
   └──────────(cancel)─────────────┴────────► CANCELLED
```

A `DEPOSIT` plan flips `PENDING → CONFIRMED` when the deposit settles; the balance is
collected later with a `BALANCE` payment. A `FULL` plan settles the whole amount.

---

## 4. Frontend structure

| Area | Contents |
| --- | --- |
| `lib/api.ts` | axios instance, in-memory access token, silent refresh on `401`, error extraction |
| `lib/types.ts` | types mirroring the backend DTO records |
| `context/AuthContext` | session restore from the HttpOnly cookie on boot |
| `context/CurrencyContext` | rate list, selected display currency (localStorage), `format()` |
| `context/ToastContext` | transient notifications |
| `pages/` | Home, Tours, TourDetail, Login, Register, MyBookings, MyPayments, Checkout, NotFound |
| `pages/admin/` | layout + dashboard, tours, bookings, payments, currencies |
| `components/` | Navbar, Footer, cards, modals, badges, protected routes, WhatsApp FAB |

**Tokens:** the access token lives only in memory — never in `localStorage`, so an XSS bug
cannot steal a long-lived credential. The refresh token is an `HttpOnly` cookie scoped to
`/api/auth`.

**Checkout page** (`/pay/{reference}`) renders without the public chrome and learns the
outcome **only** from `GET /api/payments/{reference}/status`, polling every 4 s while the
payment is pending.

---

## 5. Cross-cutting concerns

| Concern | Approach |
| --- | --- |
| Validation | Jakarta annotations on DTO records → `422` with `fieldErrors` |
| Concurrency | `@Version` on money rows; pessimistic lock on payment during callbacks |
| Idempotency | unique `payment_notification.md5sig`, unique `payment_transaction.gateway_reference` |
| Scheduling | `PaymentExpiryService` marks stale pending payments `EXPIRED` every 5 minutes |
| Observability | structured console logging, `/actuator/health`, no secrets in logs |
| API docs | springdoc OpenAPI at `/swagger-ui.html` |

---

## 6. Environments

| | `local` (default) | `prod` |
| --- | --- | --- |
| Database | embedded H2 (PostgreSQL mode) | PostgreSQL via `DB_*` |
| Admin | `admin@ceylongo.lk` / `Admin123!` | `ADMIN_EMAIL` + `ADMIN_PASSWORD` |
| JWT secret | dev placeholder accepted | placeholder is rejected at startup |
| Payments | `SIMULATED` | explicit `SANDBOX` / `LIVE` |
| CORS | `localhost:5173` | `CORS_ALLOWED_ORIGINS` |

Same Flyway migrations run in every environment, so local behaviour matches production.
