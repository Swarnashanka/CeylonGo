# Payments — PayHere integration

CeylonGo never touches card data. Payments happen on PayHere's hosted page; this platform
only **creates payment attempts**, **renders links/QR codes**, and **verifies signed
server-to-server notifications** before it changes any money state.

> **Current state: `SIMULATED` mode.** Real money stays off until merchant onboarding,
> PayHere approval and a security review are complete (checklist in §7).

---

## 1. Gateway abstraction

```
PaymentGatewayRouter ──► PaymentGateway (interface)
                          ├── SimulatedPaymentGateway   links to /pay/{reference}
                          └── PayHereHostedGateway      sandbox/live checkout + checkoutHash
```

`PaymentGatewayRouter` picks the implementation from `PAYHERE_MODE` and **fails fast at
startup** if a mode is configured without its credentials.

| Mode | Behaviour |
| --- | --- |
| `SIMULATED` (default) | No external calls. Payment links point at the SPA checkout. `POST /api/payments/simulate` is available. |
| `SANDBOX` | Real PayHere sandbox checkout and real notify URL. Simulator endpoint returns `404`. |
| `LIVE` | Requires **both** `PAYHERE_MODE=LIVE` **and** `PAYHERE_ENABLE_LIVE_PAYMENTS=true` plus credentials. Two independent switches prevent an accidental live start. |

---

## 2. Payment lifecycle

```
Booking (PENDING)
   │  POST /api/payments/intent {bookingReference, type}
   ▼
Payment (PENDING, expires in PAYMENT_LINK_TTL_MINUTES)
   │  tourist opens link / scans QR
   ▼
PayHere checkout  ──┐
                    │  signed POST /api/payments/notify
Simulator (dev)  ───┘
                    ▼
        PaymentNotificationProcessor  ──►  PAID  +  booking CONFIRMED
```

Payment types:

| Type | Amount |
| --- | --- |
| `DEPOSIT` | `tour.deposit_percent` of the booking total, rounded **up** (never under-collect) |
| `BALANCE` | remaining balance after previous settlements |
| `FULL` | whole booking total |

Creating an intent is **idempotent**: if a pending attempt with the same type and amount
already exists and has not expired, the same reference is returned instead of a second row.

---

## 3. Notification verification (the critical path)

PayHere sends `merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig`.
Everything is processed inside `PaymentNotificationProcessor`:

1. **Parse & shape check** → `REJECTED_MALFORMED`.
2. **Signature** — recompute
   `MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + merchant_secret)`
   in uppercase and compare with `MessageDigest.isEqual` (constant time) → `REJECTED_SIGNATURE`.
   The merchant id in the payload must also match ours.
3. **Duplicate check** — `payment_notification.md5sig` is `UNIQUE`. A retry is stored once and
   answered `DUPLICATE`; a concurrent retry surfaces as `DataIntegrityViolationException`,
   which the caller converts to "already processed".
4. **Lock** — `SELECT … FOR UPDATE` on the payment serialises concurrent callbacks.
5. **Unknown order** → `UNKNOWN_ORDER` (logged for audit).
6. **Amount check** — notified amount must equal the stored LKR amount to the cent →
   `AMOUNT_MISMATCH`. A signed-but-wrong amount can never settle.
7. **Status mapping**

   | PayHere `status_code` | Result |
   | --- | --- |
   | `2` | `PAID` — settle payment, credit `booking.amount_paid`, `PENDING → CONFIRMED` |
   | `-1` | `FAILED` — payment marked failed, booking untouched |
   | `-4` | `EXPIRED` |
   | `0`, `-3` | `PENDING` hold — no state change |

8. **Ledger** — a `payment_transaction` row is written with the gateway reference
   (unique), so the same notification can never credit twice: `ALREADY_PAID`.

Every notification — accepted or rejected — is persisted with its signature-validity flag
for audit.

### Why the caller is non-transactional

`handleGatewayNotification` and `simulate` run with `Propagation.NOT_SUPPORTED` on purpose:
a unique-key violation from a gateway retry must be catchable **without** poisoning an
outer transaction. The processor itself opens the transaction that commits the money change.

### The client never decides

The browser learns the outcome only from `GET /api/payments/{reference}/status`, which
reads verified server state. There is no "mark as paid" endpoint for clients, and the
`/simulate` helper validates ownership, `PENDING` status and expiry before emitting a
signed notification through the **same** pipeline.

---

## 4. Links & QR codes

* `paymentLink` is built by the active gateway (SPA checkout URL in simulated mode,
  PayHere checkout URL with `checkoutHash` otherwise).
* `GET /api/payments/{reference}/qr` returns a PNG rendered with ZXing.
  The endpoint requires the owner's JWT, so the frontend fetches it as a blob — an `<img>`
  tag cannot carry an `Authorization` header.
* Links expire after `PAYMENT_LINK_TTL_MINUTES` (default 30); `PaymentExpiryService`
  marks stale attempts `EXPIRED` every 5 minutes. Expired attempts return `409` on retry,
  forcing a fresh intent.

---

## 5. Guarantees

| Guarantee | Mechanism |
| --- | --- |
| No forged success | HMAC-equivalent MD5 signature check with constant-time compare |
| No amount tampering | notified amount must match stored amount exactly |
| No double credit | unique `md5sig`, unique transaction reference, row lock, `ALREADY_PAID` guard |
| No client-side success | status endpoint reads verified server state only |
| No card data | fields never accepted, never stored, never logged |
| No replay | already-settled payments short-circuit before crediting |
| No cross-user access | owner-or-admin check on status, QR, simulate |

---

## 6. Test coverage

`PaymentFlowIntegrationTest` walks the whole journey against the embedded database:

```
register → browse → book → intent (idempotent) → simulate SUCCESS
        → booking CONFIRMED → replay ⇒ 409 and amount unchanged
        → gateway retry with the same signature ⇒ ignored
        → forged signature ⇒ rejected, status still PAID
        → QR returns image/png
        → another tourist ⇒ 403 (no IDOR)
```

`PaymentNotificationProcessorTest` unit-tests each rejection branch, and
`PayHereHashesTest` pins the signature vectors so a refactor cannot silently break
verification.

---

## 7. Going live — checklist

Real payments stay disabled until **all** of the following are done:

1. **Merchant onboarding** with PayHere: business registration, bank account, settled
   merchant credentials (`PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`).
2. **Provider approval** — complete PayHere's review of the integration and return/notify URLs.
3. **Security review**
   - [ ] `JWT_SECRET` replaced with ≥64 random characters, placeholder rejected by startup validation
   - [ ] `COOKIE_SECURE=true` and the site served over HTTPS
   - [ ] `CORS_ALLOWED_ORIGINS` limited to the production domain
   - [ ] `ADMIN_EMAIL` / `ADMIN_PASSWORD` set to strong unique values; dev account gone
   - [ ] `PAYHERE_MODE=SANDBOX` exercised end-to-end with sandbox cards
   - [ ] Notification URL reachable over HTTPS and verified with a real sandbox callback
   - [ ] Rate limiting enabled on `/api/auth/**` and `/api/payments/notify`
   - [ ] Backup/restore rehearsed against PostgreSQL
   - [ ] `mvn test` green and dependency vulnerabilities reviewed
4. **Explicit switch** — set `PAYHERE_MODE=LIVE` **and** `PAYHERE_ENABLE_LIVE_PAYMENTS=true`.

Until then the platform answers `404` for the simulator outside simulated mode and refuses
to start in `LIVE` without both switches and valid credentials.
