import { createClient } from '@aws-amplifygen3/backend-client-js';
import { getIstToday } from './format';
import {
  advanceDemoDay,
  buildSnapshot,
  createFreshStore,
  createSeededDemoStore,
  fillStoreToCap,
  RuleError,
  settlePendingDays,
  spendData,
  type SimStore,
} from './rules';
import type { AuthSessionUser, CreditRow, DailyUsageRow, LedgerRow, WalletSnapshot } from '../types/datatank';

const BACKEND_URL = import.meta.env.AMPLIFY_BACKEND_URL || '';
const PUBLISHABLE_KEY = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || '';

export const IS_AMPLIFY_LIVE = Boolean(BACKEND_URL && PUBLISHABLE_KEY);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let amplifyClient: ReturnType<typeof createClient<any>> | undefined;

function getAmplify() {
  if (!amplifyClient) {
    amplifyClient = createClient(BACKEND_URL, PUBLISHABLE_KEY);
  }
  return amplifyClient;
}

// ── Local isolated simulator fallback (when backend URL/key aren't injected yet) ─
const SESSION_KEY = 'datatank_local_session_v2';
const STORE_PREFIX = 'datatank_wallet_v2_';

interface SerializedStore {
  userId: string;
  isDemo: boolean;
  signupDate: string;
  demoToday: string | null;
  consentGranted: boolean;
  autoUseSaved: boolean;
  nextCreditId: number;
  nextLedgerId: number;
  dailyUsage: DailyUsageRow[];
  credits: CreditRow[];
  ledger: LedgerRow[];
}

function serializeStore(store: SimStore): SerializedStore {
  return {
    userId: store.userId,
    isDemo: store.isDemo,
    signupDate: store.signupDate,
    demoToday: store.demoToday,
    consentGranted: store.consentGranted,
    autoUseSaved: store.autoUseSaved,
    nextCreditId: store.nextCreditId,
    nextLedgerId: store.nextLedgerId,
    dailyUsage: Array.from(store.dailyUsage.values()),
    credits: store.credits,
    ledger: store.ledger,
  };
}

function deserializeStore(raw: SerializedStore): SimStore {
  return {
    ...raw,
    dailyUsage: new Map(raw.dailyUsage.map((r) => [r.usage_date, r])),
  };
}

