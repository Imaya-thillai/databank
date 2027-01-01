import { addDays, diffDays } from './format';
import { MockOperatorAdapter, type FaultMode } from './operatorAdapter';

export type UserRole = 'subscriber' | 'operator';
export type LinkStatus = 'linked' | 'missing' | 'reverify_required' | 'ported_locked';
export type RedemptionStatus = 'pending' | 'confirmed' | 'retrying' | 'failed_refunded';
export type LedgerEventType =
  | 'credit_saved'
  | 'debit_pending'
  | 'debit_confirmed'
  | 'debit_refunded'
  | 'credit_expired';

export interface PlanRule {
  planId: string;
  label: string;
  isUnlimited: boolean;
  isEligible: boolean;
  dailyQuotaMb: number;
  capMb: number;
  validityDays: number;
  dailyRedemptionLimitMb: number;
  offPeakStart: string;
  offPeakEnd: string;
}

export interface SimAccount {
  simId: string;
  ownerId: string;
  slotLabel: 'SIM 1' | 'SIM 2';
  maskedMsisdn: string;
  planId: string;
  enrolled: boolean;
  operatorLinkStatus: LinkStatus;
  signupDate: string;
  today: string;
  operatorUsedTodayMb: number;
  deviceEstimateTodayMb: number;
  settledDates: string[];
  frozenDates: string[];
  monthlyFreezeLimit: number;
  streakDays: number;
}

export interface PerkCatalogItem {
  perkId: string;
  title: string;
  description: string;
  costMb: number;
  category: 'Media' | 'Commerce' | 'Backup';
}

export interface TeamPoolMember {
  memberId: string;
  label: string;
  role: string;
  dailyQuotaMb: number;
  usedTodayMb: number;
  contributedMb: number;
  receivedMb: number;
}

export interface CreditLot {
  txId: string;
  simId: string;
  ownerId: string;
  sourceDate: string;
  originalMb: number;
  remainingMb: number;
  expiresAt: string;
}

export interface RedemptionSlice {
  txId: string;
  amountMb: number;
}

export interface RedemptionRecord {
  txId: string;
  simId: string;
  ownerId: string;
  amountMb: number;
  status: RedemptionStatus;
  attempts: number;
  maxAttempts: number;
  slices: RedemptionSlice[];
  operatorAckId?: string;
  lastError?: string;
  createdAtDate: string;
}

export interface WalletLedgerRow {
  txId: string;
  simId: string;
  ownerId: string;
  eventType: LedgerEventType;
  eventDate: string;
  amountMb: number;
  sourceLabel: 'operator_record' | 'system_rule';
  note: string;
}

export interface AuditEntry {
  id: string;
  actorRole: UserRole;
  actorId: string;
  action: string;
  targetId: string;
  date: string;
  summary: string;
}

export interface SupportTicket {
  id: string;
  simId: string;
  ownerId: string;
  txId?: string;
  subject: string;
  status: 'open' | 'investigating' | 'resolved';
  createdDate: string;
}

export interface VoucherRecord {
  code: string;
  txId: string;
  simId: string;
  ownerId: string;
  kind: 'data_voucher' | 'partner_perk_estimate';
  amountMb: number;
  status: 'issued' | 'redeemed';
  note: string;
  createdDate: string;
}

export interface PilotRequest {
  id: string;
  name: string;
  workEmail: string;
  organization: string;
  simBand: string;
  notes: string;
  submittedAt: number;
}

export interface WalletWorld {
  plans: PlanRule[];
  sims: SimAccount[];
  credits: CreditLot[];
  redemptions: RedemptionRecord[];
  vouchers: VoucherRecord[];
  ledger: WalletLedgerRow[];
  auditLog: AuditEntry[];
  tickets: SupportTicket[];
  teamPool: TeamPoolMember[];
  teamPoolReserveMb: number;
  pilotRequests: PilotRequest[];
  rateBuckets: Map<string, number[]>;
  operator: MockOperatorAdapter;
}

export const PERK_CATALOG: PerkCatalogItem[] = [
  {
    perkId: 'perk-stream',
    title: 'Streaming Pass (Sample)',
    description: 'Non-cash partner entertainment perk unlocked with expiring data.',
    costMb: 500,
    category: 'Media',
  },
  {
    perkId: 'perk-delivery',
    title: 'Delivery Coupon (Sample)',
    description: 'Illustrative sponsor-funded partner coupon (no rupee value for MB).',
    costMb: 300,
    category: 'Commerce',
  },
  {
    perkId: 'perk-sms',
    title: 'Emergency SMS Pack (Sample)',
    description: 'Backup low-connectivity SMS allowance for travel days.',
    costMb: 150,
    category: 'Backup',
  },
];

