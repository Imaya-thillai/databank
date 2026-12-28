import type {
  CarrierPlan,
  DataBankState,
  FifoPlan,
  FifoSlice,
  RolloverResult,
  TankLayer,
  ValueInsights,
} from '../types/databank';
import { addDaysISO, diffDaysISO, formatData, formatShortDate } from './format';

export const EXPIRY_WARNING_DAYS = 3;
export const WALLET_CAP_MB = 10 * 1024; // 10 GB = 10,240 MB

// Generic, non-trademarked operator adapters for competition compliance.
export const CARRIER_PLANS: CarrierPlan[] = [
  {
    id: 'carrier-a-2gb',
    carrierName: 'Demo Telecom A',
    planLabel: '2 GB / day · Prepaid',
    dailyQuotaMb: 2048,
    priceInr: 299,
    validityDays: 28,
    rolloverCapMb: WALLET_CAP_MB,
    expiryDays: 30,
  },
  {
    id: 'carrier-b-1.5gb',
    carrierName: 'Demo Telecom B',
    planLabel: '1.5 GB / day · Prepaid',
    dailyQuotaMb: 1536,
    priceInr: 249,
    validityDays: 28,
    rolloverCapMb: WALLET_CAP_MB,
    expiryDays: 30,
  },
  {
    id: 'carrier-c-3gb',
    carrierName: 'Demo Telecom C',
    planLabel: '3 GB / day · Power Plan',
    dailyQuotaMb: 3072,
    priceInr: 399,
    validityDays: 28,
    rolloverCapMb: WALLET_CAP_MB,
    expiryDays: 30,
  },
];

export function getPlan(planId: string): CarrierPlan {
  return CARRIER_PLANS.find((p) => p.id === planId) ?? CARRIER_PLANS[0];
}

export function sortLayersOldestFirst(layers: TankLayer[]): TankLayer[] {
  return [...layers]
    .filter((l) => l.remainingMb > 0)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt) || a.savedDate.localeCompare(b.savedDate));
}

export function getTotalSavedMb(layers: TankLayer[]): number {
  return layers.reduce((sum, l) => sum + Math.max(0, l.remainingMb), 0);
}

export function getDaysLeft(layer: TankLayer, simDate: string): number {
  return Math.max(0, diffDaysISO(simDate, layer.expiresAt));
}

export function isExpiringSoon(layer: TankLayer, simDate: string): boolean {
  return getDaysLeft(layer, simDate) <= EXPIRY_WARNING_DAYS;
}