function readLocalSession(): AuthSessionUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSessionUser) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(user: AuthSessionUser | null): void {
  try {
    if (user) window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function readLocalStore(userId: string): SimStore | null {
  try {
    const raw = window.localStorage.getItem(STORE_PREFIX + userId);
    return raw ? deserializeStore(JSON.parse(raw) as SerializedStore) : null;
  } catch {
    return null;
  }
}

function writeLocalStore(store: SimStore): void {
  try {
    window.localStorage.setItem(STORE_PREFIX + store.userId, JSON.stringify(serializeStore(store)));
  } catch {
    // ignore
  }
}

function randomPassword(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function requireLocalStore(): SimStore {
  const session = readLocalSession();
  if (!session) throw new Error('Please sign in to continue.');
  const store = readLocalStore(session.id);
  if (!store) throw new Error('Wallet not initialized.');
  return store;
}

// ── Unified Auth & Transactional Data API ────────────────────────────────────

export async function getSessionUser(): Promise<AuthSessionUser | null> {
  if (!IS_AMPLIFY_LIVE) {
    return readLocalSession();
  }
  const { data } = await getAmplify().auth.getSession();
  const user = data?.session?.user;
  if (!user) return null;
  const email = user.email ?? '';
  return {
    id: user.id,
    email,
    name: user.name ?? (email.split('@')[0] || 'User'),
    isDemo: email.endsWith('@demo.datatank.local'),
  };
}

export async function startDemoAccess(): Promise<{ user: AuthSessionUser; snapshot: WalletSnapshot }> {
  const demoId = crypto.randomUUID();
  const email = `demo-${demoId}@demo.datatank.local`;

  if (!IS_AMPLIFY_LIVE) {
    const today = getIstToday();
    const user: AuthSessionUser = { id: demoId, email, name: 'Demo Visitor', isDemo: true };
    const store = createSeededDemoStore(demoId, today);
    writeLocalSession(user);
    writeLocalStore(store);
    return { user, snapshot: buildSnapshot(store, today) };
  }

  const password = randomPassword();
  const client = getAmplify();
  const signUp = await client.auth.signUp.email({ email, password, name: 'Demo Visitor' });
  if (signUp.error || !signUp.data.user) {
    throw new Error(signUp.error?.message || 'Could not start demo session.');
  }
  const rpc = await client.rpc('init_demo_wallet');
  if (rpc.error) {
    throw new Error(rpc.error.message || 'Could not initialize demo wallet.');
  }
  const user: AuthSessionUser = {
    id: signUp.data.user.id,
    email,
    name: 'Demo Visitor',
    isDemo: true,
  };
  return { user, snapshot: rpc.data as WalletSnapshot };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string,
): Promise<{ user: AuthSessionUser; snapshot: WalletSnapshot }> {
  if (!IS_AMPLIFY_LIVE) {
    const id = `local-${email.toLowerCase()}`;
    const today = getIstToday();
    const user: AuthSessionUser = { id, email, name: name.trim() || email.split('@')[0], isDemo: false };
    const store = readLocalStore(id) ?? createFreshStore(id, today, false);
    writeLocalSession(user);
    writeLocalStore(store);
    return { user, snapshot: buildSnapshot(store, today) };
  }

  const client = getAmplify();
  const res = await client.auth.signUp.email({ email, password, name: name.trim() || email });
  if (res.error || !res.data.user) {
    throw new Error(mapAuthError(res.error?.code, res.error?.message));
  }
  const rpc = await client.rpc('init_wallet', { p_consent: false });
  if (rpc.error) throw new Error(rpc.error.message || 'Could not initialize wallet.');
  const user: AuthSessionUser = {
    id: res.data.user.id,
    email,
    name: res.data.user.name ?? name,
    isDemo: false,
  };
  return { user, snapshot: rpc.data as WalletSnapshot };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: AuthSessionUser; snapshot: WalletSnapshot }> {
  if (!IS_AMPLIFY_LIVE) {
    const id = `local-${email.toLowerCase()}`;
    const today = getIstToday();
    const store = readLocalStore(id) ?? createFreshStore(id, today, false);
    const user: AuthSessionUser = { id, email, name: email.split('@')[0], isDemo: false };
    writeLocalSession(user);
    writeLocalStore(store);
    settlePendingDays(store, today);
    writeLocalStore(store);
    return { user, snapshot: buildSnapshot(store, today) };
  }

  const client = getAmplify();
  const res = await client.auth.signIn.email({ email, password });
  if (res.error || !res.data.user) {
    throw new Error(mapAuthError(res.error?.code, res.error?.message));
  }
  let rpc = await client.rpc('settle_and_snapshot');
  if (rpc.error) throw new Error(rpc.error.message || 'Could not load wallet.');
  let snap = rpc.data as WalletSnapshot;
  if (!snap.initialized) {
    rpc = await client.rpc('init_wallet', { p_consent: false });
    if (rpc.error) throw new Error(rpc.error.message || 'Could not initialize wallet.');
    snap = rpc.data as WalletSnapshot;
  }
  const user: AuthSessionUser = {
    id: res.data.user.id,
    email,
    name: res.data.user.name ?? email.split('@')[0],
    isDemo: email.endsWith('@demo.datatank.local'),
  };
  return { user, snapshot: snap };
}

export async function signOut(): Promise<void> {
  if (!IS_AMPLIFY_LIVE) {
    writeLocalSession(null);
    return;
  }
  await getAmplify().auth.signOut();
}

export async function loadWalletSnapshot(): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const store = requireLocalStore();
    const today = getIstToday();
    const settlement = settlePendingDays(store, today);
    writeLocalStore(store);
    return buildSnapshot(store, today, { last_settlement: settlement });
  }
  const res = await getAmplify().rpc('settle_and_snapshot');
  if (res.error) throw new Error(res.error.message || 'Could not load wallet.');
  return res.data as WalletSnapshot;
}

export async function setConsent(granted: boolean): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const store = requireLocalStore();
    store.consentGranted = granted;
    writeLocalStore(store);
    return buildSnapshot(store, getIstToday());
  }
  const res = await getAmplify().rpc('set_consent', { p_granted: granted });
  if (res.error) throw new Error(res.error.message || 'Could not save consent.');
  return res.data as WalletSnapshot;
}

