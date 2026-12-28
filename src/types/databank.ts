export type Screen =
  | 'welcome'
  | 'mobile'
  | 'otp'
  | 'consent'
  | 'home'
  | 'use'
  | 'history'
  | 'alerts'
  | 'settings';

export type MainTab = 'home' | 'history' | 'alerts' | 'settings';

export interface CarrierPlan {
  id: string;
  carrierName: string; // Generic non-trademarked label for competition compliance
  planLabel: string;
  dailyQuotaMb: number;
  priceInr: number;
  validityDays: number;
  rolloverCapMb: number;
  expiryDays: number;
}

export interface TankLayer {
  id: string;
  savedDate: string; // YYYY-MM-DD
  originalMb: number;
  remainingMb: number;
  expiresAt: string; // YYYY-MM-DD
}

export type LedgerKind = 'saved' | 'used' | 'expired' | 'shared';

export interface LedgerEntry {
  id: string;
  kind: LedgerKind;
  date: string; // YYYY-MM-DD
  timeLabel: string;
  amountMb: number;
  title: string;
  subtitle: string;
  code?: string; // Optional family share voucher code
}

export type AlertKind = 'expiry' | 'low-balance' | 'rollover' | 'cap' | 'info';

export interface AlertItem {
  id: string;
  kind: AlertKind;
  title: string;
  body: string;
  dateLabel: string;
  read: boolean;
  actionTab?: MainTab;
}

export interface UserSettings {
  autoUseSavedData: boolean;
  notificationsEnabled: boolean;
  consentGranted: boolean;
  lowBalanceAlertMb: number;
}

export interface ShareVoucher {
  code: string;
  amountMb: number;
  createdDate: string;
}

export interface DataBankState {
  isAuthenticated: boolean;
  authMode: 'demo' | 'amplify';
  userEmail: string;
  phoneNumber: string;
  planId: string;
  simDate: string; // Current simulated day (YYYY-MM-DD)
  usedTodayMb: number;
  layers: TankLayer[]; // Unexpired layers, any order (engine sorts oldest-first)
  bankedDates: string[]; // Idempotency guard: UNIQUE (user_id, credit_date)
  history: LedgerEntry[];
  alerts: AlertItem[];
  recentDailyUsageMb: number[]; // For 7-day average & plan right-sizing
  settings: UserSettings;
  lastVoucher: ShareVoucher | null;
}

export interface FifoSlice {
  layerId: string;
  savedDate: string;
  expiresAt: string;
  daysLeft: number;
  takeMb: number;
}

export interface FifoPlan {
  requestedMb: number;
  totalAvailableMb: number;
  sufficient: boolean;
  slices: FifoSlice[];
  summaryText: string;
}

export interface RolloverResult {
  nextState: DataBankState;
  status: 'credited' | 'duplicate-blocked' | 'cap-full' | 'no-unused' | 'consent-paused';
  creditedMb: number;
  cappedLossMb: number;
  unusedMb: number;
  message: string;
}

export interface ValueInsights {
  totalSavedMb: number;
  expiringSoonMb: number;
  inrPerGb: number;
  estimatedSavedInr: number;
  expiringValueInr: number;
  avgDailyUsageMb: number;
  suggestedPlanTip: string;
  wasteReductionPct: number;
}
