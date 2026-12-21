# CeylonGo

**Sri Lanka tourism booking & secure payment platform** — tour listings, reservations,
deposit/full payments through PayHere, payment links + QR codes, multi-currency display,
WhatsApp integration and a secure administrator dashboard.

| Layer | Stack |
| --- | --- |
| Frontend | React 18 · TypeScript · Vite · Tailwind CSS 3 · axios · lucide-react |
| Backend | Java 17 · Spring Boot 3.5 · Spring Security (JWT) · Flyway · PostgreSQL |
| Payments | PayHere integration layer — **runs in `SIMULATED` mode by default** |
| Tests | 48 backend tests (unit + MockMvc) · 40 frontend tests (Vitest) |

> ⚠️ **Real payments are disabled on purpose.** The platform only moves real money after
> merchant onboarding, provider approval and a security review — see [`docs/PAYMENTS.md`](docs/PAYMENTS.md).

### Show it to someone in one command

```powershell
.\demo.ps1
```

Builds the frontend, starts the API with seeded demo bookings and payments, and serves
everything on **one port** — `http://localhost:3000`. The same server is reachable on your
LAN (`http://192.168.8.148:3000`) and through a public tunnel, so a client can open it from
anywhere. Accounts, the talk track and the firewall/tunnel setup are in
[`docs/DEMO.md`](docs/DEMO.md).

---

## 1. Prerequisites (Windows)

| Tool | Version | Check |
| --- | --- | --- |
| JDK | 17 or newer (tested on 25) | `java -version` |
| Maven | 3.9+ | `mvn -version` |
| Node.js | 20 LTS or newer (24 tested) | `node -v` |
| Git | any recent | `git --version` |

PostgreSQL is **not** required for local development — the default profile uses an embedded
H2 database. Docker is not required either.

---

## 2. Run it locally (zero external services)

### Backend — API on `http://localhost:8080`

```powershell
cd C:\Z__Swarna\Website\backend
mvn spring-boot:run
```

The default `local` profile:

* uses in-memory H2 (PostgreSQL compatibility mode),
* runs the same Flyway migrations as production, including seed data (8 tours, 10 currencies),
* creates the development administrator automatically.

Sign in with:

```
email:    admin@ceylongo.lk
password: Admin123!
```

> Change or unset `ADMIN_PASSWORD` outside your machine.

### Frontend — website on `http://localhost:5173`

Open a **second** PowerShell window:

```powershell
cd C:\Z__Swarna\Website\frontend
npm install
npm run dev
```

Then open <http://localhost:5173>.

### Useful checks

```powershell
# backend test suite (48 tests)
cd backend ; mvn test

# frontend type-check + production bundle
cd frontend ; npm run build

# interactive API documentation
Start-Process http://localhost:8080/swagger-ui.html
```

---

## 3. Try the payment flow (simulated)

1. Sign in as the admin, or register a normal tourist account.
2. Open **Tours** → pick a tour → **Reserve your spot** (choose *Pay deposit*).
3. From **My bookings** press **Pay deposit** — you land on `/pay/{reference}`.
4. The checkout page shows a QR code and, because the API is in `SIMULATED` mode,
   buttons that request a **properly signed** gateway notification.
5. The booking flips to `CONFIRMED` only after the server verifies that notification.
   Pressing *simulate* again returns `409 Conflict` — a payment can never be credited twice.

---

## 4. Project structure

```
CeylonGo/
├── backend/                        Spring Boot API
│   ├── pom.xml
│   └── src/
│       ├── main/java/lk/ceylongo/
│       │   ├── config/             Security, CORS, typed app properties
│       │   ├── security/           JWT service, filter, principals
│       │   ├── domain/             JPA entities + enums
│       │   ├── repository/         Spring Data repositories
│       │   ├── dto/                Request/response records (Jakarta validation)
│       │   ├── service/            Business rules, orchestration
│       │   │   └── payhere/        Gateway abstraction + notification verifier
│       │   ├── web/                REST controllers
│       │   ├── error/              Global error handling
│       │   └── bootstrap/          Admin account + demo data bootstrap
│       ├── main/resources/
│       │   ├── application.yml             env-driven config
│       │   ├── application-local.yml       H2 dev profile
│       │   └── db/migration/               Flyway V1 schema, V2 seed data
│       └── test/java/                       48 tests
├── frontend/                       Vite + React SPA
│   ├── index.html
│   ├── public/images/tours/        tour artwork
│   └── src/
│       ├── components/             reusable UI (cards, modals, badges, nav)
│       ├── context/                Auth, Currency, Toast providers
│       ├── lib/                    api client, types, formatting, WhatsApp
│       └── pages/                  Home, Tours, Checkout, account, admin/
├── server/serve.mjs                single-origin demo/production web server
├── demo.ps1                        one-command demo launcher
└── docs/                           architecture, payments, security, demo
```