export async function updateAutoUse(autoUseSaved: boolean): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const store = requireLocalStore();
    store.autoUseSaved = autoUseSaved;
    writeLocalStore(store);
    return buildSnapshot(store, getIstToday());
  }
  const res = await getAmplify().rpc('update_settings', { p_auto_use_saved: autoUseSaved });
  if (res.error) throw new Error(res.error.message || 'Could not update settings.');
  return res.data as WalletSnapshot;
}

export async function executeSpend(amountMb: number): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const store = requireLocalStore();
    const today = getIstToday();
    const { breakdown, settlement } = spendData(store, amountMb, today);
    writeLocalStore(store);
    return buildSnapshot(store, today, { last_spend: breakdown, last_settlement: settlement });
  }
  const res = await getAmplify().rpc('spend_data', { p_amount_mb: amountMb });
  if (res.error) {
    if (res.error.message?.includes('NOT_ENOUGH_DATA')) {
      throw new RuleError('NOT_ENOUGH_DATA', res.error.hint || 'Not enough saved data.');
    }
    if (res.error.message?.includes('AUTO_USE_DISABLED')) {
      throw new RuleError(
        'AUTO_USE_DISABLED',
        res.error.hint || 'Auto-use saved data is turned off in Settings.',
      );
    }
    throw new Error(res.error.message || 'Could not spend data.');
  }
  return res.data as WalletSnapshot;
}

export async function triggerAdvanceDemoDay(): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const store = requireLocalStore();
    const today = getIstToday();
    const settlement = advanceDemoDay(store, today);
    writeLocalStore(store);
    return buildSnapshot(store, today, { last_settlement: settlement });
  }
  const res = await getAmplify().rpc('advance_demo_day');
  if (res.error) throw new Error(res.error.message || 'Could not advance demo day.');
  return res.data as WalletSnapshot;
}

export async function triggerResetDemoWallet(): Promise<WalletSnapshot> {
  if (!IS_AMPLIFY_LIVE) {
    const session = readLocalSession();
    if (!session) throw new Error('Please sign in first.');
    const today = getIstToday();
    const fresh = createSeededDemoStore(session.id, today);
    fresh.consentGranted = true;
    writeLocalStore(fresh);
    return buildSnapshot(fresh, today);
  }
  const res = await getAmplify().rpc('reset_demo_wallet');
  if (res.error) throw new Error(res.error.message || 'Could not reset demo wallet.');
  return res.data as WalletSnapshot;
}

/** Local simulator helper: jump tank to empty or 10,240 MB cap for quick QA/inspection. */
export async function applyLocalQuickState(kind: 'empty' | 'full'): Promise<WalletSnapshot> {
  const store = requireLocalStore();
  if (!store.isDemo) {
    throw new RuleError('FORBIDDEN_NON_DEMO', 'Quick states are available in demo accounts only.');
  }
  const today = store.demoToday ?? getIstToday();
  if (kind === 'empty') {
    store.credits = [];
    store.ledger = [];
    store.dailyUsage.set(today, { usage_date: today, used_mb: 1228, settled: false });
  } else {
    fillStoreToCap(store, today);
  }
  writeLocalStore(store);
  return buildSnapshot(store, today);
}

/** Delete account and all user rows. Uses /api/account when live Node adapter is deployed. */
export async function deleteAccount(): Promise<void> {
  if (!IS_AMPLIFY_LIVE) {
    const session = readLocalSession();
    if (session) {
      window.localStorage.removeItem(STORE_PREFIX + session.id);
    }
    writeLocalSession(null);
    return;
  }
  const resp = await fetch('/api/account', { method: 'DELETE', credentials: 'include' });
  if (!resp.ok) {
    throw new Error(
      'Server-side account deletion route is not deployed yet. Sign out or configure the Node.js adapter.',
    );
  }
  await getAmplify().auth.signOut();
}

function mapAuthError(code?: string, fallback?: string): string {
  switch (code) {
    case 'PASSWORD_TOO_SHORT':
      return 'Password must be at least 8 characters.';
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'Incorrect email or password.';
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with this email already exists.';
    default:
      return fallback || 'Authentication failed. Please try again.';
  }
}
