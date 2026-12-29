# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, TypeScript, Vite, plain CSS design tokens, Vitest, Playwright, and AWS Amplify Gen 3 (`aws amplifygen3`, PostgreSQL, built-in email/password auth, PostgREST Data API, row-level security). Not Amplify Gen 2.

## Users

- **Primary:** Product and retention heads at telecom and virtual mobile operators (MVNOs) evaluating whether a subscriber data wallet can reduce wasted daily data frustration and improve retention.
- **Secondary:** Competition judges evaluating technical originality, craft, usefulness, and clarity on AWS Amplify Gen 3.
- **Simulated end users inside the Demo:** Prepaid mobile subscribers (modeled per SIM so dual-SIM users explicitly pick which SIM is enrolled) and operator operations/support staff using the Operator Console.

## Product Purpose

DataTank is a B2B prototype platform demonstrating how telecom operators can offer a "data wallet" — banking eligible unused daily data and letting subscribers redeem it later under operator-defined plan rules. The site's primary conversion goal is **"Try the demo"**, followed by **"Request a pilot"**.

It is a **prototype with a SIMULATED operator API**. Every surface where a visitor could assume live telecom integration must clearly state this.

## Positioning

Unlike consumer usage calculators or generic rollover marketing pages, DataTank treats **operator records as the source of truth** (device tracking is only an estimate), models enrollment **per SIM**, enforces **unique idempotent transaction IDs** for every credit and debit, and handles real telecom failure modes (`pending → confirmed`, retry, automatic rollback/refund on failure, duplicate replies, missing operator link).

## Operating Context

- Evaluated on desktop (`1440px`) and mobile (`360px`) browsers via a public AWS Amplify Gen 3 preview/production URL.
- Operators inspect plan rules, wallet totals (saved, redeemed, expired GB), failed transactions, reconciliation status, and support tickets.
- Subscribers inspect their tank layers, expiry dates, transaction history, and redemption status.
- Judges verify the live demo in one click with no email verification friction and zero shared state across visitors.
- **Six core modules:** (1) Smart Data Tracker (Android `NetworkStatsManager` / iOS operator API as estimates vs. operator billing records as truth), (2) Unused Data Calculator, (3) Digital Data Wallet, (4) Data Redemption, (5) Security & Verification, (6) Analytics Dashboard.
- **Proposed congestion policy windows (configurable, not existing carrier rules):** 6 AM–10 AM Normal · 10 AM–5 PM Normal · 5 PM–10 PM Operator-defined limits · 10 PM–6 AM Optional off-peak incentives.
- **Reference production note:** This prototype runs on AWS Amplify Gen 3 (PostgreSQL + RLS + built-in auth) on the free Basic tier. Production operator deployments can map the same `OperatorAdapter` contract onto API Gateway, Lambda, DynamoDB/PostgreSQL, Amazon Cognito (OTP), KMS, MFA, and CloudWatch.

## Capabilities and Constraints

- **Whole MB accounting** (`integer` MB only; zero floating-point drift; **no rupee or currency value assigned to data**).
- **Default rules:** `10,240 MB` wallet cap, `30 days` credit validity, earliest expiry spent first (FIFO). **Unlimited plans are not eligible.**
- **Source of truth:** Operator records govern credits and redemptions; device tracking is labelled as an estimate. Missing operator link shows estimates and marks redemption unavailable.
- **Idempotency:** Every credit and debit carries a unique `tx_id` and is idempotent.
- **Redemption lifecycle:** `pending` until operator confirms → on failure, retry → if retries exhaust, return data to the wallet and log a compensating refund event. **Offline during redemption:** queue as pending and confirm with the operator before updating the wallet.
- **Per-SIM lifecycle:** Dual-SIM users choose which SIM to enrol. Plan change applies new rules going forward. Number change requires reverification. Porting transfers nothing without an operator agreement.
- **Mock operator adapter:** Isolated behind a single TypeScript/server interface so a real operator API can replace it; supports deterministic fault injection (`fail`, `timeout`, `duplicate`).
- **Auth & Roles:** Separate `subscriber` and `operator` roles enforced via PostgreSQL RLS and server-side DB functions. Email sign-in for the demo; SMS OTP (e.g., Amazon Cognito), MFA, and KMS encryption are documented as production pilot steps. Rate limiting on sign-in and forms.
- **Compliance & honesty:** Do **not** claim legal/regulatory compliance (including DPDP — evaluate with counsel in production). No invented customers, logos, testimonials, statistics, or certifications. No telecom brand names or logos anywhere. All demo numbers are labelled as sample data.
- **Proposed pilot pricing:** Open/proposed structure only (e.g., pilot setup tier or per active enrolled SIM/month — **no invented price figures**).

## Brand Commitments

- **Name:** DataTank (explicitly distinct from unrelated enterprise colocation brand "DataBank").
- **Voice:** Restrained, precise, plain-spoken B2B engineering tone. Hypotheses are framed as hypotheses (e.g., *"Unused data, turned into customer loyalty."* is explicitly presented as a hypothesis to test in a pilot, not a proven claim).
- **Visual direction (binding brief):** Near-black restrained aesthetic inspired by the restraint of `tastecode.dev` (without copying layout, text, or assets). Exact tokens will be documented in Phase 2 `DESIGN.md`.

## Evidence on Hand

- Existing Vite + React + TypeScript + Vitest + Playwright + AWS Amplify Gen 3 repository in `c:\Users\imaya\Downloads\DATABANK`.
- Existing baseline migration and unit tests (to be superseded/evolved in Phase 3 for B2B per-SIM, tx_id, pending/retry/rollback, operator role, and support tickets).
- Sample data fixtures (always explicitly labelled **Sample data** in UI).
- **Absences not to fabricate:** No real operator contracts, no live carrier APIs, no customer case studies, no retention lift percentages, no legal certifications, no production pricing numbers.

## Product Principles

1. **Honesty over hype:** Label simulations, hypotheses, estimates, and sample data visibly. Never fabricate proof.
2. **Operator truth & ledger integrity:** Every MB change is transactional, idempotent, auditable, and reversible on failure.
3. **One clear job per surface:** Separate operator operations from subscriber experience cleanly; keep copy short and scannable.
4. **Failure modes are first-class:** Missing links, timeouts, duplicates, ineligible plans, and porting boundaries are designed explicitly rather than hidden.
5. **Security by construction:** Server-side DB functions for all balance changes, strict RLS, distinct roles, zero secrets in Git.

## Accessibility & Inclusion

- High-contrast text on near-black surfaces, visible keyboard focus indicators, 44–48px touch targets on interactive controls, `prefers-reduced-motion` respected, semantic HTML and labels so colour alone never conveys warning or expiry status.
- Responsive across `360px` mobile and `1440px` desktop viewports with zero horizontal overflow.
