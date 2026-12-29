# DataTank — Phase 1 Plan (B2B Platform)

> **Skills verified & referenced:**
> - `aws-amplify`: `C:\Users\imaya\.agents\skills\aws-amplify\SKILL.md` (v3, `aws amplifygen3` CLI)
> - `impeccable`: `C:\Users\imaya\Downloads\DATABANK\.agent\skills\impeccable\SKILL.md` (`reference/init.md`, `reference/shape.md`)
> - `emilkowalski/skills`: `C:\Users\imaya\Downloads\DATABANK\.agents\skills\` (`emil-design-eng`, `pick-ui-library`, `mobile-native`, `break-ui`, `improve-animations`, `choreograph`, `fix-layout-shift`)
> - *Explicit note:* `find-animation-opportunities`, `animate`, `review-animations`, and `animation-performance` do not exist as separate folders in `emilkowalski/skills`; approved equivalents will be used instead.

---

## 1. Sitemap (6 Pages + Auth Flow)

| Route | Audience | Mode (`impeccable`) | Core Purpose & Content |
|---|---|---|---|
| **`/` — Home** | Telecom/MVNO product & retention heads; judges | Persuade | Headline *"Unused data, turned into customer loyalty."* (labelled as a **hypothesis to test**). Primary CTA **Try the demo**, secondary **Request a pilot**. Thin row of facts (whole MB, 10,240 MB cap, 30 days, FIFO, simulated API). Interactive/numbered product preview with annotated callouts. Compact workflow strip. Benefits for operator vs. subscriber. Pilot CTA. |
| **`/how-it-works` — How it works** | Technical & product leads | Read | End-to-end architecture pipeline: **Operator API → Validation → Wallet Ledger → Subscriber App**. Covers per-SIM enrolment (dual-SIM choice), plan changes, number reverification, porting boundary, missing-link estimate fallback, and idempotent pending/retry/rollback state machine. |
| **`/demo` — Demo (Subscriber App)** | Judges & evaluators | Operate | One-click isolated sample account (no email check, no shared state). SIM selector (SIM 1 enrolled / SIM 2 ineligible unlimited plan or unlinked). Layered glass/flat Data Tank (`10,240 MB` cap, amber + text label for `≤ 3d` expiry). Use data (with real mock-operator fault toggles: Normal / Fail / Timeout / Duplicate reply), Advance day, Ledger history, Expiry dates, Missing-link estimate banner. |
| **`/operator` — Operator console** | Telecom ops & retention heads | Operate | Role-gated (`operator` role — demo visitor can switch via dedicated Operator Demo session or test role denial!). Saved / redeemed / expired GB (labelled **Sample data**). Editable **Plan rules** (`cap_mb`, `validity_days`, `daily_redemption_limit_mb`, `off_peak_start`/`end`, `is_eligible`). **Failed transactions** table with **Retry** & **Return to wallet** + **Reconciliation** check. **Support tickets** queue (view/status update). |
| **`/security` — Security & privacy** | Security, legal & platform reviewers | Read | Explicit non-compliance disclaimer (prototype, does **not** claim legal compliance). Consent capture, exact data collected vs. never collected, account/data deletion flow, immutable audit trail overview, RLS + role separation diagram, rate limiting notes, SMS OTP roadmap. |
| **`/pilot` — Pilot** | Decision makers | Persuade / Operate | Pilot scope (single eligible prepaid cohort, sandbox API integration), proposed success measures (hypotheses, **no invented baseline stats**), **proposed pricing model** (open structure: setup + pilot tier or per active enrolled SIM/month — **no invented prices**), and validated **Request a pilot** form (rate-limited, stored in DB via RPC). |
| **`/auth` — Sign in / Sign up** | Subscribers & operators | Operate | Email/password auth via AWS Amplify Gen 3 (`requireEmailVerification: false` for prototype). SMS OTP explicitly listed as a later production step. Clear rate-limit messaging. |

---

## 2. Database Schema (PostgreSQL — AWS Amplify Gen 3)

All quantities are **whole integer MB**. No currency/rupee values anywhere. Every table lives in `public`, has RLS enabled, wraps `auth.uid()` as `(select auth.uid())`, and grants **read-only (`SELECT`)** access to `authenticated` (no direct browser balance writes). All mutations execute through `SECURITY DEFINER` RPCs with `set search_path = ''`, explicit role checks, `FOR UPDATE` row locks, and unique idempotency keys (`tx_id`).

### 2.1 Roles & Auth Mapping
- `public.app_users`:
  - `user_id text primary key default auth.uid() references auth."user"(id) on delete cascade`
  - `role text not null check (role in ('subscriber', 'operator'))`
  - `is_demo boolean not null default false`
  - `consent_granted boolean not null default false`
  - `consent_at timestamptz`
  - `created_at timestamptz not null default now()`
- **Role isolation:** Separate helper `private.is_operator(p_uid text)` queries `public.app_users` (never trusts a mutable client claim!). Subscribers read/act only on their own `owner_id`. Operators read aggregate console metrics, plan rules, failed transactions, reconciliation, and support tickets (still separated from raw private subscriber mutations unless via explicit operator ops RPCs).

### 2.2 Plan Rules (Operator-Managed)
- `public.plan_rules`:
  - `plan_id text primary key` (e.g., `prepaid-daily-2gb`, `prepaid-daily-1.5gb`, `prepaid-unlimited`)
  - `label text not null` (generic non-trademarked names only)
  - `is_unlimited boolean not null default false`
  - `is_eligible boolean not null default true` (`check (not (is_unlimited and is_eligible))` — unlimited plans **cannot** be eligible!)
  - `daily_quota_mb integer not null check (daily_quota_mb >= 0)`
  - `cap_mb integer not null default 10240 check (cap_mb >= 0)`
  - `validity_days integer not null default 30 check (validity_days > 0)`
  - `daily_redemption_limit_mb integer not null default 2048 check (daily_redemption_limit_mb >= 0)`
  - `off_peak_start time` (nullable)
  - `off_peak_end time` (nullable)
  - `updated_at timestamptz not null default now()`

### 2.3 Per-SIM Subscriptions (Dual-SIM Ready)
- `public.sims`:
  - `sim_id uuid primary key default gen_random_uuid()`
  - `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`
  - `slot_label text not null` (`'SIM 1'`, `'SIM 2'`)
  - `masked_msisdn text not null` (synthetic demo label, e.g., `'•••• 4102'`)
  - `plan_id text not null references public.plan_rules(plan_id)`
  - `enrolled boolean not null default false`
  - `operator_link_status text not null default 'linked' check (operator_link_status in ('linked', 'missing', 'reverify_required', 'ported_locked'))`
  - `signup_date date not null`
  - `demo_today date` (non-null **only** for demo accounts)
  - `created_at timestamptz not null default now()`
  - **Constraint:** unique active enrolled SIM number per user or explicit opt-in per SIM.
  - Lifecycle rules:
    - **Plan change:** updates `plan_id` — new rules apply going forward; ineligible unlimited plan blocks new accruals.
    - **Number change:** flips `operator_link_status = 'reverify_required'`, pauses redemption until reverified.
    - **Porting:** sets `operator_link_status = 'ported_locked'`, **transfers 0 MB** without an operator agreement.
    - **Missing operator link:** `operator_link_status = 'missing'` → UI shows device-tracking **estimates** and disables redemption.

### 2.4 Daily Usage & Credits (Operator Source of Truth)
- `public.daily_usage`:
  - `id bigint generated always as identity primary key`
  - `sim_id uuid not null references public.sims(sim_id) on delete cascade`
  - `owner_id text not null references auth."user"(id) on delete cascade`
  - `usage_date date not null`
  - `operator_used_mb integer not null default 0 check (operator_used_mb >= 0)` (source of truth)
  - `device_estimate_mb integer` (clearly labelled estimate; nullable)
  - `settled boolean not null default false`
  - `settled_at timestamptz`
  - `unique (sim_id, usage_date)`
- `public.credits`:
  - `id bigint generated always as identity primary key`
  - `sim_id uuid not null references public.sims(sim_id) on delete cascade`
  - `owner_id text not null references auth."user"(id) on delete cascade`
  - `tx_id text not null unique` (idempotency key, e.g., `'crd:<sim_id>:<YYYY-MM-DD>'`)
  - `source_date date not null`
  - `original_mb integer not null check (original_mb > 0)`
  - `remaining_mb integer not null check (remaining_mb >= 0 and remaining_mb <= original_mb)`
  - `expires_at date not null`
  - `unique (sim_id, source_date)`

### 2.5 Redemption & Immutable Wallet Ledger (Pending → Confirmed | Retry → Refund)
- `public.redemptions`:
  - `tx_id text primary key` (client/server generated unique idempotency key!)
  - `sim_id uuid not null references public.sims(sim_id) on delete cascade`
  - `owner_id text not null references auth."user"(id) on delete cascade`
  - `amount_mb integer not null check (amount_mb > 0)`
  - `status text not null check (status in ('pending', 'confirmed', 'retrying', 'failed_refunded'))`
  - `attempts integer not null default 0`
  - `max_attempts integer not null default 3`
  - `slices_json jsonb not null` (exact FIFO credit slices reserved for rollback accuracy!)
  - `last_error text`
  - `operator_ack_id text`
  - `created_at timestamptz not null default now()`
  - `updated_at timestamptz not null default now()`
- `public.ledger` (append-only, immutable):
  - `id bigint generated always as identity primary key`
  - `tx_id text not null unique`
  - `sim_id uuid not null references public.sims(sim_id) on delete cascade`
  - `owner_id text not null references auth."user"(id) on delete cascade`
  - `event_type text not null check (event_type in ('credit_saved', 'debit_pending', 'debit_confirmed', 'debit_refunded', 'credit_expired'))`
  - `event_date date not null`
  - `amount_mb integer not null check (amount_mb > 0)`
  - `source_label text not null default 'operator_record'` (`'operator_record' | 'system_rule'`)
  - `note text not null default ''`
  - `created_at timestamptz not null default now()`

### 2.6 Operator Operations: Audit, Reconciliation, Support Tickets, Pilot Leads & Rate Limits
- `public.audit_log` (immutable security & ops log: actor role, action, target `tx_id`/`sim_id`, timestamp, summary).
- `public.support_tickets`:
  - `ticket_id bigint generated always as identity primary key`
  - `sim_id uuid references public.sims(sim_id) on delete set null`
  - `owner_id text references auth."user"(id) on delete set null`
  - `subject text not null`, `status text check in ('open', 'investigating', 'resolved')`, `tx_id text`, `created_at`, `updated_at`.
- `public.pilot_requests`:
  - `id bigint generated always as identity primary key`
  - `name text not null`, `work_email text not null`, `organization text not null`, `sim_volume_band text`, `notes text`, `created_at`.
  - **Insert only via rate-limited RPC** (`anon` cannot `SELECT` leads!).
- `public.rate_limits`:
  - Tracks hashed key + window bucket (`signin`, `pilot_form`, `redemption`) to enforce simple server-side throttling without external paid Redis.

---

## 3. Mock Operator API Contract (Replaceable Single Interface)

```ts
export type FaultMode = 'ok' | 'fail' | 'timeout' | 'duplicate' | 'missing_link';

