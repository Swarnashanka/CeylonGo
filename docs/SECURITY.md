# Security

CeylonGo handles tourist identities and money, so security is treated as architecture
rather than a checklist bolted on at the end.

---

## 1. Authentication

### Access tokens (JWT)

* Signed JWT, **30 minute** lifetime (`JWT_ACCESS_TTL_MINUTES`), sent as
  `Authorization: Bearer …`.
* **Stateless** — no server session, so the API scales horizontally.
* Secret comes only from `JWT_SECRET`. Outside `local`/`test` profiles the dev placeholder
  is rejected at startup, so a misconfigured production cannot boot.
* Invalid/expired/malformed tokens are answered `401` by `RestSecurityHandlers` — never a
  500, never a stack trace.

### Refresh tokens (opaque, rotating)

* 256-bit random value delivered in a cookie:
  `HttpOnly` · `SameSite=Strict` · `Path=/api/auth` · `Secure` when `COOKIE_SECURE=true`.
* Only the **SHA-256 hash** is stored — a database leak does not yield usable tokens.
* **Rotation**: every refresh issues a new token and revokes the old one.
* **Reuse detection**: presenting an already-rotated token revokes the entire family for
  that user and logs a warning — a stolen token becomes useless the moment the real user
  refreshes.
* Logout revokes the token and clears the cookie.

### The browser holds almost nothing

The access token lives **in memory only** — never `localStorage`/`sessionStorage`, so an
XSS bug cannot exfiltrate a long-lived credential. On page load the SPA silently exchanges
the HttpOnly cookie for a fresh access token.

### Passwords

* `BCryptPasswordEncoder` with **cost 12** (~250 ms per hash).
* Policy enforced by validation: 8–72 characters (bcrypt truncation respected).
* Login failures return a generic `401` — no user enumeration via login.

---

## 2. Authorization

Route rules (`SecurityConfig`) are deny-by-default:

| Rule | Access |
| --- | --- |
| `GET /api/tours/**`, `/api/currencies`, `/api/site/config` | public |
| `POST /api/auth/register`, `/api/auth/login` | public |
| `POST /api/payments/notify` | public (cryptographically verified — see below) |
| `GET /actuator/health`, `/info` | public |
| **`/api/admin/**`** | **`ROLE_ADMIN` only** |
| everything else | authenticated |

Defence in depth:

* `@PreAuthorize("hasRole('ADMIN')")` on every administrator controller method, so a
  future mis-mapped route is still protected.
* **Object-level checks** in the service layer: `assertOwnerOrAdmin(...)` on booking,
  payment status, QR and simulate calls. Another tourist reading your reference gets
  `403`, not `404`-with-data — verified by `PaymentFlowIntegrationTest`.
* Administrators bootstrap only from `ADMIN_EMAIL` + `ADMIN_PASSWORD`; with both blank in
  production no account is created and a warning is logged.

---

## 3. CSRF

CSRF protection is **disabled**, deliberately:

* The API is fully stateless — no cookies are used for authentication. Authorisation comes
  from the `Authorization` header, which a cross-site form post cannot set.
* The only cookie (`cg_refresh`) is scoped to `Path=/api/auth`, `SameSite=Strict`, and the
  endpoints it protects answer `401` without a valid *body* — there is nothing a forged
  request can achieve.
* `SameSite=Strict` additionally blocks the cookie on cross-site navigations.

This is documented in `SecurityConfig` next to the `csrf.disable()` call so the decision is
never mistaken for an oversight.

---

## 4. Input validation & data handling

* **DTO-first validation** — every request body is a typed record with Jakarta constraints;
  failures return `422` with a `fieldErrors` map. Nothing reaches a service unvalidated.
* **Parameterised JPA/JPQL** throughout; no string-concatenated SQL.
* **Length limits** on every free-text column (`@Size`), including `specialRequests`,
  cancellation reasons and refund reasons.
* **Enums for state** — booking/payment status changes go through typed transitions, not
  free-form strings; illegal transitions return `409`.
* **Money** is `BigDecimal` with scale 2, never floating point. Deposits round with
  `CEILING` so the platform can never under-collect.
* **Optimistic locking** (`@Version`) on booking/payment rows plus a pessimistic lock
  during gateway callbacks prevents lost updates under concurrency.

---

## 5. Payment-specific controls

See [`docs/PAYMENTS.md`](PAYMENTS.md) for the full pipeline. In short:

* Card data is **never accepted, transmitted to, or stored by** this platform.
* Notifications are verified by recomputing the PayHere signature with a constant-time
  comparison; a forged or tampered payload changes the signature and is rejected.
* Amount, currency and merchant id are all re-checked server-side.
* Unique constraints on `md5sig` and the transaction reference make replay/duplicate
  processing impossible.
* The browser can only *ask for status* — it can never assert success.

---

## 6. Transport & browser hardening

| Control | Value |
| --- | --- |
| CORS | explicit allow-list from `CORS_ALLOWED_ORIGINS` (credentials enabled, methods/headers restricted) |
| Cookies | `HttpOnly`, `SameSite=Strict`, `Secure` under HTTPS |
| Frames | `X-Frame-Options: SAMEORIGIN` (H2 console is same-origin only) |
| Error responses | `include-message: never`, `include-stacktrace: never` — no internals leak |
| H2 console | local profile only, behind authentication |
| API docs | available for development; restrict at the reverse proxy in production |

Recommended at the reverse proxy (not yet in code): `Strict-Transport-Security`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy`, a CSP, and rate limiting on
`/api/auth/**` and `/api/payments/notify`.

---

## 7. Secrets & configuration

* No secret is committed. `.env` files are git-ignored; `.env.example` holds placeholders
  only.
* All credentials are read from environment variables (`JWT_SECRET`, `DB_PASSWORD`,
  `PAYHERE_MERCHANT_SECRET`, `ADMIN_PASSWORD`).
* Logs never print passwords, tokens, full email bodies or merchant secrets — references
  and user ids are logged instead.
* `PAYHERE_MODE=LIVE` requires a **second** explicit switch, so one stray variable cannot
  enable real money.

---

## 8. Dependency & supply-chain hygiene

* Spring Boot BOM pins all Spring versions; third-party versions are explicit in `pom.xml`.
* `package-lock.json` is committed for reproducible frontend installs.
* Build-time tooling only in `devDependencies`; nothing runs in the browser that is not
  bundled by Vite.
* Suggested cadence: `mvn org.owasp:dependency-check-maven:check` and `npm audit` before
  each release.

---

## 9. Verified by tests

| Test | Security property |
| --- | --- |
| `AuthSecurityIntegrationTest` | weak password rejected, wrong password `401`, refresh rotation + reuse revocation, `HttpOnly`/`SameSite=Strict` cookies, admin routes `403` for tourists, malformed JWT handled |
| `PaymentFlowIntegrationTest` | forged notification rejected, amount mismatch rejected, duplicate/replay never credits twice, cross-user access `403`, QR requires the owner |
| `PaymentNotificationProcessorTest` | every rejection branch, no double credit, pending holds leave state untouched |
| `BookingServiceTest` | deposit maths cannot under-charge, capacity and date rules enforced |

Run them with `cd backend ; mvn test`.
