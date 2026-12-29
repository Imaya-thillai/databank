<div align="center">

# DataTank

**Save unused daily mobile data instead of losing it every midnight.**  
A working B2B product prototype with a **simulated operator API** — built with React, TypeScript, Vite, PostgreSQL RLS, and AWS Amplify Gen 3.

[![Simulated API](https://img.shields.io/badge/API-Simulated%20Operator-F2A33A?style=for-the-badge)](./src/lib/operatorAdapter.ts)
[![Tests](https://img.shields.io/badge/Vitest-17%2F17%20Passing-19C3B1?style=for-the-badge)](./tests/unit)
[![License: MIT](https://img.shields.io/badge/License-MIT-0B4F55?style=for-the-badge)](./LICENSE)
[![AWS Amplify Gen 3](https://img.shields.io/badge/Deploy-AWS%20Amplify%20Gen%203-101415?style=for-the-badge&logo=amazonaws)](https://docs.amplify.aws/)
[![Source Code](https://img.shields.io/badge/GitHub-Source%20Code-1F2728?style=for-the-badge&logo=github)](https://github.com/Imaya-thillai/databank)

> **Honest Prototype Notice:** DataTank uses a **simulated operator API**. It has **no real telecom connection**, uses **no telecom brand names or logos**, assigns **no rupee value** to mobile data, and makes **no legal compliance claims**. All sample figures shown in the demo are **sample data**.

</div>

---

## Product Collage & Live Tour

<p align="center">
  <img src="./docs/media/datatank-collage.png" alt="DataTank B2B product collage showing Home, Subscriber Demo, Operator Console, and How It Works" width="100%" />
</p>

<p align="center">
  <img src="./docs/media/datatank-tour.gif" alt="Animated walkthrough of DataTank — switching SIMs, redeeming 500 MB, testing operator failures, and checking the Operator Console" width="90%" />
</p>

| Subscriber Demo (`1440px`) | Operator Console (`1440px`) | Mobile (`390px`) |
| :---: | :---: | :---: |
| <img src="./docs/media/demo.png" alt="Subscriber Demo page" width="100%" /> | <img src="./docs/media/operator.png" alt="Operator Console page" width="100%" /> | <img src="./docs/media/mobile-home.png" alt="Mobile Home view" width="160" /> |

| Security & Privacy | Pilot Request |
| :---: | :---: |
| <img src="./docs/media/security.png" alt="Security and privacy page" width="100%" /> | <img src="./docs/media/pilot.png" alt="Pilot inquiry page" width="100%" /> |

---

## The Problem (In Simple Words)

Millions of mobile users buy daily data plans such as **1.5 GB/day**, **2.0 GB/day**, or **3.0 GB/day**.

- Most people do **not** use every MB every single day.
- For example, on a **1.5 GB/day** plan, if you only use **1.00 GB**, the leftover **0.50 GB** expires at midnight and is lost.
- There is no simple, flexible wallet across plans to track, save, and reuse that leftover data later.

---

## The Idea: DataTank

**DataTank** is a B2B platform idea that lets telecom and virtual mobile operators (MVNOs) offer a **"data wallet"** to eligible fixed-quota prepaid users.

> **Hypothesis to test:** *"Unused data, turned into customer loyalty."*  
> This is framed as a hypothesis to test in one operator pilot — **not** a proven retention claim.

*(Why **DataTank** instead of Data Bank? An existing enterprise data-center company already uses the name DataBank, so DataTank keeps the project distinct and clear.)*

### Simple Rules (Whole MB)
- **Supported plans:** `1.5 GB/day` (`1,536 MB`), `2.0 GB/day` (`2,048 MB`), `3.0 GB/day` (`3,072 MB`).
- **Unlimited plans:** **Not eligible** (blocked in the UI, rules engine, Operator Console, and PostgreSQL constraint).
- **Default wallet cap:** **`10,240 MB`** (`10 GB`).
- **Default validity:** **`30 days`**. Credits expiring in **3 days or less** turn **amber** with a clear text warning.
- **Spend order (FIFO):** Today's daily quota is spent first, then saved credits — **earliest expiry first**.
- **Formula:**
  ```text
  credit = max(0, min(daily_quota - used_today, wallet_cap - live_balance))
  ```
- **No rupee conversion:** Data stays strictly in **MB / GB** units.
- **Unique transaction ID:** Every credit and debit has a unique `tx_id`, so a day or request can never be processed twice.

---

## How It Works

```mermaid
flowchart LR
  A["1. Operator API\n(Verified quota & usage)"] --> B["2. Validation\n(Eligibility, cap, limit, tx_id)"]
  B --> C["3. Wallet Ledger\n(Credits, pending, retry, refund)"]
  C --> D["4. Subscriber App\n(Saved MB, expiry, history)"]
```

- **Prototype stack:** AWS Amplify Gen 3 (`aws amplifygen3`, PostgreSQL, built-in email/password auth, Data API, row-level security).
- **Production reference stack:** Operators can swap the single replaceable `OperatorAdapter` onto **API Gateway + Lambda + DynamoDB or PostgreSQL + Amazon Cognito (SMS OTP) + KMS + MFA + CloudWatch**.
- **Important note:** Recording a balance in a database does **not** move mobile data by itself. Real redemption must be confirmed by the telecom operator's network system.

---

## Six Core Modules

| Module | What It Does |
| :--- | :--- |
| **1. Smart Data Tracker** | Tracks daily usage per SIM. Device tracking (Android `NetworkStatsManager` / iOS operator API) is an **estimate only**; operator billing records are the source of truth. |
| **2. Unused Data Calculator** | Calculates eligible whole-MB surplus from verified operator rules. Unlimited plans are excluded. |
| **3. Digital Data Wallet** | Stores saved credits as FIFO layers with a `10,240 MB` cap and `30-day` expiry. |
| **4. Data Redemption** | Starts as `pending` until the operator confirms. On failure or timeout, it retries; if retries run out, data returns to the wallet automatically. Also supports single-use **data vouchers** (or non-cash **perk tickets** when no operator link exists). |
| **5. Security & Verification** | Separate `subscriber` and `operator` roles, server-side DB functions, row-level security (RLS), informed consent, audit trail, rate limiting, and account deletion. |
| **6. Analytics Dashboard** | Operator Console showing saved, redeemed, and expired GB (`sample data`), editable plan rules, failed transactions with Retry/Refund, reconciliation checks, and support tickets. |

---

## Real-World Challenges & Solutions

### 1. Technical Challenges
| Problem | Simple Solution |
| :--- | :--- |
| **Telecom API dependency** | Build a working prototype behind one replaceable `OperatorAdapter`, then partner with one operator for sandbox API access. |
| **Network usage mismatch** | Phone tracking is only an estimate. Final credits use the operator's verified billing records. |
| **Android restrictions** | Use `NetworkStatsManager` with user permission for estimates; verify with operator records. |
| **iOS restrictions** | Use operator usage APIs where available, or offer manual balance entry / estimate fallback. |
| **Dual-SIM confusion** | Model wallets **per SIM** (`SIM 1`, `SIM 2`) so users explicitly choose which SIM to enrol. |
| **Sync & failed requests** | Retry failed or timed-out transactions, log every status, and run reconciliation checks against operator totals. |

### 2. Business Challenges
| Problem | Simple Solution |
| :--- | :--- |
| **Operators may reject rollover** | Start with **one operator pilot**, propose clear caps (`10 GB`) and expiry (`30 days`), and highlight potential retention benefits (as a hypothesis to measure). |
| **Network congestion** | Add daily redemption limits and optional off-peak policy windows (see table below). |
| **Pricing & data value** | Do **not** assign a fixed rupee value to data. Keep balances strictly in MB/GB per plan rule. |
| **Partnership cost** | Use a simulated API for the demo, request sandbox access for one pilot first, and expand only after results. |
| **Customer support disputes** | Give every credit/debit a unique `tx_id`, keep full history, auto-retry failures, reconcile balances, and track complaints with support tickets. |

### Proposed Off-Peak Policy Windows *(Examples Only — Not Existing Carrier Rules)*
| Time Window | Proposed Policy |
| :--- | :--- |
| `06:00 – 10:00` | Normal (standard daily limit) |
| `10:00 – 17:00` | Normal (standard daily limit) |
| `17:00 – 22:00` | Operator-defined limits / optional throttling |
| `22:00 – 06:00` | Optional off-peak incentives |

### 3. Carrier Revenue & Alternative Monetization
- **Carrier pilot models (open, no invented prices):** scoped sandbox setup fee, per-active-enrolled-SIM monthly SaaS, or optional commission / revenue share on operator-approved plan upgrades.
- **Phase-0 fallback (no operator API yet):** track estimated unused usage and issue **non-cash partner perk tickets / coupons** instead of touching carrier billing or moving raw megabytes.

### 4. Security & Privacy
- **Auth & sessions:** Email/password auth for the demo; SMS OTP (e.g., Amazon Cognito) and MFA are planned for live operator pilots.
- **No wallet tampering:** Browser has `SELECT`-only table access. All balance changes run through server-side transactional database functions with row locks and RLS.
- **Privacy & deletion:** Informed consent before enrolment, minimal data collection, deletion options, rate limits on forms/sign-in, and no secrets in Git. *(Prototype does **not** claim legal or regulatory compliance — applicable laws such as DPDP must be reviewed with legal counsel before a production pilot.)*

### 5. Five Extra Edge Cases Handled
| Edge Case | How DataTank Handles It |
| :--- | :--- |
| **User changes mobile number** | Sets `reverify_required` and pauses redemption until reverified. |
| **User recharges a different plan** | Rechecks eligibility and applies the new plan's rules going forward. |
| **User ports to another operator** | Locks wallet (`ported_locked`) and transfers **0 MB** without an operator agreement. |
| **Internet drops during redemption** | Queues request offline as `pending` and confirms with the operator before finalizing. |
| **Duplicate credit / reply** | Blocked automatically by unique `tx_id` idempotency. |

---

## Run Locally & Test

```bash
npm install
npm run dev          # Start local website at http://localhost:5173
npm test             # Run all 17 Vitest unit tests
npm run typecheck    # TypeScript strict check
npm run build        # Build production bundle into dist/
```

---

## Deploy on AWS Amplify Gen 3 (Free Basic Plan)

This repo is pre-configured with [`amplify.jsonc`](./amplify.jsonc) and the PostgreSQL RLS migration [`migrations/20261229140000_b2b_datatank.sql`](./migrations/20261229140000_b2b_datatank.sql).

```bash
# 1. Sign in to an AWS account that permits Amplify Gen 3
aws login
aws amplifygen3 app list

# 2. Create the Amplify Gen 3 app and deploy preview (free Basic tier)
aws amplifygen3 create --name datatank
aws amplifygen3 deploy

# 3. Promote to production once verified
aws amplifygen3 deploy -e production
```

> **Current deploy status:** Deploying from this workspace's current IAM identity (`arn:aws:iam::287629436935:user/herpath-cli-user`) is blocked by an AWS Organizations Service Control Policy (`p-1olxac40`) that explicitly denies `amplifygen3:ListApps`. Sign in with an unrestricted personal AWS Free Tier account (or ask your org admin to allow Amplify Gen 3), run the 3 commands above, and add the printed Amplify URL to the **Live Demo** button here.

### Running Cost (Free Tier)
- **`$0/month`** on AWS Amplify Gen 3's free Basic plan (within monthly free usage limits).
- Unused free-tier backends pause automatically after 7 days idle (`aws amplifygen3 backend resume` wakes them).

---

## License

Released under the [MIT License](./LICENSE).