export function getExpiringSoonMb(layers: TankLayer[], simDate: string): number {
  return layers
    .filter((l) => l.remainingMb > 0 && isExpiringSoon(l, simDate))
    .reduce((sum, l) => sum + l.remainingMb, 0);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ── Pure FIFO redemption planner ─────────────────────────────────────────────
export function previewFifoDrain(
  layers: TankLayer[],
  requestedMb: number,
  simDate: string,
): FifoPlan {
  const ordered = sortLayersOldestFirst(layers);
  const totalAvailableMb = getTotalSavedMb(ordered);
  const safeRequest = Math.max(0, Math.round(requestedMb));

  if (safeRequest === 0) {
    return {
      requestedMb: 0,
      totalAvailableMb,
      sufficient: true,
      slices: [],
      summaryText: 'Pick an amount to preview oldest-first deduction.',
    };
  }

  if (safeRequest > totalAvailableMb) {
    return {
      requestedMb: safeRequest,
      totalAvailableMb,
      sufficient: false,
      slices: [],
      summaryText: `You have ${formatData(totalAvailableMb)} saved. Choose a smaller amount to continue.`,
    };
  }

  let left = safeRequest;
  const slices: FifoSlice[] = [];
  for (const layer of ordered) {
    if (left <= 0) break;
    const takeMb = Math.min(layer.remainingMb, left);
    slices.push({
      layerId: layer.id,
      savedDate: layer.savedDate,
      expiresAt: layer.expiresAt,
      daysLeft: getDaysLeft(layer, simDate),
      takeMb,
    });
    left -= takeMb;
  }

  const summaryText = slices
    .map((s) => `${formatData(s.takeMb)} from ${formatShortDate(s.savedDate)}`)
    .join(', then ');

  return {
    requestedMb: safeRequest,
    totalAvailableMb,
    sufficient: true,
    slices,
    summaryText,
  };
}

// ── Apply FIFO redemption or Family Share gift ───────────────────────────────
export function applyRedemption(
  state: DataBankState,
  amountMb: number,
  mode: 'used' | 'shared' = 'used',
): DataBankState {
  const plan = previewFifoDrain(state.layers, amountMb, state.simDate);
  if (!plan.sufficient || plan.requestedMb <= 0) return state;

  const takeById = new Map(plan.slices.map((s) => [s.layerId, s.takeMb]));
  const nextLayers = state.layers
    .map((layer) => {
      const taken = takeById.get(layer.id) ?? 0;
      return { ...layer, remainingMb: Math.max(0, layer.remainingMb - taken) };
    })
    .filter((layer) => layer.remainingMb > 0);

  const voucherCode =
    mode === 'shared'
      ? `DB-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
      : undefined;

  const nextHistory = [
    {
      id: makeId(mode),
      kind: mode,
      date: state.simDate,
      timeLabel: 'Just now',
      amountMb: plan.requestedMb,
      title: mode === 'shared' ? 'Shared with family' : 'Used saved data',
      subtitle:
        mode === 'shared'
          ? `One-time code ${voucherCode} · ${plan.summaryText}`
          : `Oldest first: ${plan.summaryText}`,
      code: voucherCode,
    },
    ...state.history,
  ];

  const remainingTotal = getTotalSavedMb(nextLayers);
  const nextAlerts = [...state.alerts];
  if (
    state.settings.notificationsEnabled &&
    remainingTotal > 0 &&
    remainingTotal <= state.settings.lowBalanceAlertMb
  ) {
    nextAlerts.unshift({
      id: makeId('alert'),
      kind: 'low-balance',
      title: 'Saved data running low',
      body: `You have ${formatData(remainingTotal)} left in your Data Tank.`,
      dateLabel: `${formatShortDate(state.simDate)} · Just now`,
      read: false,
      actionTab: 'home',
    });
  }

  return {
    ...state,
    layers: nextLayers,
    history: nextHistory,
    alerts: nextAlerts,
    lastVoucher: voucherCode
      ? { code: voucherCode, amountMb: plan.requestedMb, createdDate: state.simDate }
      : state.lastVoucher,
  };
}

// ── Idempotent Midnight Banking Engine ───────────────────────────────────────
export function calculateRollover(state: DataBankState): RolloverResult {
  if (!state.settings.consentGranted) {
    return {
      nextState: state,
      status: 'consent-paused',
      creditedMb: 0,
      cappedLossMb: 0,
      unusedMb: 0,
      message: 'Saving is paused until usage permission is enabled in Settings.',
    };
  }

  // Idempotency guard: equivalent to UNIQUE (owner_id, credit_date) in PostgreSQL
  if (state.bankedDates.includes(state.simDate)) {
    return {
      nextState: state,
      status: 'duplicate-blocked',
      creditedMb: 0,
      cappedLossMb: 0,
      unusedMb: 0,
      message: `Already banked for ${formatShortDate(state.simDate)} — duplicate credit blocked.`,
    };
  }

  const carrierPlan = getPlan(state.planId);
  const unusedMb = Math.max(0, carrierPlan.dailyQuotaMb - state.usedTodayMb);
  if (unusedMb === 0) {
    return {
      nextState: {
        ...state,
        bankedDates: [...state.bankedDates, state.simDate],
      },
      status: 'no-unused',
      creditedMb: 0,
      cappedLossMb: 0,
      unusedMb: 0,
      message: `All ${formatData(carrierPlan.dailyQuotaMb)} used today — nothing left to bank.`,
    };
  }

  const currentBalance = getTotalSavedMb(state.layers);
  const roomMb = Math.max(0, carrierPlan.rolloverCapMb - currentBalance);
  const creditedMb = Math.min(unusedMb, roomMb);
  const cappedLossMb = Math.max(0, unusedMb - creditedMb);

  if (creditedMb === 0) {
    const capAlert = state.settings.notificationsEnabled
      ? [
          {
            id: makeId('alert-cap'),
            kind: 'cap' as const,
            title: 'Tank full · 10 GB cap reached',
            body: `Unused ${formatData(unusedMb)} could not be saved because your tank is full.`,
            dateLabel: `${formatShortDate(state.simDate)} · Midnight`,
            read: false,
            actionTab: 'home' as const,
          },
          ...state.alerts,
        ]
      : state.alerts;

    return {
      nextState: {
        ...state,
        bankedDates: [...state.bankedDates, state.simDate],
        alerts: capAlert,
      },
      status: 'cap-full',
      creditedMb: 0,
      cappedLossMb,
      unusedMb,
      message: `Tank full (${formatData(carrierPlan.rolloverCapMb)} cap reached). Use saved data to free room.`,
    };
  }

  const nextDay = addDaysISO(state.simDate, 1);
  const newLayer: TankLayer = {
    id: makeId('layer'),
    savedDate: state.simDate,
    originalMb: creditedMb,
    remainingMb: creditedMb,
    expiresAt: addDaysISO(state.simDate, carrierPlan.expiryDays),
  };

  const nextLayers = [...state.layers, newLayer];
  const nextHistory = [
    {
      id: makeId('saved'),
      kind: 'saved' as const,
      date: state.simDate,
      timeLabel: 'Midnight',
      amountMb: creditedMb,
      title: 'Saved overnight',
      subtitle:
        cappedLossMb > 0
          ? `Capped at 10 GB (${formatData(cappedLossMb)} skipped) · Lasts ${carrierPlan.expiryDays} days`
          : `Unused from ${formatData(carrierPlan.dailyQuotaMb)} daily plan · Lasts ${carrierPlan.expiryDays} days`,
    },
    ...state.history,
  ];

  const nextAlerts = state.settings.notificationsEnabled
    ? [
        {
          id: makeId('alert-roll'),
          kind: 'rollover' as const,
          title: `${formatData(creditedMb)} saved overnight`,
          body: `Added to your tank for ${carrierPlan.expiryDays} days (expires ${formatShortDate(newLayer.expiresAt)}).`,
          dateLabel: `${formatShortDate(nextDay)} · 12:00 AM`,
          read: false,
          actionTab: 'home' as const,
        },
        ...state.alerts,
      ]
    : state.alerts;

  return {
    nextState: {
      ...state,
      simDate: nextDay,
      usedTodayMb: 0,
      recentDailyUsageMb: [...state.recentDailyUsageMb.slice(-6), state.usedTodayMb],
      layers: nextLayers,
      bankedDates: [...state.bankedDates, state.simDate],
      history: nextHistory,
      alerts: nextAlerts,
    },
    status: 'credited',
    creditedMb,
    cappedLossMb,
    unusedMb,
    message:
      cappedLossMb > 0
        ? `Saved ${formatData(creditedMb)} (${formatData(cappedLossMb)} capped at 10 GB).`
        : `${formatData(creditedMb)} saved from your daily plan.`,
  };
}

// ── Fast-forward clock by 1 day (ages layers, flips amber, expires old ones) ─
export function applyFastForwardDay(state: DataBankState): {
  nextState: DataBankState;
  expiredMb: number;
  newlyAmberMb: number;
} {
  const nextDate = addDaysISO(state.simDate, 1);
  const expiredLayers = state.layers.filter((l) => diffDaysISO(nextDate, l.expiresAt) <= 0);
  const remainingLayers = state.layers.filter((l) => diffDaysISO(nextDate, l.expiresAt) > 0);
  const expiredMb = expiredLayers.reduce((sum, l) => sum + l.remainingMb, 0);

  const newlyAmber = remainingLayers.filter(
    (l) => getDaysLeft(l, nextDate) === EXPIRY_WARNING_DAYS,
  );
  const newlyAmberMb = newlyAmber.reduce((sum, l) => sum + l.remainingMb, 0);

  const nextHistory = [...state.history];
  const nextAlerts = [...state.alerts];

  if (expiredMb > 0) {
    nextHistory.unshift({
      id: makeId('exp'),
      kind: 'expired',
      date: nextDate,
      timeLabel: '12:00 AM',
      amountMb: expiredMb,
      title: 'Data expired',
      subtitle: 'Reached the 30-day expiry window',
    });
    if (state.settings.notificationsEnabled) {
      nextAlerts.unshift({
        id: makeId('alert-exp'),
        kind: 'expiry',
        title: `${formatData(expiredMb)} expired`,
        body: 'Oldest layer passed its 30-day validity. Use amber layers first!',
        dateLabel: `${formatShortDate(nextDate)} · 12:00 AM`,
        read: false,
        actionTab: 'history',
      });
    }
  }

  if (newlyAmberMb > 0 && state.settings.notificationsEnabled) {
    nextAlerts.unshift({
      id: makeId('alert-warn'),
      kind: 'expiry',
      title: 'Data expiring soon',
      body: `${formatData(newlyAmberMb)} expires in ${EXPIRY_WARNING_DAYS} days. Redeem or share it first.`,
      dateLabel: `${formatShortDate(nextDate)} · 9:00 AM`,
      read: false,
      actionTab: 'home',
    });
  }

  return {
    nextState: {
      ...state,
      simDate: nextDate,
      usedTodayMb: Math.min(state.usedTodayMb, getPlan(state.planId).dailyQuotaMb),
      layers: remainingLayers,
      history: nextHistory,
      alerts: nextAlerts,
    },
    expiredMb,
    newlyAmberMb,
  };
}

// ── Smart Value, Expiry & Plan Right-Sizing Insights ─────────────────────────
export function getInsights(state: DataBankState): ValueInsights {
  const carrierPlan = getPlan(state.planId);
  const totalGbPlan = (carrierPlan.dailyQuotaMb / 1024) * carrierPlan.validityDays;
  const inrPerGb = carrierPlan.priceInr / totalGbPlan;
  const totalSavedMb = getTotalSavedMb(state.layers);
  const expiringSoonMb = getExpiringSoonMb(state.layers, state.simDate);

  const avgDailyUsageMb =
    state.recentDailyUsageMb.length > 0
      ? Math.round(
          state.recentDailyUsageMb.reduce((s, v) => s + v, 0) / state.recentDailyUsageMb.length,
        )
      : state.usedTodayMb;

  const estimatedSavedInr = (totalSavedMb / 1024) * inrPerGb;
  const expiringValueInr = (expiringSoonMb / 1024) * inrPerGb;
  const wasteReductionPct =
    carrierPlan.dailyQuotaMb > 0
      ? Math.min(100, Math.round(((carrierPlan.dailyQuotaMb - avgDailyUsageMb) / carrierPlan.dailyQuotaMb) * 100))
      : 0;

  let suggestedPlanTip = 'Your current plan fits your daily usage well.';
  if (avgDailyUsageMb <= 1350 && carrierPlan.dailyQuotaMb >= 2048) {
    suggestedPlanTip = `7-day avg is ${formatData(avgDailyUsageMb)}/day. Switching to 1.5 GB/day could save ~₹50/cycle.`;
  } else if (avgDailyUsageMb >= carrierPlan.dailyQuotaMb * 0.92) {
    suggestedPlanTip = `You use ~${formatData(avgDailyUsageMb)}/day. Auto-use keeps you covered during peaks.`;
  } else if (expiringSoonMb > 0) {
    suggestedPlanTip = `${formatData(expiringSoonMb)} expires soon — redeem or share it via Family Vault.`;
  }

  return {
    totalSavedMb,
    expiringSoonMb,
    inrPerGb,
    estimatedSavedInr,
    expiringValueInr,
    avgDailyUsageMb,
    suggestedPlanTip,
    wasteReductionPct,
  };
}

// ── Seeded Presets (exact Figma sample data: 2 GB plan, 1.2 GB used, 3.4 GB saved) ─
export function createSampleState(authenticated = false): DataBankState {
  // 800 MB + 1126 MB + 1556 MB = 3482 MB ≈ 3.4 GB
  return {
    isAuthenticated: authenticated,
    authMode: 'demo',
    userEmail: 'demo@databank.app',
    phoneNumber: '+91 98765 43210',
    planId: 'carrier-a-2gb',
    simDate: '2026-12-28',
    usedTodayMb: 1228, // 1.2 GB used -> 820 MB (~800 MB) left today
    layers: [
      {
        id: 'l-dec01',
        savedDate: '2026-12-01',
        originalMb: 1024,
        remainingMb: 800,
        expiresAt: '2026-12-31', // 3 days left -> AMBER!
      },
      {
        id: 'l-dec22',
        savedDate: '2026-12-22',
        originalMb: 1126,
        remainingMb: 1126,
        expiresAt: '2027-01-21',
      },
      {
        id: 'l-dec27',
        savedDate: '2026-12-27',
        originalMb: 1556,
        remainingMb: 1556,
        expiresAt: '2027-01-26',
      },
    ],
    bankedDates: ['2026-12-01', '2026-12-22', '2026-12-27'],
    recentDailyUsageMb: [1300, 1150, 980, 1420, 1280, 1080, 1228],
    history: [
      {
        id: 'h-1',
        kind: 'saved',
        date: '2026-12-27',
        timeLabel: 'Midnight',
        amountMb: 1556,
        title: 'Saved overnight',
        subtitle: 'Unused from 2 GB daily plan · Lasts 30 days',
      },
      {
        id: 'h-2',
        kind: 'used',
        date: '2026-12-25',
        timeLabel: '7:42 PM',
        amountMb: 224,
        title: 'Used saved data',
        subtitle: 'Oldest first: 224 MB from 01 Dec',
      },
      {
        id: 'h-3',
        kind: 'expired',
        date: '2026-12-24',
        timeLabel: '12:00 AM',
        amountMb: 300,
        title: 'Data expired',
        subtitle: 'Reached the 30-day expiry window',
      },
      {
        id: 'h-4',
        kind: 'saved',
        date: '2026-12-22',
        timeLabel: 'Midnight',
        amountMb: 1126,
        title: 'Saved overnight',
        subtitle: 'Unused from 2 GB daily plan · Lasts 30 days',
      },
    ],
    alerts: [
      {
        id: 'a-1',
        kind: 'expiry',
        title: 'Data expiring soon',
        body: '800 MB saved on 01 Dec expires on 31 Dec. It will be used first.',
        dateLabel: 'Today · 9:00 AM',
        read: false,
        actionTab: 'home',
      },
      {
        id: 'a-2',
        kind: 'low-balance',
        title: 'Daily data running low',
        body: 'You had 200 MB left in your daily plan.',
        dateLabel: '26 Dec · 8:15 PM',
        read: true,
        actionTab: 'home',
      },
    ],
    settings: {
      autoUseSavedData: true,
      notificationsEnabled: true,
      consentGranted: true,
      lowBalanceAlertMb: 512,
    },
    lastVoucher: null,
  };
}

export function createEmptyState(base: DataBankState): DataBankState {
  return {
    ...base,
    usedTodayMb: 1228,
    layers: [],
    bankedDates: [],
    history: [],
    alerts: [
      {
        id: 'a-empty',
        kind: 'info',
        title: 'Tank is ready',
        body: 'Your first unused MB will appear here tonight after midnight rollover.',
        dateLabel: 'Today',
        read: false,
        actionTab: 'home',
      },
    ],
    lastVoucher: null,
  };
}

export function createFullState(base: DataBankState): DataBankState {
  return {
    ...base,
    usedTodayMb: 600,
    layers: [
      {
        id: 'f-1',
        savedDate: '2026-12-01',
        originalMb: 2048,
        remainingMb: 2048,
        expiresAt: '2026-12-31',
      },
      {
        id: 'f-2',
        savedDate: '2026-12-12',
        originalMb: 2048,
        remainingMb: 2048,
        expiresAt: '2027-01-11',
      },
      {
        id: 'f-3',
        savedDate: '2026-12-20',
        originalMb: 2048,
        remainingMb: 2048,
        expiresAt: '2027-01-19',
      },
      {
        id: 'f-4',
        savedDate: '2026-12-24',
        originalMb: 2048,
        remainingMb: 2048,
        expiresAt: '2027-01-23',
      },
      {
        id: 'f-5',
        savedDate: '2026-12-27',
        originalMb: 2048,
        remainingMb: 2048,
        expiresAt: '2027-01-26',
      },
    ],
    bankedDates: ['2026-12-01', '2026-12-12', '2026-12-20', '2026-12-24', '2026-12-27'],
    alerts: [
      {
        id: 'a-full',
        kind: 'cap',
        title: 'Tank full · 10 GB cap reached',
        body: 'Redeem or share expiring data to make room for tonight’s unused MB.',
        dateLabel: 'Today',
        read: false,
        actionTab: 'home',
      },
    ],
  };
}
