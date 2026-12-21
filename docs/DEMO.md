# Running the CeylonGo demo

This guide is for showing the site to a client. It covers starting everything on
one port, and the three ways a client can open it: same machine, same Wi-Fi, and
over the internet.

> **No real money can move.** The gateway runs in `SIMULATED` mode. Real PayHere
> payments stay switched off until merchant onboarding, provider approval and
> the security checks in [`SECURITY.md`](SECURITY.md) are all complete. No card
> details are ever collected or stored by this application.

---

## 1. One command

```powershell
cd C:\Z__Swarna\Website
.\demo.ps1
```

That builds the React app, starts the Spring Boot API with the `local,demo`
profiles and starts the single-origin web server, then prints the URLs.

| Option | Effect |
| --- | --- |
| `-Port 4000` | Serve on a different port |
| `-SkipBuild` | Reuse the existing `frontend/dist` |
| `-NoDemo` | Start without the sample bookings and payments |

**Stop everything** with `Ctrl+C` in that window.

### What it starts

| Process | Port | Role |
| --- | --- | --- |
| `server/serve.mjs` | 3000 | Serves the built React app **and** proxies `/api` to Spring Boot |
| Spring Boot (`mvn spring-boot:run`) | 8080 | REST API, JWT auth, payment processing, Flyway migrations |

Everything the browser talks to is **one origin on one port**. That matters for
a demo: there is no CORS error to explain, and the HttpOnly refresh-token cookie
behaves exactly as it will in production.

### Manual start (if you prefer)

```powershell
# 1. frontend build
cd frontend ; npm run build ; cd ..

# 2. API with demo data
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=local,demo"

# 3. web server (new terminal)
node server\serve.mjs
```

---

## 2. Accounts

| Role | Email | Password | Use it to show |
| --- | --- | --- | --- |
| Administrator | `admin@ceylongo.lk` | `Admin123!` | Dashboard, tours CRUD, bookings, refunds, currency rates |
| Tourist | `sofia.rossi@outlook.com` | `Demo123!` | My bookings, checkout, payment status |
| Tourist | `amara.perera@gmail.com` | `Demo123!` | Two confirmed bookings, one with a balance due |
| Tourist | `daniel.brooks@hotmail.co.uk` | `Demo123!` | A declined card and a large group booking |
| Tourist | `kenji.tanaka@gmail.com` | `Demo123!` | A fully paid-up tour and an expired payment link |
| Tourist | `priya.nair@gmail.com` | `Demo123!` | A completed past trip and an open checkout |
| Tourist | `lucas.meyer@gmx.de` | `Demo123!` | A completed trek and a photography group |

You can also register a brand-new tourist from **Sign in → Create account** —
that is a good way to show the flow from a completely empty state.

---

## 3. The three ways to open it

### A. On this machine

Open **http://localhost:3000**

Nothing else to configure.

### B. Same Wi-Fi / LAN

The web server already binds to `0.0.0.0`, and `demo.ps1` prints a `Network`
line such as `http://192.168.8.148:3000`.

Your client opens that address from their laptop or phone **on the same
network**.

Windows will block it until you allow it through the firewall. Run this once in
an **administrator** PowerShell:

```powershell
New-NetFirewallRule -DisplayName 'CeylonGo demo' `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private
```

Remove it afterwards:

```powershell
Remove-NetFirewallRule -DisplayName 'CeylonGo demo'
```

`-Profile Private` keeps it limited to private networks, so it is not exposed
when you are on public Wi-Fi.

### C. Over the internet (shareable link)

For a remote client, put a tunnel in front of the same port. The bundled helper
uses Cloudflare Tunnel, which needs no account for a quick tunnel:

```powershell
.\tools\cloudflared.exe tunnel --url http://localhost:3000
```

It prints a `https://xxxx.trycloudflare.com` URL — give that to your client.
The link lives only while that command runs.

`ngrok` works the same way if you already have it:

```powershell
ngrok http 3000
```

> **Before sharing a link publicly:** the sample accounts and the local admin
> password are in this document. Change them, or start with `-NoDemo` and
> register only the accounts you intend to hand over. See
> [`SECURITY.md`](SECURITY.md).

---

## 4. Suggested 5-minute talk track

1. **Home** — hero, featured tours, category browsing.
2. **Tours** — filter by category, duration and price; open *Galle Fort and
   South Coast Beach Escape*.
3. **Reserve your spot** — pick dates and guests, see the deposit calculated
   live (20% rounded **up**, so the business never under-collects).
4. **My bookings** — booking is `PENDING` until the deposit settles.
5. **Pay deposit** — shows the amount, the expiry countdown and a QR code.
   Press **Simulate successful payment**.
6. Booking flips to **CONFIRMED**. Press it again → `409`, because the callback
   was already processed. This is the duplicate-payment protection.
7. **Sign out → admin@ceylongo.lk** — dashboard totals, tour CRUD, booking
   management, refunds, currency rates.

### The point worth making out loud

The browser never decides that a payment succeeded. The server verifies the
gateway notification, checks the signature and the amount, and only then changes
money state — and it does that exactly once, even if the notification arrives
twice. Details in [`PAYMENTS.md`](PAYMENTS.md).

---

## 5. Data you will see

Loaded by `DemoDataInitializer` when the `demo` profile is active:

| | |
| --- | --- |
| Tours | 8 (from `V2__seed_data.sql`) |
| Tourists | 6, all with password `Demo123!` |
| Bookings | 12 — 6 `CONFIRMED`, 3 `PENDING`, 2 `COMPLETED`, 1 `CANCELLED` |
| Payments | 15 — 8 `PAID`, 4 `PENDING`, 1 `FAILED`, 1 `EXPIRED`, 1 `REFUNDED` |
| Revenue | counted from `PAID` payments only, in LKR |

The seed is **idempotent** — it does nothing if the demo tourists already exist —
and it is gated to the `demo` profile, so the normal development database, the
test suite and production never see it.

Because the local database is in-memory H2, **every restart reseeds from
scratch**. That is convenient for demos: restarting gives you a clean slate.

---

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `502 Bad Gateway` from the web server | The API is not running. Start it (step 2 above). |
| Page loads, but nothing populates | Same cause — check `http://localhost:8080/actuator/health`. |
| `EADDRINUSE: 3000` | Another process holds the port; `demo.ps1` offers to stop it, or pass `-Port 4000`. |
| Client sees nothing over LAN | Add the firewall rule above and confirm you gave them the `http://` address, not `localhost`. |
| Admin login rejected | Use `admin@ceylongo.lk` / `Admin123!` (development bootstrap). |
| Tourist login rejected | Use one of the `Demo123!` accounts above, or register a new one. |

Health checks:

```powershell
Invoke-RestMethod http://localhost:3000/healthz   # web server + API together
Invoke-RestMethod http://localhost:8080/actuator/health
```
