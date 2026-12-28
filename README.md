# DataTank — Smart Data Wallet Simulator

> **SIMULATOR ONLY:** DataTank has **no real telecom connection**, uses **no telecom brand names or logos**, and models mobile data banking purely for educational and competition demonstration.

DataTank is a responsive, full-width web application built with **React, TypeScript, Vite, plain CSS design tokens, Vitest, Playwright**, and **AWS Amplify Gen 3** (`aws amplifygen3`, PostgreSQL, built-in auth, Data API, and row-level security).

---

## Core Rules (Whole MB, `Asia/Kolkata`)

- **Daily quota:** `2,048 MB`
- **Wallet cap:** `10,240 MB` (10 GB)
- **Credit validity:** `30 days` (amber warning + text label when expiring within `3 days`)
- **Spend order:** Today's remaining quota first, then saved credits **earliest expiry first** (FIFO)
- **Daily settlement:**
  ```text
  credit = max(0, min(2048 - used, 10240 - live_balance))
  ```
- **Idempotency & lazy settlement:** No scheduler required. Whenever a user opens the app or spends data, all past unsettled days since `signup_date` settle oldest first using the live balance on each day. Missed days count as `0` used. Each day can be settled only once. Balances never go negative.

---

## Architecture

```mermaid
flowchart LR
  UI["React + TS + Vite Web App\n(Full-width responsive UI)"] --> SDK["@aws-amplifygen3/backend-client-js\n(Publishable Key + User JWT)"]
  SDK --> AUTH["Amplify Gen 3 /auth\nEmail + Password"]
  SDK --> REST["Amplify Gen 3 /rest\nSELECT only + RPC writes"]
  REST --> PG[("PostgreSQL\nRLS + Row Locks + Migrations")]
```

- **Read-only browser table grants:** `authenticated` has `SELECT` only on `profiles`, `settings`, `daily_usage`, `credits`, and `ledger`. The browser can **never** edit balances directly.
- **Transactional RPCs (`migrations/20261228160000_init_datatank.sql`):** All writes run inside `SECURITY DEFINER` PostgreSQL functions with `set search_path = ''`, explicit `auth.uid()` checks, and `FOR UPDATE` row locks (`init_wallet`, `init_demo_wallet`, `set_consent`, `update_settings`, `settle_and_snapshot`, `spend_data`, `advance_demo_day`, `reset_demo_wallet`).
- **One-click isolated Demo Access:** Uses Amplify Gen 3 email/password auth (email verification off by default) to create a unique throwaway account (`demo-<uuid>@demo.datatank.local`) per click so judges reach a populated wallet immediately without sharing state across visitors.
- **Dual mode:** When `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are injected by Amplify Gen 3, the app runs against live PostgreSQL + Auth. Without them, it runs transparently in isolated Local Simulator mode (`localStorage`), clearly indicated in the top bar.

---

## Run Locally & Test

```bash
npm install
npm run dev          # Frontend dev server (Local Simulator mode)
npm test             # Vitest unit tests for rules, cap, expiry, FIFO, CSV, IST
npm run typecheck    # TypeScript strict check
npm run build        # Production build to dist/
```

With **Docker Desktop running**, boot the full local Amplify Gen 3 stack (PostgreSQL + Auth + Data API):

```bash
aws amplifygen3 local run
aws amplifygen3 local db lint --level error
```

Run the Playwright E2E demo journey:

```bash
npx playwright install chromium
npm run test:e2e
```

---

## Deploy on AWS Amplify Gen 3 (Free Basic Plan)

```bash
aws login
aws amplifygen3 create --name datatank
aws amplifygen3 deploy                 # Preview environment
aws amplifygen3 deploy -e production   # Production (only when ready)
```

### Limits & Running Cost
- **Estimated running cost:** **`$0/month`** within AWS Amplify Gen 3's Free Basic plan limits.
- **Free-tier caveats:** Unused backends pause automatically after **7 days idle** (`aws amplifygen3 backend resume` wakes them); monthly BCU-hours and storage caps apply; the shared auth email sender caps at 100 emails/day (not consumed when email verification is off).
- **Known limits:** True `auth."user"` deletion from the browser requires a small server route (`@aws-amplifygen3/adapter-nodejs` calling `createServerAdmin().deleteUser`). No real telecom API integration exists.

## License

MIT — see [LICENSE](LICENSE).
