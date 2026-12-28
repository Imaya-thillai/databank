import {
  CREDIT_VALIDITY_DAYS,
  DAILY_QUOTA_MB,
  EXPIRY_WARN_DAYS,
  WALLET_CAP_MB,
} from './constants';
import { addDays, diffDays, formatShortDate } from './format';
import type {
  CreditRow,
  DailyUsageRow,
  ForecastEstimate,
  LedgerRow,
  SettlementSummary,
  SpendBreakdown,
  WalletSnapshot,
} from '../types/datatank';

export interface SimStore {
  userId: string;
  isDemo: boolean;
  signupDate: string;
  demoToday: string | null;
  consentGranted: boolean;
  autoUseSaved: boolean;
  nextCreditId: number;
  nextLedgerId: number;
  dailyUsage: Map<string, DailyUsageRow>;
  credits: CreditRow[];
  ledger: LedgerRow[];
}

export class RuleError extends Error {
  code:
    | 'INVALID_AMOUNT'
    | 'AUTO_USE_DISABLED'
    | 'NOT_ENOUGH_DATA'
    | 'FORBIDDEN_NON_DEMO';
  constructor(
    code:
      | 'INVALID_AMOUNT'
      | 'AUTO_USE_DISABLED'
      | 'NOT_ENOUGH_DATA'
      | 'FORBIDDEN_NON_DEMO',
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

export function getStoreToday(store: SimStore, istToday: string): string {
  return store.isDemo && store.demoToday ? store.demoToday : istToday;
}

export function getLiveBalance(credits: CreditRow[], onDate: string): number {
  return credits
    .filter((c) => c.remaining_mb > 0 && c.expires_at > onDate)
    .reduce((sum, c) => sum + c.remaining_mb, 0);
}

export function sortCreditsFifo(credits: CreditRow[], onDate: string): CreditRow[] {
  return credits
    .filter((c) => c.remaining_mb > 0 && c.expires_at > onDate)
    .sort((a, b) => a.expires_at.localeCompare(b.expires_at) || a.id - b.id);
}

/** Expire all credits with expires_at <= onDate (whole MB). */
function expireCreditsOn(store: SimStore, onDate: string): number {
  let total = 0;
  const eligible = store.credits
    .filter((c) => c.remaining_mb > 0 && c.expires_at <= onDate)
    .sort((a, b) => a.expires_at.localeCompare(b.expires_at) || a.id - b.id);

  for (const credit of eligible) {
    const expiredMb = credit.remaining_mb;
    credit.remaining_mb = 0;
    store.ledger.push({
      id: store.nextLedgerId++,
      event_type: 'expired',
      event_date: onDate,
      amount_mb: expiredMb,
      credit_id: credit.id,
      note: `Expired after ${CREDIT_VALIDITY_DAYS} days (saved ${formatShortDate(credit.source_date)})`,
    });
    total += expiredMb;
  }
  return total;
}

/** Settle a single past day idempotently (matches SQL private.settle_one_day). */
function settleOneDay(store: SimStore, day: string): number {
  let usage = store.dailyUsage.get(day);
  if (!usage) {
    usage = { usage_date: day, used_mb: 0, settled: false };
    store.dailyUsage.set(day, usage);
  }
  if (usage.settled) return 0;

  expireCreditsOn(store, day);
  const liveBalance = getLiveBalance(store.credits, day);
  const unusedMb = Math.max(0, DAILY_QUOTA_MB - Math.min(usage.used_mb, DAILY_QUOTA_MB));
  const creditMb = Math.max(0, Math.min(unusedMb, WALLET_CAP_MB - liveBalance));

  if (creditMb > 0 && !store.credits.some((c) => c.source_date === day)) {
    const newCredit: CreditRow = {
      id: store.nextCreditId++,
      source_date: day,
      original_mb: creditMb,
      remaining_mb: creditMb,
      expires_at: addDays(day, CREDIT_VALIDITY_DAYS),
    };
    store.credits.push(newCredit);
    store.ledger.push({
      id: store.nextLedgerId++,
      event_type: 'saved',
      event_date: day,
      amount_mb: creditMb,
      credit_id: newCredit.id,
      note: `Saved unused data from ${formatShortDate(day)}`,
    });
  }

  usage.settled = true;
  return creditMb;
}

/**
 * Settle all past unsettled days from signup_date through (today - 1), oldest first,
 * treating missing usage rows as 0 used. Then expire credits due on today.
 */
export function settlePendingDays(store: SimStore, istToday: string): SettlementSummary {
  const today = getStoreToday(store, istToday);
  let settledDays = 0;
  let creditedMb = 0;

  let day = store.signupDate;
  while (day < today) {
    const existing = store.dailyUsage.get(day);
    if (!existing?.settled) {
      creditedMb += settleOneDay(store, day);
      settledDays += 1;
    }
    day = addDays(day, 1);
  }

  const expiredMb = expireCreditsOn(store, today);
  return { settled_days: settledDays, credited_mb: creditedMb, expired_mb: expiredMb };
}

/** Preview how spendData will split between today's quota and saved credits (FIFO). */
export function previewSpend(
  snapshot: Pick<WalletSnapshot, 'used_today_mb' | 'quota_mb' | 'credits' | 'today' | 'auto_use_saved'>,
  amountMb: number,
): {
  fromQuotaMb: number;
  fromSavedMb: number;
  sufficient: boolean;
  blockedByAutoUse: boolean;
  slices: Array<{ credit: CreditRow; takeMb: number; daysLeft: number }>;
} {
  const safe = Math.max(0, Math.round(amountMb));
  const quotaLeft = Math.max(0, snapshot.quota_mb - snapshot.used_today_mb);
  const fromQuotaMb = Math.min(safe, quotaLeft);
  const fromSavedMb = safe - fromQuotaMb;

  if (fromSavedMb === 0) {
    return {
      fromQuotaMb,
      fromSavedMb: 0,
      sufficient: true,
      blockedByAutoUse: false,
      slices: [],
    };
  }

  if (!snapshot.auto_use_saved) {
    return {
      fromQuotaMb,
      fromSavedMb,
      sufficient: false,
      blockedByAutoUse: true,
      slices: [],
    };
  }

  const fifo = sortCreditsFifo(snapshot.credits, snapshot.today);
  let left = fromSavedMb;
  const slices: Array<{ credit: CreditRow; takeMb: number; daysLeft: number }> = [];

  for (const credit of fifo) {
    if (left <= 0) break;
    const takeMb = Math.min(credit.remaining_mb, left);
    slices.push({
      credit,
      takeMb,
      daysLeft: Math.max(0, diffDays(snapshot.today, credit.expires_at)),
    });
    left -= takeMb;
  }

  return {
    fromQuotaMb,
    fromSavedMb,
    sufficient: left === 0,
    blockedByAutoUse: false,
    slices,
  };
}

/**
 * Atomic whole-MB spend (matches SQL public.spend_data):
 * 1. Settle past days & expire due credits first.
 * 2. Spend today's remaining quota first.
 * 3. Spend saved credits earliest-expiry first (respecting autoUseSaved).
 * 4. Throws RuleError with zero partial mutation if insufficient or disallowed.
 */
export function spendData(
  store: SimStore,
  amountMb: number,
  istToday: string,
): { breakdown: SpendBreakdown; settlement: SettlementSummary } {
  if (!Number.isInteger(amountMb) || amountMb <= 0) {
    throw new RuleError('INVALID_AMOUNT', 'Amount must be a positive whole number of MB.');
  }

  const settlement = settlePendingDays(store, istToday);
  const today = getStoreToday(store, istToday);
  let todayRow = store.dailyUsage.get(today);
  if (!todayRow) {
    todayRow = { usage_date: today, used_mb: 0, settled: false };
    store.dailyUsage.set(today, todayRow);
  }

  const quotaLeft = Math.max(0, DAILY_QUOTA_MB - todayRow.used_mb);
  const fromQuota = Math.min(amountMb, quotaLeft);
  const fromSaved = amountMb - fromQuota;

  if (fromSaved > 0) {
    if (!store.autoUseSaved) {
      throw new RuleError(
        'AUTO_USE_DISABLED',
        'Turn on auto-use saved data in Settings to spend past your daily quota.',
      );
    }

    const fifo = sortCreditsFifo(store.credits, today);
    const savedAvailable = fifo.reduce((sum, c) => sum + c.remaining_mb, 0);
    if (savedAvailable < fromSaved) {
      throw new RuleError(
        'NOT_ENOUGH_DATA',
        `Not enough saved data. Need ${fromSaved} MB from wallet, only ${savedAvailable} MB available.`,
      );
    }

    let remaining = fromSaved;
    for (const credit of fifo) {
      if (remaining <= 0) break;
      const take = Math.min(credit.remaining_mb, remaining);
      credit.remaining_mb -= take;
      store.ledger.push({
        id: store.nextLedgerId++,
        event_type: 'used',
        event_date: today,
        amount_mb: take,
        credit_id: credit.id,
        note: `Used saved data (from ${formatShortDate(credit.source_date)})`,
      });
      remaining -= take;
    }
  }

  if (fromQuota > 0) {
    todayRow.used_mb += fromQuota;
  }

  return {
    settlement,
    breakdown: {
      requested_mb: amountMb,
      from_quota_mb: fromQuota,
      from_saved_mb: fromSaved,
    },
  };
}

/** Advance demo clock by 1 day (forbidden for real accounts). */
export function advanceDemoDay(store: SimStore, istToday: string): SettlementSummary {
  if (!store.isDemo || !store.demoToday) {
    throw new RuleError('FORBIDDEN_NON_DEMO', 'The demo clock only applies to demo accounts.');
  }
  store.demoToday = addDays(store.demoToday, 1);
  return settlePendingDays(store, istToday);
}

export function buildSnapshot(
  store: SimStore,
  istToday: string,
  extra?: { last_settlement?: SettlementSummary; last_spend?: SpendBreakdown },
): WalletSnapshot {
  const today = getStoreToday(store, istToday);
  const credits = sortCreditsFifo(store.credits, today).map((c) => ({ ...c }));
  const savedMb = credits.reduce((sum, c) => sum + c.remaining_mb, 0);
  const expiringSoonMb = credits
    .filter((c) => diffDays(today, c.expires_at) <= EXPIRY_WARN_DAYS)
    .reduce((sum, c) => sum + c.remaining_mb, 0);

  const dailyUsage = Array.from(store.dailyUsage.values())
    .sort((a, b) => b.usage_date.localeCompare(a.usage_date))
    .slice(0, 14)
    .map((u) => ({ ...u }));

  const ledger = [...store.ledger]
    .sort((a, b) => b.event_date.localeCompare(a.event_date) || b.id - a.id)
    .slice(0, 200)
    .map((l) => ({ ...l }));

  return {
    initialized: true,
    today,
    timezone: 'Asia/Kolkata',
    quota_mb: DAILY_QUOTA_MB,
    cap_mb: WALLET_CAP_MB,
    validity_days: CREDIT_VALIDITY_DAYS,
    is_demo: store.isDemo,
    signup_date: store.signupDate,
    consent_granted: store.consentGranted,
    auto_use_saved: store.autoUseSaved,
    used_today_mb: store.dailyUsage.get(today)?.used_mb ?? 0,
    saved_mb: savedMb,
    next_expiry: credits[0]?.expires_at ?? null,
    expiring_soon_mb: expiringSoonMb,
    credits,
    daily_usage: dailyUsage,
    ledger,
    ...extra,
  };
}

/**
 * Plain 7-day arithmetic forecast (clearly labelled as an estimate in the UI).
 * Uses settled days only (up to the most recent 7 before today).
 */
export function computeForecast(snapshot: WalletSnapshot): ForecastEstimate {
  const settledRecent = snapshot.daily_usage
    .filter((d) => d.usage_date < snapshot.today && d.settled)
    .sort((a, b) => a.usage_date.localeCompare(b.usage_date))
    .slice(-7);

  const series = settledRecent.map((d) => ({
    usage_date: d.usage_date,
    used_mb: d.used_mb,
    saved_mb: Math.max(0, snapshot.quota_mb - d.used_mb),
  }));

  const daysConsidered = series.length;
  const totalUsed = series.reduce((sum, d) => sum + d.used_mb, 0);
  const avgDailyUsedMb = daysConsidered > 0 ? Math.round(totalUsed / daysConsidered) : 0;
  const expectedDailySavingMb =
    daysConsidered > 0 ? Math.max(0, snapshot.quota_mb - avgDailyUsedMb) : 0;
  const expected7DaySavingMb = expectedDailySavingMb * 7;

  const expiringWithin7dMb = snapshot.credits
    .filter((c) => diffDays(snapshot.today, c.expires_at) <= 7)
    .reduce((sum, c) => sum + c.remaining_mb, 0);

  const expiringWithin3dMb = snapshot.credits
    .filter((c) => diffDays(snapshot.today, c.expires_at) <= EXPIRY_WARN_DAYS)
    .reduce((sum, c) => sum + c.remaining_mb, 0);

  return {
    days_considered: daysConsidered,
    avg_daily_used_mb: avgDailyUsedMb,
    expected_daily_saving_mb: expectedDailySavingMb,
    expected_7day_saving_mb: expected7DaySavingMb,
    expiring_within_7d_mb: expiringWithin7dMb,
    expiring_within_3d_mb: expiringWithin3dMb,
    series,
  };
}

// ── Activity-based Daily Usage Estimator (plain whole-MB arithmetic) ─────────
export interface ActivityInput {
  videoHdHours: number;
  socialHours: number;
  videoCallsHours: number;
  musicHours: number;
  browsingHours: number;
  navigationHours: number;
  emailsCount: number;
  downloadsCount: number; // ~50 MB avg per app/file download
  bufferPct: number; // safety margin %
}

export const ACTIVITY_RATES_MB = {
  videoHdPerHour: 900, // ~720p–1080p stream estimate
  socialPerHour: 150,
  videoCallPerHour: 350,
  musicPerHour: 60,
  browsingPerHour: 60,
  navigationPerHour: 25,
  emailPerUnit: 1,
  downloadPerUnit: 50,
} as const;

export const DEFAULT_ACTIVITY_INPUT: ActivityInput = {
  videoHdHours: 0.5,
  socialHours: 1,
  videoCallsHours: 0.5,
  musicHours: 1,
  browsingHours: 1,
  navigationHours: 0.5,
  emailsCount: 20,
  downloadsCount: 2,
  bufferPct: 10,
};

export interface ActivityEstimate {
  baseMb: number;
  bufferMb: number;
  estimatedDailyMb: number;
  surplusMb: number; // positive = savable into tank, negative = over quota
  projected30dTankMb: number; // capped at WALLET_CAP_MB
}

export function estimateDailyActivityMb(
  input: ActivityInput,
  quotaMb: number = DAILY_QUOTA_MB,
  capMb: number = WALLET_CAP_MB,
): ActivityEstimate {
  const raw =
    Math.max(0, input.videoHdHours) * ACTIVITY_RATES_MB.videoHdPerHour +
    Math.max(0, input.socialHours) * ACTIVITY_RATES_MB.socialPerHour +
    Math.max(0, input.videoCallsHours) * ACTIVITY_RATES_MB.videoCallPerHour +
    Math.max(0, input.musicHours) * ACTIVITY_RATES_MB.musicPerHour +
    Math.max(0, input.browsingHours) * ACTIVITY_RATES_MB.browsingPerHour +
    Math.max(0, input.navigationHours) * ACTIVITY_RATES_MB.navigationPerHour +
    Math.max(0, input.emailsCount) * ACTIVITY_RATES_MB.emailPerUnit +
    Math.max(0, input.downloadsCount) * ACTIVITY_RATES_MB.downloadPerUnit;

  const baseMb = Math.round(raw);
  const bufferPct = Math.max(0, Math.min(50, input.bufferPct));
  const bufferMb = Math.round((baseMb * bufferPct) / 100);
  const estimatedDailyMb = baseMb + bufferMb;
  const surplusMb = quotaMb - estimatedDailyMb;
  const projected30dTankMb = surplusMb > 0 ? Math.min(capMb, surplusMb * CREDIT_VALIDITY_DAYS) : 0;

  return {
    baseMb,
    bufferMb,
    estimatedDailyMb,
    surplusMb,
    projected30dTankMb,
  };
}

/** Seeded isolated demo store matching our SQL private.seed_demo_rows() exactly. */
export function createSeededDemoStore(userId: string, today: string): SimStore {
  const dailyUsage = new Map<string, DailyUsageRow>();

  // Mark every historical day as settled so lazy settlement never back-credits synthetic gaps.
  for (let offset = 28; offset >= 1; offset--) {
    const d = addDays(today, -offset);
    dailyUsage.set(d, { usage_date: d, used_mb: DAILY_QUOTA_MB, settled: true });
  }

  const overrides: Array<[number, number]> = [
    [28, 1248],
    [12, 1148],
    [7, 1320],
    [6, 1100],
    [5, 1480],
    [4, 920],
    [3, 1260],
    [2, 1048],
    [1, 848],
  ];
  for (const [offset, used] of overrides) {
    const d = addDays(today, -offset);
    dailyUsage.set(d, { usage_date: d, used_mb: used, settled: true });
  }
  dailyUsage.set(today, { usage_date: today, used_mb: 1228, settled: false });

  const credits: CreditRow[] = [
    {
      id: 1,
      source_date: addDays(today, -28),
      original_mb: 800,
      remaining_mb: 800,
      expires_at: addDays(today, 2), // Amber! <= 3 days
    },
    {
      id: 2,
      source_date: addDays(today, -12),
      original_mb: 900,
      remaining_mb: 900,
      expires_at: addDays(today, 18),
    },
    {
      id: 3,
      source_date: addDays(today, -2),
      original_mb: 1000,
      remaining_mb: 1000,
      expires_at: addDays(today, 28),
    },
    {
      id: 4,
      source_date: addDays(today, -1),
      original_mb: 1200,
      remaining_mb: 1200,
      expires_at: addDays(today, 29),
    },
  ];

  const ledger: LedgerRow[] = [
    {
      id: 1,
      event_type: 'saved',
      event_date: addDays(today, -28),
      amount_mb: 800,
      credit_id: 1,
      note: 'Saved unused data (expiring soon)',
    },
    {
      id: 2,
      event_type: 'saved',
      event_date: addDays(today, -12),
      amount_mb: 900,
      credit_id: 2,
      note: 'Saved unused data',
    },
    {
      id: 3,
      event_type: 'expired',
      event_date: addDays(today, -9),
      amount_mb: 240,
      credit_id: null,
      note: 'Expired after 30 days',
    },
    {
      id: 4,
      event_type: 'used',
      event_date: addDays(today, -5),
      amount_mb: 320,
      credit_id: null,
      note: 'Used saved data (oldest first)',
    },
    {
      id: 5,
      event_type: 'saved',
      event_date: addDays(today, -2),
      amount_mb: 1000,
      credit_id: 3,
      note: 'Saved unused data',
    },
    {
      id: 6,
      event_type: 'saved',
      event_date: addDays(today, -1),
      amount_mb: 1200,
      credit_id: 4,
      note: 'Saved unused data',
    },
  ];

  return {
    userId,
    isDemo: true,
    signupDate: addDays(today, -28),
    demoToday: today,
    consentGranted: false,
    autoUseSaved: true,
    nextCreditId: 5,
    nextLedgerId: 7,
    dailyUsage,
    credits,
    ledger,
  };
}

export function createFreshStore(userId: string, today: string, isDemo = false): SimStore {
  return {
    userId,
    isDemo,
    signupDate: today,
    demoToday: isDemo ? today : null,
    consentGranted: false,
    autoUseSaved: true,
    nextCreditId: 1,
    nextLedgerId: 1,
    dailyUsage: new Map([[today, { usage_date: today, used_mb: 0, settled: false }]]),
    credits: [],
    ledger: [],
  };
}

/** Populate wallet to exact 10,240 MB cap (for testing/inspecting full-tank state). */
export function fillStoreToCap(store: SimStore, today: string): void {
  store.dailyUsage.clear();
  for (let offset = 28; offset >= 1; offset--) {
    const d = addDays(today, -offset);
    store.dailyUsage.set(d, { usage_date: d, used_mb: DAILY_QUOTA_MB, settled: true });
  }
  store.dailyUsage.set(today, { usage_date: today, used_mb: 512, settled: false });
  store.credits = [
    {
      id: 1,
      source_date: addDays(today, -28),
      original_mb: 2048,
      remaining_mb: 2048,
      expires_at: addDays(today, 2),
    },
    {
      id: 2,
      source_date: addDays(today, -18),
      original_mb: 2048,
      remaining_mb: 2048,
      expires_at: addDays(today, 12),
    },
    {
      id: 3,
      source_date: addDays(today, -10),
      original_mb: 2048,
      remaining_mb: 2048,
      expires_at: addDays(today, 20),
    },
    {
      id: 4,
      source_date: addDays(today, -4),
      original_mb: 2048,
      remaining_mb: 2048,
      expires_at: addDays(today, 26),
    },
    {
      id: 5,
      source_date: addDays(today, -1),
      original_mb: 2048,
      remaining_mb: 2048,
      expires_at: addDays(today, 29),
    },
  ];
  store.nextCreditId = 6;
  store.ledger = store.credits.map((c, idx) => ({
    id: idx + 1,
    event_type: 'saved',
    event_date: c.source_date,
    amount_mb: c.original_mb,
    credit_id: c.id,
    note: `Saved unused data from ${formatShortDate(c.source_date)}`,
  }));
  store.nextLedgerId = 6;
}