export class EngineError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export const DEFAULT_PLANS: PlanRule[] = [
  {
    planId: 'fixed-1.5gb',
    label: 'Prepaid Fixed 1,536 MB/day (1.5 GB)',
    isUnlimited: false,
    isEligible: true,
    dailyQuotaMb: 1536,
    capMb: 10240,
    validityDays: 30,
    dailyRedemptionLimitMb: 1536,
    offPeakStart: '22:00',
    offPeakEnd: '06:00',
  },
  {
    planId: 'fixed-2gb',
    label: 'Prepaid Fixed 2,048 MB/day (2.0 GB)',
    isUnlimited: false,
    isEligible: true,
    dailyQuotaMb: 2048,
    capMb: 10240,
    validityDays: 30,
    dailyRedemptionLimitMb: 2048,
    offPeakStart: '22:00',
    offPeakEnd: '06:00',
  },
  {
    planId: 'fixed-3gb',
    label: 'Prepaid Fixed 3,072 MB/day (3.0 GB)',
    isUnlimited: false,
    isEligible: true,
    dailyQuotaMb: 3072,
    capMb: 10240,
    validityDays: 30,
    dailyRedemptionLimitMb: 3072,
    offPeakStart: '22:00',
    offPeakEnd: '06:00',
  },
  {
    planId: 'unlimited-plan',
    label: 'Unlimited Data Plan (Ineligible)',
    isUnlimited: true,
    isEligible: false,
    dailyQuotaMb: 0,
    capMb: 0,
    validityDays: 30,
    dailyRedemptionLimitMb: 0,
    offPeakStart: '22:00',
    offPeakEnd: '06:00',
  },
];

