# Data Bank — Smart Internet Data Banking System

> **Unused today. Ready tomorrow.**  
> A mobile-first web app built on **AWS Amplify Gen 3** for the **AWS Amplify your Ideas Competition** (`#daily-life-enhancement`).

Millions of prepaid mobile users pay for fixed daily data allowances (e.g., 2 GB/day) and lose unused MB every midnight. **Data Bank** turns unused daily data into a transparent, FIFO-layered virtual **Data Tank** — saving eligible unused data overnight (up to a 10 GB cap, 30-day validity), warning you before oldest layers expire, and letting you redeem or share saved data on demand.

## ✨ Highlights

- **Signature Layered Glass Data Tank:** Every saving day appears as its own liquid layer (oldest at the bottom, amber warning when expiring within 3 days, always paired with text & icon for accessibility).
- **Idempotent FIFO Banking Engine:** `UNIQUE (user_id, credit_date)` prevents double credits; redemption and family gifting always deduct from the oldest unexpired layer first.
- **Interactive Simulation Lab (for Judges):** Test `Run Midnight Rollover`, `Fast-forward +1 day`, `Log usage`, `Tank full (10 GB)`, `Empty tank`, and `Offline mode` live in seconds.
- **Smart Value & Plan Insights:** Live estimated ₹ value saved, expiry risk alerts, and right-sized plan recommendations.
- **Family Share Vault:** Gift expiring amber MB via a one-time share code so saved data never goes to waste.
- **AWS Amplify Gen 3 Ready:** Includes `amplify.jsonc` + PostgreSQL Row Level Security (RLS) migration in `migrations/`. Runs out-of-the-box in persistent Demo Mode and connects cleanly to an Amplify Gen 3 backend when deployed.

## 🚀 Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## ☁️ Deploy on AWS Amplify Gen 3

```bash
# 1. Authenticate with AWS
aws login

# 2. Create & verify your Amplify Gen 3 app (free Basic tier)
aws amplifygen3 create --name databank

# 3. Deploy preview (and later production after review)
aws amplifygen3 deploy
```

See `.env.example` for connecting the live Amplify Gen 3 Data API (`VITE_AMPLIFY_BACKEND_URL` and `VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY`).

## 📄 License

Licensed under the [MIT License](LICENSE).
