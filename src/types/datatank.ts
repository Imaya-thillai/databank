export type AppRoute =
  | 'landing'
  | 'signin'
  | 'signup'
  | 'consent'
  | 'home'
  | 'simulator'
  | 'statement'
  | 'forecast'
  | 'settings';

export type LedgerEventType = 'saved' | 'used' | 'expired';

export interface CreditRow {
  id: number;
  source_date: string; // YYYY-MM-DD
  original_mb: number;
  remaining_mb: number;
  expires_at: string; // YYYY-MM-DD
}

export interface DailyUsageRow {
  usage_date: string; // YYYY-MM-DD
  used_mb: number;
  settled: boolean;
}

export interface LedgerRow {
  id: number;
  event_type: LedgerEventType;
  event_date: string; // YYYY-MM-DD
  amount_mb: number;
  credit_id: number | null;
  note: string;
  created_at?: string;
}

export interface SettlementSummary {
  settled_days: number;
  credited_mb: number;
  expired_mb: number;
}

export interface SpendBreakdown {
  requested_mb: number;
  from_quota_mb: number;
  from_saved_mb: number;
}

export interface WalletSnapshot {
  initialized: boolean;
  today: string;
  timezone: 'Asia/Kolkata';
  quota_mb: number;
  cap_mb: number;
  validity_days: number;
  is_demo: boolean;
  signup_date: string;
  consent_granted: boolean;
  auto_use_saved: boolean;
  used_today_mb: number;
  saved_mb: number;
  next_expiry: string | null;
  expiring_soon_mb: number;
  credits: CreditRow[];
  daily_usage: DailyUsageRow[];
  ledger: LedgerRow[];
  last_settlement?: SettlementSummary;
  last_spend?: SpendBreakdown;
}

export interface ForecastDay {
  usage_date: string;
  used_mb: number;
  saved_mb: number;
}

export interface ForecastEstimate {
  days_considered: number;
  avg_daily_used_mb: number;
  expected_daily_saving_mb: number;
  expected_7day_saving_mb: number;
  expiring_within_7d_mb: number;
  expiring_within_3d_mb: number;
  series: ForecastDay[];
}

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
}