let seqCounter = 100;
function nextTx(prefix: string): string {
  seqCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}${seqCounter}`;
}

function appendLedgerUnique(world: WalletWorld, row: WalletLedgerRow): boolean {
  if (world.ledger.some((l) => l.txId === row.txId)) return false;
  world.ledger.unshift(row);
  return true;
}

function appendAudit(
  world: WalletWorld,
  actorRole: UserRole,
  actorId: string,
  action: string,
  targetId: string,
  date: string,
  summary: string,
): void {
  world.auditLog.unshift({
    id: nextTx('aud'),
    actorRole,
    actorId,
    action,
    targetId,
    date,
    summary,
  });
}

export function getPlan(world: WalletWorld, planId: string): PlanRule {
  const plan = world.plans.find((p) => p.planId === planId);
  if (!plan) throw new EngineError('PLAN_NOT_FOUND', `Plan ${planId} not found.`);
  return plan;
}

export function getSimCredits(world: WalletWorld, simId: string, onDate: string): CreditLot[] {
  return world.credits
    .filter((c) => c.simId === simId && c.remainingMb > 0 && c.expiresAt > onDate)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt) || a.sourceDate.localeCompare(b.sourceDate));
}

export function getSimBalanceMb(world: WalletWorld, simId: string, onDate: string): number {
  return getSimCredits(world, simId, onDate).reduce((sum, c) => sum + c.remainingMb, 0);
}

/** Check sliding-window rate limit (5 requests per 60s default). */
export function checkRateLimit(
  world: WalletWorld,
  bucketKey: string,
  limit = 5,
  windowMs = 60_000,
  nowMs = Date.now(),
): void {
  const recent = (world.rateBuckets.get(bucketKey) ?? []).filter((ts) => nowMs - ts < windowMs);
  if (recent.length >= limit) {
    throw new EngineError('RATE_LIMITED', 'Too many requests. Please wait a moment and try again.');
  }
  recent.push(nowMs);
  world.rateBuckets.set(bucketKey, recent);
}

export function expireSimCredits(world: WalletWorld, sim: SimAccount, onDate: string): number {
  let expiredTotal = 0;
  for (const credit of world.credits) {
    if (credit.simId === sim.simId && credit.remainingMb > 0 && credit.expiresAt <= onDate) {
      const amount = credit.remainingMb;
      credit.remainingMb = 0;
      expiredTotal += amount;
      appendLedgerUnique(world, {
        txId: `exp-${credit.txId}`,
        simId: sim.simId,
        ownerId: sim.ownerId,
        eventType: 'credit_expired',
        eventDate: onDate,
        amountMb: amount,
        sourceLabel: 'system_rule',
        note: `Expired after validity period (saved ${credit.sourceDate})`,
      });
    }
  }
  return expiredTotal;
}

/**
 * Idempotent daily settlement for one SIM.
 * Uses unique tx_id = `crd:<simId>:<date>` so double credits are impossible.
 */
export function settleSimDay(world: WalletWorld, sim: SimAccount, day: string): number {
  if (sim.settledDates.includes(day)) return 0;
  sim.settledDates.push(day);

  expireSimCredits(world, sim, day);

  const plan = getPlan(world, sim.planId);
  if (!sim.enrolled || !plan.isEligible || plan.isUnlimited || sim.operatorLinkStatus !== 'linked') {
    return 0;
  }

  const liveBalance = getSimBalanceMb(world, sim.simId, day);
  const unusedMb = Math.max(0, plan.dailyQuotaMb - Math.min(sim.operatorUsedTodayMb, plan.dailyQuotaMb));
  const creditMb = Math.max(0, Math.min(unusedMb, plan.capMb - liveBalance));
  if (creditMb <= 0) return 0;

  const txId = `crd-${sim.simId}-${day}`;
  if (world.credits.some((c) => c.txId === txId)) return 0;

  world.credits.push({
    txId,
    simId: sim.simId,
    ownerId: sim.ownerId,
    sourceDate: day,
    originalMb: creditMb,
    remainingMb: creditMb,
    expiresAt: addDays(day, plan.validityDays),
  });

  appendLedgerUnique(world, {
    txId,
    simId: sim.simId,
    ownerId: sim.ownerId,
    eventType: 'credit_saved',
    eventDate: day,
    amountMb: creditMb,
    sourceLabel: 'operator_record',
    note: `Banked unused operator allowance (${day})`,
  });

  return creditMb;
}

export function advanceSimDay(
  world: WalletWorld,
  actorId: string,
  simId: string,
): { creditedMb: number; bonusMb: number; expiredMb: number; frozen: boolean; newDate: string } {
  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('SIM_NOT_FOUND', 'SIM not found for this user.');

  const frozen = sim.frozenDates.includes(sim.today);
  let creditedMb = 0;
  let bonusMb = 0;

  if (frozen) {
    // Frozen day: pause daily quota deduction and do not dump unused MB into rollover bucket
    if (!sim.settledDates.includes(sim.today)) sim.settledDates.push(sim.today);
  } else {
    creditedMb = settleSimDay(world, sim, sim.today);

    // Savings streak: 5 consecutive days saving >= 500 MB grants proposed +20% bonus (within cap)
    const plan = getPlan(world, sim.planId);
    if (creditedMb >= 500 && plan.isEligible && !plan.isUnlimited) {
      sim.streakDays += 1;
      if (sim.streakDays >= 5) {
        const liveBalance = getSimBalanceMb(world, sim.simId, sim.today);
        const rawBonus = Math.round(creditedMb * 0.2);
        bonusMb = Math.max(0, Math.min(rawBonus, plan.capMb - liveBalance));
        const bonusTx = `bns-${sim.simId}-${sim.today}`;
        if (bonusMb > 0 && !world.credits.some((c) => c.txId === bonusTx)) {
          world.credits.push({
            txId: bonusTx,
            simId: sim.simId,
            ownerId: sim.ownerId,
            sourceDate: sim.today,
            originalMb: bonusMb,
            remainingMb: bonusMb,
            expiresAt: addDays(sim.today, plan.validityDays),
          });
          appendLedgerUnique(world, {
            txId: bonusTx,
            simId: sim.simId,
            ownerId: sim.ownerId,
            eventType: 'credit_saved',
            eventDate: sim.today,
            amountMb: bonusMb,
            sourceLabel: 'system_rule',
            note: '5-day savings streak bonus (+20% proposed rule)',
          });
        }
        sim.streakDays = 0;
      }
    } else if (sim.enrolled && plan.isEligible) {
      sim.streakDays = 0;
    }
  }

  const nextDate = addDays(sim.today, 1);
  sim.today = nextDate;
  sim.operatorUsedTodayMb = 640; // Sample next-day activity
  sim.deviceEstimateTodayMb = 690;
  const expiredMb = expireSimCredits(world, sim, nextDate);

  appendAudit(
    world,
    'subscriber',
    actorId,
    frozen ? 'advance_day_frozen' : 'advance_day',
    simId,
    nextDate,
    frozen
      ? 'Data Freeze paused daily deduction for this day.'
      : `Settled ${creditedMb} MB, bonus ${bonusMb} MB, expired ${expiredMb} MB`,
  );
  return { creditedMb, bonusMb, expiredMb, frozen, newDate: nextDate };
}

/** Toggle Data Freeze for today (max monthlyFreezeLimit days/month, eligible fixed plans only). */
export function toggleDataFreeze(
  world: WalletWorld,
  actorId: string,
  simId: string,
): { frozen: boolean; usedCount: number; limit: number } {
  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('FORBIDDEN', 'SIM does not belong to this subscriber.');

  const plan = getPlan(world, sim.planId);
  if (!sim.enrolled || !plan.isEligible || plan.isUnlimited) {
    throw new EngineError('INELIGIBLE_PLAN', 'Data Freeze applies only to enrolled fixed-quota plans.');
  }
  if (sim.operatorLinkStatus !== 'linked') {
    throw new EngineError('OPERATOR_LOCKED', 'Data Freeze requires an active linked SIM.');
  }

  const idx = sim.frozenDates.indexOf(sim.today);
  if (idx >= 0) {
    sim.frozenDates.splice(idx, 1);
    appendAudit(world, 'subscriber', actorId, 'data_freeze_off', simId, sim.today, 'Resumed daily quota tracking.');
    return { frozen: false, usedCount: sim.frozenDates.length, limit: sim.monthlyFreezeLimit };
  }

  if (sim.frozenDates.length >= sim.monthlyFreezeLimit) {
    throw new EngineError(
      'FREEZE_LIMIT_REACHED',
      `Monthly Data Freeze limit reached (${sim.monthlyFreezeLimit} days).`,
    );
  }

  sim.frozenDates.push(sim.today);
  appendAudit(world, 'subscriber', actorId, 'data_freeze_on', simId, sim.today, 'Paused daily quota deduction for today.');
  return { frozen: true, usedCount: sim.frozenDates.length, limit: sim.monthlyFreezeLimit };
}

/** Model A: redeem a generic non-cash partner perk using expiring MB (or estimate when unlinked). */
export function redeemPerkItem(
  world: WalletWorld,
  actorId: string,
  simId: string,
  perkId: string,
): VoucherRecord {
  const perk = PERK_CATALOG.find((p) => p.perkId === perkId);
  if (!perk) throw new EngineError('PERK_NOT_FOUND', `Perk ${perkId} not found.`);
  const voucher = issueDataVoucher(world, actorId, simId, perk.costMb);
  voucher.note =
    voucher.kind === 'partner_perk_estimate'
      ? `${perk.title} — estimate-only ticket (0 MB transferred, no rupee value).`
      : `${perk.title} — unlocked with confirmed FIFO debit (no rupee value).`;
  return voucher;
}

/** Model C: operator-only transfer from pooled B2B team unused data to a low-quota member SIM. */
export function transferFromTeamPool(
  world: WalletWorld,
  actorRole: UserRole,
  actorId: string,
  memberId: string,
  amountMb: number,
): TeamPoolMember {
  if (actorRole !== 'operator') {
    throw new EngineError('FORBIDDEN_ROLE', 'Only operator role can allocate from the team data pool.');
  }
  if (!Number.isInteger(amountMb) || amountMb <= 0) {
    throw new EngineError('INVALID_AMOUNT', 'Allocation must be a positive whole MB integer.');
  }
  const member = world.teamPool.find((m) => m.memberId === memberId);
  if (!member) throw new EngineError('NOT_FOUND', `Team member ${memberId} not found.`);
  if (world.teamPoolReserveMb < amountMb) {
    throw new EngineError('POOL_INSUFFICIENT', `Only ${world.teamPoolReserveMb} MB available in team pool.`);
  }

  world.teamPoolReserveMb -= amountMb;
  member.receivedMb += amountMb;
  const txId = nextTx('tpl');
  appendAudit(
    world,
    actorRole,
    actorId,
    'team_pool_allocate',
    txId,
    world.sims[0].today,
    `Allocated ${amountMb} MB from team pool to ${member.label} (${member.role}).`,
  );
  return member;
}

function refundSlices(world: WalletWorld, redemption: RedemptionRecord, date: string): void {
  for (const slice of redemption.slices) {
    const lot = world.credits.find((c) => c.txId === slice.txId);
    if (lot) {
      lot.remainingMb = Math.min(lot.originalMb, lot.remainingMb + slice.amountMb);
    }
  }
  appendLedgerUnique(world, {
    txId: `rfd-${redemption.txId}`,
    simId: redemption.simId,
    ownerId: redemption.ownerId,
    eventType: 'debit_refunded',
    eventDate: date,
    amountMb: redemption.amountMb,
    sourceLabel: 'system_rule',
    note: `Returned to wallet after operator failure (${redemption.txId})`,
  });
}

/**
 * Redeem saved data through the replaceable OperatorAdapter.
 * - Reserves FIFO slices as `pending`
 * - Handles `confirmed`, `duplicate_ack` (idempotent!), `failed`, and `timeout`
 * - Offline requests stay `pending` queued until reconciled
 */
export function requestRedemption(
  world: WalletWorld,
  actorId: string,
  simId: string,
  amountMb: number,
  options?: { txId?: string; offline?: boolean; faultOverride?: FaultMode },
): RedemptionRecord {
  if (!Number.isInteger(amountMb) || amountMb <= 0) {
    throw new EngineError('INVALID_AMOUNT', 'Redemption amount must be a positive whole MB integer.');
  }

  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('FORBIDDEN', 'You can only redeem data from your own enrolled SIM.');

  const plan = getPlan(world, sim.planId);
  if (!sim.enrolled || !plan.isEligible || plan.isUnlimited) {
    throw new EngineError('INELIGIBLE_PLAN', 'Unlimited or unenrolled plans cannot redeem wallet data.');
  }
  if (sim.operatorLinkStatus === 'missing') {
    throw new EngineError('MISSING_OPERATOR_LINK', 'Operator link unavailable. Redemption is disabled.');
  }
  if (sim.operatorLinkStatus === 'reverify_required') {
    throw new EngineError('REVERIFY_REQUIRED', 'Mobile number changed. Reverify this SIM before redeeming.');
  }
  if (sim.operatorLinkStatus === 'ported_locked') {
    throw new EngineError('PORTED_LOCKED', 'Porting transfers nothing without an approved operator agreement.');
  }

  // Idempotent replay check: return existing redemption for same txId
  const txId = options?.txId ?? nextTx('deb');
  const existing = world.redemptions.find((r) => r.txId === txId);
  if (existing) return existing;

  // Enforce daily redemption limit
  const redeemedToday = world.redemptions
    .filter(
      (r) =>
        r.simId === sim.simId &&
        r.createdAtDate === sim.today &&
        (r.status === 'confirmed' || r.status === 'pending' || r.status === 'retrying'),
    )
    .reduce((sum, r) => sum + r.amountMb, 0);

  if (redeemedToday + amountMb > plan.dailyRedemptionLimitMb) {
    throw new EngineError(
      'DAILY_LIMIT_EXCEEDED',
      `Daily redemption limit is ${plan.dailyRedemptionLimitMb} MB for this plan.`,
    );
  }

  // Reserve FIFO credits
  const fifo = getSimCredits(world, sim.simId, sim.today);
  const available = fifo.reduce((sum, c) => sum + c.remainingMb, 0);
  if (available < amountMb) {
    throw new EngineError('NOT_ENOUGH_DATA', `Only ${available} MB available in this SIM wallet.`);
  }

  let left = amountMb;
  const slices: RedemptionSlice[] = [];
  for (const lot of fifo) {
    if (left <= 0) break;
    const take = Math.min(lot.remainingMb, left);
    lot.remainingMb -= take;
    slices.push({ txId: lot.txId, amountMb: take });
    left -= take;
  }

  const redemption: RedemptionRecord = {
    txId,
    simId: sim.simId,
    ownerId: sim.ownerId,
    amountMb,
    status: 'pending',
    attempts: 0,
    maxAttempts: 3,
    slices,
    createdAtDate: sim.today,
  };
  world.redemptions.unshift(redemption);

  appendLedgerUnique(world, {
    txId: `pnd-${txId}`,
    simId: sim.simId,
    ownerId: sim.ownerId,
    eventType: 'debit_pending',
    eventDate: sim.today,
    amountMb,
    sourceLabel: 'system_rule',
    note: options?.offline ? 'Queued offline (awaiting operator confirmation)' : 'Pending operator confirmation',
  });

  if (options?.offline) {
    redemption.lastError = 'Device offline — queued until connectivity returns.';
    appendAudit(world, 'subscriber', actorId, 'redemption_queued_offline', txId, sim.today, `Queued ${amountMb} MB`);
    return redemption;
  }

  const prevMode = world.operator.getFaultMode();
  if (options?.faultOverride) world.operator.setFaultMode(options.faultOverride);
  try {
    return attemptOperatorConfirm(world, redemption, sim.today);
  } finally {
    world.operator.setFaultMode(prevMode);
  }
}

export function attemptOperatorConfirm(
  world: WalletWorld,
  redemption: RedemptionRecord,
  date: string,
): RedemptionRecord {
  if (redemption.status === 'confirmed' || redemption.status === 'failed_refunded') {
    return redemption;
  }

  redemption.attempts += 1;
  const resp = world.operator.confirmRedemption({
    txId: redemption.txId,
    simId: redemption.simId,
    amountMb: redemption.amountMb,
  });

  if (resp.status === 'confirmed' || resp.status === 'duplicate_ack') {
    redemption.status = 'confirmed';
    redemption.operatorAckId = resp.operatorAckId;
    redemption.lastError = undefined;
    appendLedgerUnique(world, {
      txId: `cfm-${redemption.txId}`,
      simId: redemption.simId,
      ownerId: redemption.ownerId,
      eventType: 'debit_confirmed',
      eventDate: date,
      amountMb: redemption.amountMb,
      sourceLabel: 'operator_record',
      note:
        resp.status === 'duplicate_ack'
          ? `Confirmed (duplicate reply ignored idempotently: ${resp.operatorAckId})`
          : `Confirmed by operator (${resp.operatorAckId})`,
    });
    return redemption;
  }

  redemption.lastError = resp.errorMessage || 'Operator confirmation failed.';
  if (redemption.attempts >= redemption.maxAttempts) {
    redemption.status = 'failed_refunded';
    refundSlices(world, redemption, date);
  } else {
    redemption.status = 'retrying';
  }
  return redemption;
}

/** Operator console: retry failed/retrying redemption or force refund to wallet. */
export function operatorRetryRedemption(
  world: WalletWorld,
  actorRole: UserRole,
  actorId: string,
  txId: string,
  forceSuccess = false,
): RedemptionRecord {
  if (actorRole !== 'operator') {
    throw new EngineError('FORBIDDEN_ROLE', 'Only operator role can retry or reconcile transactions.');
  }
  const rec = world.redemptions.find((r) => r.txId === txId);
  if (!rec) throw new EngineError('NOT_FOUND', `Transaction ${txId} not found.`);

  const prevMode = world.operator.getFaultMode();
  if (forceSuccess) world.operator.setFaultMode('ok');
  try {
    const out = attemptOperatorConfirm(world, rec, rec.createdAtDate);
    appendAudit(world, actorRole, actorId, 'operator_retry', txId, rec.createdAtDate, `Status -> ${out.status}`);
    return out;
  } finally {
    world.operator.setFaultMode(prevMode);
  }
}

export function operatorRefundRedemption(
  world: WalletWorld,
  actorRole: UserRole,
  actorId: string,
  txId: string,
): RedemptionRecord {
  if (actorRole !== 'operator') {
    throw new EngineError('FORBIDDEN_ROLE', 'Only operator role can refund failed transactions.');
  }
  const rec = world.redemptions.find((r) => r.txId === txId);
  if (!rec) throw new EngineError('NOT_FOUND', `Transaction ${txId} not found.`);
  if (rec.status === 'confirmed' || rec.status === 'failed_refunded') return rec;

  rec.status = 'failed_refunded';
  rec.lastError = 'Manually returned to wallet by operator.';
  refundSlices(world, rec, rec.createdAtDate);
  appendAudit(world, actorRole, actorId, 'operator_refund', txId, rec.createdAtDate, `Returned ${rec.amountMb} MB`);
  return rec;
}

export function operatorUpdatePlanRule(
  world: WalletWorld,
  actorRole: UserRole,
  actorId: string,
  planId: string,
  patch: Partial<Pick<PlanRule, 'capMb' | 'validityDays' | 'dailyRedemptionLimitMb' | 'offPeakStart' | 'offPeakEnd' | 'isEligible'>>,
): PlanRule {
  if (actorRole !== 'operator') {
    throw new EngineError('FORBIDDEN_ROLE', 'Only operator role can modify plan rules.');
  }
  const plan = getPlan(world, planId);
  if (plan.isUnlimited && patch.isEligible) {
    throw new EngineError('UNLIMITED_INELIGIBLE', 'Unlimited plans cannot be marked eligible for rollover.');
  }
  Object.assign(plan, patch);
  appendAudit(world, actorRole, actorId, 'update_plan_rule', planId, '2026-12-29', `Updated cap=${plan.capMb} MB, validity=${plan.validityDays}d`);
  return plan;
}

export function applySimLifecycle(
  world: WalletWorld,
  actorId: string,
  simId: string,
  action: 'change_plan_unlimited' | 'change_plan_fixed' | 'number_change' | 'reverify' | 'port_out' | 'toggle_missing_link' | 'enrol',
): SimAccount {
  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('FORBIDDEN', 'SIM does not belong to this subscriber.');

  switch (action) {
    case 'enrol':
      if (!getPlan(world, sim.planId).isEligible) {
        throw new EngineError('INELIGIBLE_PLAN', 'Unlimited plans cannot be enrolled.');
      }
      sim.enrolled = true;
      break;
    case 'change_plan_unlimited':
      sim.planId = 'unlimited-plan';
      sim.enrolled = false;
      break;
    case 'change_plan_fixed':
      sim.planId = 'fixed-2gb';
      sim.enrolled = true;
      break;
    case 'number_change':
      sim.maskedMsisdn = '•••• 8891';
      sim.operatorLinkStatus = 'reverify_required';
      break;
    case 'reverify':
      sim.operatorLinkStatus = 'linked';
      break;
    case 'port_out':
      sim.operatorLinkStatus = 'ported_locked';
      break;
    case 'toggle_missing_link':
      sim.operatorLinkStatus = sim.operatorLinkStatus === 'missing' ? 'linked' : 'missing';
      break;
  }

  appendAudit(world, 'subscriber', actorId, action, simId, sim.today, `Lifecycle -> ${sim.operatorLinkStatus} (${sim.planId})`);
  return sim;
}

/** Switch a SIM to any configured plan (applies new rules going forward). */
export function switchSimPlan(
  world: WalletWorld,
  actorId: string,
  simId: string,
  planId: string,
): SimAccount {
  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('FORBIDDEN', 'SIM does not belong to this subscriber.');
  const plan = getPlan(world, planId);
  sim.planId = plan.planId;
  sim.enrolled = plan.isEligible && !plan.isUnlimited;
  appendAudit(
    world,
    'subscriber',
    actorId,
    'switch_plan',
    simId,
    sim.today,
    `Switched plan to ${plan.label} (eligible=${plan.isEligible})`,
  );
  return sim;
}

/**
 * Issue either:
 *  - `data_voucher`: converts eligible saved MB (FIFO debit via OperatorAdapter) into a single-use voucher code.
 *  - `partner_perk_estimate`: Phase-0 fallback when operator link is missing; creates an illustrative
 *    non-cash partner perk ticket WITHOUT transferring any cellular data or assigning currency value.
 */
export function issueDataVoucher(
  world: WalletWorld,
  actorId: string,
  simId: string,
  amountMb: number,
  options?: { txId?: string },
): VoucherRecord {
  if (!Number.isInteger(amountMb) || amountMb <= 0) {
    throw new EngineError('INVALID_AMOUNT', 'Voucher amount must be a positive whole MB integer.');
  }
  const sim = world.sims.find((s) => s.simId === simId && s.ownerId === actorId);
  if (!sim) throw new EngineError('FORBIDDEN', 'SIM does not belong to this subscriber.');
  const plan = getPlan(world, sim.planId);

  if (plan.isUnlimited || !plan.isEligible) {
    throw new EngineError('INELIGIBLE_PLAN', 'Unlimited plans cannot generate data vouchers or perk tickets.');
  }

  const txId = options?.txId ?? nextTx('vch');
  const existing = world.vouchers.find((v) => v.txId === txId);
  if (existing) return existing;

  const code = `DT-${txId.slice(-6).toUpperCase()}`;

  if (sim.operatorLinkStatus === 'missing') {
    const voucher: VoucherRecord = {
      code,
      txId,
      simId: sim.simId,
      ownerId: sim.ownerId,
      kind: 'partner_perk_estimate',
      amountMb,
      status: 'issued',
      note: 'Simulated partner perk ticket from estimated unused MB (no cellular data transferred, no rupee value).',
      createdDate: sim.today,
    };
    world.vouchers.unshift(voucher);
    appendAudit(world, 'subscriber', actorId, 'issue_partner_perk', txId, sim.today, `Estimate perk ticket ${code} (${amountMb} MB)`);
    return voucher;
  }

  // Linked operator: reserve & confirm FIFO debit via OperatorAdapter
  const redemption = requestRedemption(world, actorId, simId, amountMb, {
    txId,
    faultOverride: 'ok',
  });
  if (redemption.status !== 'confirmed') {
    throw new EngineError('VOUCHER_FAILED', 'Operator did not confirm voucher debit.');
  }

  const voucher: VoucherRecord = {
    code,
    txId: redemption.txId,
    simId: sim.simId,
    ownerId: sim.ownerId,
    kind: 'data_voucher',
    amountMb,
    status: 'issued',
    note: `Single-use data voucher backed by confirmed operator debit (${redemption.operatorAckId}).`,
    createdDate: sim.today,
  };
  world.vouchers.unshift(voucher);
  appendAudit(world, 'subscriber', actorId, 'issue_data_voucher', txId, sim.today, `Issued voucher ${code} (${amountMb} MB)`);
  return voucher;
}

export function getReconciliationReport(world: WalletWorld) {
  const ledgerConfirmedMb = world.redemptions
    .filter((r) => r.status === 'confirmed')
    .reduce((sum, r) => sum + r.amountMb, 0);
  const operatorConfirmedMb = world.operator.getOperatorRedeemedTotalMb();
  const matched = ledgerConfirmedMb === operatorConfirmedMb;
  const savedTotalMb = world.ledger
    .filter((l) => l.eventType === 'credit_saved')
    .reduce((sum, l) => sum + l.amountMb, 0);
  const expiredTotalMb = world.ledger
    .filter((l) => l.eventType === 'credit_expired')
    .reduce((sum, l) => sum + l.amountMb, 0);
  const failedCount = world.redemptions.filter(
    (r) => r.status === 'retrying' || r.status === 'pending' || r.status === 'failed_refunded',
  ).length;

  return {
    ledgerConfirmedMb,
    operatorConfirmedMb,
    differenceMb: ledgerConfirmedMb - operatorConfirmedMb,
    matched,
    savedTotalMb,
    expiredTotalMb,
    failedCount,
  };
}

export function getDaysLeft(expiresAt: string, today: string): number {
  return Math.max(0, diffDays(today, expiresAt));
}

export function createDemoWorld(ownerId = 'demo-subscriber-1', today = '2026-12-29'): WalletWorld {
  const operator = new MockOperatorAdapter();
  const sim1: SimAccount = {
    simId: 'sim-1',
    ownerId,
    slotLabel: 'SIM 1',
    maskedMsisdn: '•••• 4102',
    planId: 'fixed-2gb',
    enrolled: true,
    operatorLinkStatus: 'linked',
    signupDate: addDays(today, -28),
    today,
    operatorUsedTodayMb: 1228,
    deviceEstimateTodayMb: 1280,
    settledDates: [addDays(today, -28), addDays(today, -14), addDays(today, -2), addDays(today, -1)],
    frozenDates: [addDays(today, -10)],
    monthlyFreezeLimit: 3,
    streakDays: 4, // 1 more day saving >= 500 MB triggers the 5-day +20% streak bonus!
  };

  const sim2: SimAccount = {
    simId: 'sim-2',
    ownerId,
    slotLabel: 'SIM 2',
    maskedMsisdn: '•••• 7734',
    planId: 'unlimited-plan',
    enrolled: false,
    operatorLinkStatus: 'linked',
    signupDate: addDays(today, -10),
    today,
    operatorUsedTodayMb: 2800,
    deviceEstimateTodayMb: 2850,
    settledDates: [],
    frozenDates: [],
    monthlyFreezeLimit: 3,
    streakDays: 0,
  };

  const credits: CreditLot[] = [
    {
      txId: `crd-sim-1-${addDays(today, -28)}`,
      simId: 'sim-1',
      ownerId,
      sourceDate: addDays(today, -28),
      originalMb: 800,
      remainingMb: 800,
      expiresAt: addDays(today, 2), // Amber warning <= 3d
    },
    {
      txId: `crd-sim-1-${addDays(today, -14)}`,
      simId: 'sim-1',
      ownerId,
      sourceDate: addDays(today, -14),
      originalMb: 900,
      remainingMb: 900,
      expiresAt: addDays(today, 16),
    },
    {
      txId: `crd-sim-1-${addDays(today, -2)}`,
      simId: 'sim-1',
      ownerId,
      sourceDate: addDays(today, -2),
      originalMb: 1000,
      remainingMb: 1000,
      expiresAt: addDays(today, 28),
    },
    {
      txId: `crd-sim-1-${addDays(today, -1)}`,
      simId: 'sim-1',
      ownerId,
      sourceDate: addDays(today, -1),
      originalMb: 1200,
      remainingMb: 1200,
      expiresAt: addDays(today, 29),
    },
  ];

  // Seed one confirmed + one retrying redemption so Operator Console is immediately meaningful!
  operator.seedConfirmedRecord('deb-seed-01', 'sim-1', 320);

  const redemptions: RedemptionRecord[] = [
    {
      txId: 'deb-seed-01',
      simId: 'sim-1',
      ownerId,
      amountMb: 320,
      status: 'confirmed',
      attempts: 1,
      maxAttempts: 3,
      slices: [{ txId: credits[0].txId, amountMb: 320 }],
      operatorAckId: 'ack-seed-01',
      createdAtDate: addDays(today, -4),
    },
    {
      txId: 'deb-seed-02',
      simId: 'sim-1',
      ownerId,
      amountMb: 250,
      status: 'retrying',
      attempts: 1,
      maxAttempts: 3,
      slices: [{ txId: credits[0].txId, amountMb: 250 }],
      lastError: 'Operator API timed out before confirming (sample record).',
      createdAtDate: addDays(today, -1),
    },
  ];

  const ledger: WalletLedgerRow[] = [
    {
      txId: credits[3].txId,
      simId: 'sim-1',
      ownerId,
      eventType: 'credit_saved',
      eventDate: addDays(today, -1),
      amountMb: 1200,
      sourceLabel: 'operator_record',
      note: 'Banked unused operator allowance',
    },
    {
      txId: 'pnd-deb-seed-02',
      simId: 'sim-1',
      ownerId,
      eventType: 'debit_pending',
      eventDate: addDays(today, -1),
      amountMb: 250,
      sourceLabel: 'system_rule',
      note: 'Awaiting operator retry (sample)',
    },
    {
      txId: 'cfm-deb-seed-01',
      simId: 'sim-1',
      ownerId,
      eventType: 'debit_confirmed',
      eventDate: addDays(today, -4),
      amountMb: 320,
      sourceLabel: 'operator_record',
      note: 'Confirmed by operator (ack-seed-01)',
    },
    {
      txId: 'exp-seed-01',
      simId: 'sim-1',
      ownerId,
      eventType: 'credit_expired',
      eventDate: addDays(today, -8),
      amountMb: 240,
      sourceLabel: 'system_rule',
      note: 'Expired after 30 days (sample)',
    },
    {
      txId: credits[0].txId,
      simId: 'sim-1',
      ownerId,
      eventType: 'credit_saved',
      eventDate: addDays(today, -28),
      amountMb: 800,
      sourceLabel: 'operator_record',
      note: 'Expiring within 3 days (sample)',
    },
  ];

  return {
    plans: DEFAULT_PLANS.map((p) => ({ ...p })),
    sims: [sim1, sim2],
    credits,
    redemptions,
    vouchers: [
      {
        code: 'DT-SEED01',
        txId: 'vch-seed-01',
        simId: 'sim-1',
        ownerId,
        kind: 'data_voucher',
        amountMb: 200,
        status: 'issued',
        note: 'Sample single-use data voucher (no rupee value assigned).',
        createdDate: addDays(today, -3),
      },
    ],
    ledger,
    auditLog: [
      {
        id: 'aud-seed-1',
        actorRole: 'operator',
        actorId: 'ops-1',
        action: 'plan_rule_verified',
        targetId: 'fixed-2gb',
        date: addDays(today, -2),
        summary: 'Sample plan rule initialized (10,240 MB cap, 30 days).',
      },
      {
        id: 'aud-seed-2',
        actorRole: 'subscriber',
        actorId: ownerId,
        action: 'sim_enrolled',
        targetId: 'sim-1',
        date: addDays(today, -28),
        summary: 'SIM 1 enrolled after informed consent (sample).',
      },
    ],
    tickets: [
      {
        id: 'TKT-104',
        simId: 'sim-1',
        ownerId,
        txId: 'deb-seed-02',
        subject: 'Redemption pending after timeout — 250 MB',
        status: 'investigating',
        createdDate: addDays(today, -1),
      },
      {
        id: 'TKT-103',
        simId: 'sim-2',
        ownerId,
        subject: 'Why is SIM 2 not eligible for rollover?',
        status: 'resolved',
        createdDate: addDays(today, -6),
      },
    ],
    teamPool: [
      { memberId: 'tm-1', label: 'Field-01', role: 'Sales (low usage)', dailyQuotaMb: 2048, usedTodayMb: 640, contributedMb: 1408, receivedMb: 0 },
      { memberId: 'tm-2', label: 'Field-02', role: 'Office / Wi-Fi', dailyQuotaMb: 2048, usedTodayMb: 420, contributedMb: 1628, receivedMb: 0 },
      { memberId: 'tm-3', label: 'Field-03', role: 'Delivery rider', dailyQuotaMb: 2048, usedTodayMb: 1960, contributedMb: 0, receivedMb: 250 },
      { memberId: 'tm-4', label: 'Field-04', role: 'On-site engineer', dailyQuotaMb: 2048, usedTodayMb: 2010, contributedMb: 0, receivedMb: 0 },
    ],
    teamPoolReserveMb: 2786, // 1408 + 1628 - 250 sample shared corporate pool
    pilotRequests: [],
    rateBuckets: new Map(),
    operator,
  };
}