---

## 5. Configuration

All secrets come from **environment variables** — nothing sensitive is committed.
Copy [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example)
as a reference.

Key variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `local` | `local` = H2, `prod` = PostgreSQL |
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | — | PostgreSQL connection (`prod`) |
| `JWT_SECRET` | dev placeholder | **must** be set in `prod` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | — | bootstrap administrator |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | allowed browser origins |
| `WHATSAPP_NUMBER` | `+94771234567` | public WhatsApp contact |
| `PAYHERE_MODE` | `SIMULATED` | `SIMULATED` \| `SANDBOX` \| `LIVE` |
| `PAYHERE_MERCHANT_ID` / `PAYHERE_MERCHANT_SECRET` | — | PayHere credentials |
| `PAYHERE_ENABLE_LIVE_PAYMENTS` | `false` | second switch required for `LIVE` |

### Production (PostgreSQL)

```powershell
$env:SPRING_PROFILES_ACTIVE = "prod"
$env:DB_URL    = "jdbc:postgresql://localhost:5432/ceylongo"
$env:DB_USERNAME = "ceylongo"
$env:DB_PASSWORD = "<strong password>"
$env:JWT_SECRET  = "<64+ random characters>"
$env:ADMIN_EMAIL = "you@example.com"
$env:ADMIN_PASSWORD = "<strong password>"
$env:COOKIE_SECURE = "true"          # served over HTTPS
mvn spring-boot:run
```

Create the database first; Flyway owns the schema (`ddl-auto: validate`).

### Frontend

```powershell
# frontend/.env
VITE_API_BASE_URL=http://localhost:8080
```

---

## 6. Testing

```powershell
# backend — 48 tests
cd backend
mvn test

# frontend — 40 tests (Vitest + Testing Library)
cd ..\frontend
npm test            # single run
npm run test:watch  # watch mode
```

### Backend suites

| Suite | Covers |
| --- | --- |
| `PayHereHashesTest` | signature determinism and field sensitivity |
| `PaymentNotificationProcessorTest` | forged signature, amount mismatch, duplicate, no double credit |
| `BookingServiceTest` | deposit maths (rounds up), capacity, date and status rules |
| `AuthSecurityIntegrationTest` | register/login/refresh rotation, role guards, cookies |
| `PaymentFlowIntegrationTest` | book → intent → pay → `CONFIRMED`, replay protection, QR, IDOR |

### Frontend suites

| Suite | Covers |
| --- | --- |
| `format.test` | dates, durations, currency conversion, initials, class merging |
| `whatsapp.test` | deep links, number normalisation, message encoding |
| `api.test` | error extraction, field errors, 401 detection |
| `Badge.test` | booking/payment/category badge rendering |
| `ProtectedRoute.test` | anonymous, non-admin and admin routing decisions |
| `Tours.test` | list rendering, filter query params, client-side length filter, API failure |

---

## 7. Documentation

* [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — layers, data model, request flows
* [`docs/PAYMENTS.md`](docs/PAYMENTS.md) — PayHere integration, idempotency, going live
* [`docs/SECURITY.md`](docs/SECURITY.md) — authentication, authorization, secure coding notes
* [`docs/DEMO.md`](docs/DEMO.md) — running the demo, sample accounts, LAN and public access

---

## 8. Roadmap

* [x] Tour browsing, search and detail pages
* [x] Booking with deposit or full-payment plans
* [x] Simulated payment gateway + signed notification pipeline
* [x] Payment links, QR codes, status polling
* [x] Administrator dashboard (tours, bookings, payments, currencies, users)
* [x] Multi-currency display (10 currencies, LKR settlement)
* [ ] PayHere sandbox verification, then production onboarding
* [ ] Email confirmations and receipt delivery
* [x] Automated frontend tests (40 Vitest tests)

---

MIT licensed. Built for Sri Lankan tour operators and the travellers who visit them.
