# AWS Amplify your Ideas Competition — Submission Guide

Use this checklist to deploy **Data Bank** live on AWS Amplify Gen 3 (free Basic tier) and complete every required submission artifact before **January 15, 2027 (11:59 p.m. PT)**.

---

## 1. Deploy Live on AWS Amplify Gen 3 (Free Tier)

```powershell
# 1. Verify AWS credentials (sign in via browser if prompted)
aws amplifygen3 app list
aws login

# 2. Verify production build locally
npm run build

# 3. Create the Amplify Gen 3 app (writes/verifies amplify.jsonc)
aws amplifygen3 create --name databank

# 4. Deploy to preview URL (safe default)
aws amplifygen3 deploy

# 5. Once verified, deploy to production URL (confirm when ready)
aws amplifygen3 deploy -e production
```

> **Optional GitHub Auto-Deploy:**
> ```powershell
> aws amplifygen3 app edit --git . --git-branch main
> ```

---

## 2. Optional: Add the Live PostgreSQL Backend (`migrations/`)

Data Bank works immediately in persistent Demo Mode on the free static tier (`dist/`). To also wire up the managed Amplify Gen 3 PostgreSQL database & Auth:

```powershell
# Preview and apply the included migration (requires Docker locally)
aws amplifygen3 local run
```

Or connect your deployed environment's `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` via `VITE_AMPLIFY_BACKEND_URL` and `VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY` environment variables (`aws amplifygen3 var set`).

The schema in `migrations/20261228150000_init_databank.sql` includes:
- Row Level Security (`(select auth.uid()) = owner_id`) on every table
- Explicit Data API grants to `authenticated`
- `UNIQUE (owner_id, credit_date)` idempotency constraint preventing double credits

---

## 3. Competition Ship Gate Checklist

- [ ] **AWS Agent Toolkit proof:** Screenshot showing the `aws-amplify` skill installed and used
- [ ] **Live public URL:** Deployed on AWS Amplify Gen 3 free Basic plan, reachable in incognito & mobile
- [ ] **Public GitHub repo:** `https://github.com/Imaya-thillai/databank` with `LICENSE` (MIT) and `README.md`
- [ ] **Category tag:** `#daily-life-enhancement`
- [ ] **Demo video (< 3 min):** Public on YouTube / Vimeo / Facebook Video / Youku
  - Must **verbally mention** *"AWS Amplify your Ideas Competition"*
  - Must start the description with `#AWSAmplifyCompetition`
  - **No** Jio/Airtel/Vi logos or copyrighted music (we used generic `Demo Telecom A/B/C` labels!)
- [ ] **Builder Center article (500+ words):**
  - Overview & problem (daily unused prepaid data expiring nightly)
  - "Aha" moment (reframing rollover as a **FIFO layered glass tank** + idempotent midnight simulation so judges can test rollover live!)
  - Tip / community resource (e.g., AWS Amplify Gen 3 skill rules for RLS + `UNIQUE(owner_id, credit_date)`)
  - What you learned & would do differently (EventBridge Scheduler for real nightly cron, real carrier APIs)
  - **Cost of running:** `$0/month` on AWS Amplify Gen 3 free Basic tier
  - Category tag (`#daily-life-enhancement`) + links to live URL, GitHub repo, and demo video

---

## 4. Suggested 2:30 Demo Video Script

| Time | What to Show | Key Line |
|---|---|---|
| **0:00–0:25** | Welcome screen + problem statement | *"Hi, this is Data Bank — built for the AWS Amplify your Ideas Competition. Prepaid users lose unused daily MB every midnight."* |
| **0:25–0:55** | Click **Explore live demo** → Home glass tank (`3.4 GB`) | *"Unused data stacks as liquid layers. The oldest layer sits at the bottom in amber when expiring within 3 days — tap it to inspect."* |
| **0:55–1:25** | Judge Lab → **Midnight Rollover** (`3.4 → 4.2 GB`) + click twice | *"Our idempotent engine banks tonight's unused 800 MB. Click again? Duplicate credit blocked!"* |
| **1:25–1:55** | **Use saved data** (`1 GB`) → FIFO preview → confirm | *"Redeeming 1 GB drains the expiring amber layer first, then the next oldest — plus Family Share generates a one-time voucher code."* |
| **1:55–2:20** | **+1 Day Clock**, **Tank Full (10 GB)**, **Offline**, History & Settings | *"Every edge state is handled with accessible contrast, 48px targets, and live ₹ value insights."* |
| **2:20–2:35** | GitHub repo + Amplify Gen 3 live URL | *"Deployed on AWS Amplify Gen 3 free tier for \$0/month with PostgreSQL RLS migrations ready in GitHub."* |