export interface OperatorAdapter {
  fetchDailyUsage(simId: string, date: string): Promise<{
    usedMb: number;
    source: 'operator_record' | 'missing_link';
  }>;
  confirmRedemption(input: {
    txId: string;
    simId: string;
    amountMb: number;
  }): Promise<{
    status: 'confirmed' | 'failed' | 'timeout' | 'duplicate_ack';
    operatorAckId?: string;
    errorMessage?: string;
  }>;
  checkReconciliation(date: string): Promise<{
    operatorTotalRedeemedMb: number;
  }>;
}
```

- Single replaceable interface (`src/lib/operatorAdapter.ts` + server-side mirror when live).
- Fault injection lets judges and tests deterministically trigger **`fail`**, **`timeout`**, **`duplicate`** (returns duplicate ack without double-debiting!), and **`missing_link`** (shows device estimates & disables redemption).

---

## 4. Security & Honesty Notes
- **Role separation:** `subscriber` cannot read/call operator RPCs (`plan_rules` updates, retry/refund ops, all-ticket queue, pilot leads). `operator` cannot impersonate a subscriber's personal wallet consent or write raw ledger rows outside RPCs.
- **No legal compliance claims:** Security page states explicitly that DataTank is a prototype simulator — not legally audited or certified for telecom regulation.
- **Rate limiting:** Enforced on sign-in, demo creation, pilot form submission, and redemption retries (DB-backed bucket + client backoff).
- **SMS OTP:** Explicitly listed as a future production step; demo uses email/password auth (Amplify Gen 3 built-in auth, `requireEmailVerification: false`).
- **No secrets in Git:** `.secrets/` and `amplify.local.json` stay gitignored; publishable key only in browser bundle.
- **Free-tier cost guardrails:** AWS Amplify Gen 3 Basic plan (`$0/mo` within free limits; 7-day idle pause, monthly BCU-hours & storage limits, 100 auth emails/day shared sender). I will ask before adding anything billable.

---

## 5. Phased Execution Roadmap (Stop After Each Phase for Your OK)

| Phase | Scope | Gate / Verification |
|---|---|---|
| **1 (Now)** | `PRODUCT.md`, sitemap, B2B per-SIM schema, mock operator interface, plan | **Waiting for your OK** |
| **2** | `DESIGN.md` (exact `#07090A` / `#101415` / `#1F2728` / `#F2F5F4` / `#9AA6A4` / `#19C3B1` / `#F2A33A` tokens + sans/mono fonts) + **Home page only** | Visual + build approval before coding other pages |
| **3** | PostgreSQL migration (`migrations/`), rules engine, mock operator adapter, comprehensive tests (double credit, expiry, cap, failed + retried + refunded redemption, duplicate reply, unlimited plan ineligible, role access A vs B + subscriber vs operator) | Vitest + DB checks (if Docker/cloud preview active) |
| **4** | **Demo** (per-SIM selector, tank, fault toggles, pending/retry/refund flow, missing link) & **Operator console** (GB totals, plan rules editor, failed tx retry/refund, reconciliation, support tickets) | Typecheck + build + interactive checks |
| **5** | Remaining pages: **How it works**, **Security & privacy**, **Pilot** (with rate-limited form), **Auth** | Typecheck + build |
| **6** | `impeccable` critique & audit + `improve-animations` / `fix-layout-shift` motion review + `mobile-native` + `break-ui` worst-case toggle + `360px` & `1440px` checks. Fix **P0 & P1** findings. | Test report + screenshots |
| **7** | Deploy to Amplify Gen 3 **preview**; **production only after explicit yes**. Verify public URL opens in private window. Finalize `README.md` (MIT licence + running cost). | Live ship-gate check |
