import { describe, expect, it } from 'vitest';
import {
  advanceSimDay,
  applySimLifecycle,
  checkRateLimit,
  createDemoWorld,
  EngineError,
  getReconciliationReport,
  getSimBalanceMb,
  issueDataVoucher,
  operatorRefundRedemption,
  operatorRetryRedemption,
  operatorUpdatePlanRule,
  redeemPerkItem,
  requestRedemption,
  settleSimDay,
  switchSimPlan,
  toggleDataFreeze,
  transferFromTeamPool,
} from '../../src/lib/walletEngine';

describe('DataTank B2B wallet engine & MockOperatorAdapter', () => {
  it('blocks double credits with unique tx_id idempotency', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    const sim = world.sims[0];
    sim.settledDates = [];
    const first = settleSimDay(world, sim, '2026-12-29');
    const second = settleSimDay(world, sim, '2026-12-29');

    expect(first).toBe(820);
    expect(second).toBe(0);
    expect(world.credits.filter((c) => c.txId === `crd-${sim.simId}-2026-12-29`)).toHaveLength(1);
  });

  it('excludes unlimited plans and enforces cap (10,240 MB) and 30-day expiry', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    const sim2 = world.sims[1]; // unlimited-plan
    expect(settleSimDay(world, sim2, '2026-12-29')).toBe(0);
    expect(() =>
      requestRedemption(world, 'user-a', sim2.simId, 100),
    ).toThrow(EngineError);

    // Enforce cap on SIM 1
    const sim1 = world.sims[0];
    const plan = world.plans.find((p) => p.planId === sim1.planId)!;
    plan.capMb = 4200; // current = 3900, room = 300
    sim1.operatorUsedTodayMb = 0;
    const credited = settleSimDay(world, sim1, '2026-12-29');
    expect(credited).toBe(300);

    // Advance 3 days -> 800 MB credit from -28d (expires in 2d) expires!
    advanceSimDay(world, 'user-a', 'sim-1');
    const res = advanceSimDay(world, 'user-a', 'sim-1');
    expect(res.expiredMb).toBe(800);
  });

  it('handles pending -> retry -> refund and duplicate operator reply idempotently', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    const startBal = getSimBalanceMb(world, 'sim-1', '2026-12-29');

    // Failure retries up to 3 attempts, then refunds exact MB back to wallet
    const failed = requestRedemption(world, 'user-a', 'sim-1', 400, {
      txId: 'deb-fail-1',
      faultOverride: 'fail',
    });
    expect(failed.status).toBe('retrying');
    expect(getSimBalanceMb(world, 'sim-1', '2026-12-29')).toBe(startBal - 400);

    world.operator.setFaultMode('fail');
    operatorRetryRedemption(world, 'operator', 'ops-1', 'deb-fail-1');
    const exhausted = operatorRetryRedemption(world, 'operator', 'ops-1', 'deb-fail-1');
    expect(exhausted.status).toBe('failed_refunded');
    expect(getSimBalanceMb(world, 'sim-1', '2026-12-29')).toBe(startBal);

    // Duplicate ack confirms idempotently with no double debit
    const dup1 = requestRedemption(world, 'user-a', 'sim-1', 300, {
      txId: 'deb-dup-1',
      faultOverride: 'duplicate',
    });
    const dup2 = requestRedemption(world, 'user-a', 'sim-1', 300, {
      txId: 'deb-dup-1',
      faultOverride: 'duplicate',
    });
    expect(dup1.status).toBe('confirmed');
    expect(dup2.txId).toBe('deb-dup-1');
    expect(getSimBalanceMb(world, 'sim-1', '2026-12-29')).toBe(startBal - 300);
  });

  it('queues redemption offline and reconciles operator vs ledger totals', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    const queued = requestRedemption(world, 'user-a', 'sim-1', 200, {
      txId: 'deb-off-1',
      offline: true,
    });
    expect(queued.status).toBe('pending');
    expect(getReconciliationReport(world).matched).toBe(true);

    operatorRetryRedemption(world, 'operator', 'ops-1', 'deb-off-1', true);
    expect(queued.status).toBe('confirmed');
    expect(getReconciliationReport(world).matched).toBe(true);
  });

  it('enforces subscriber vs operator role separation and cross-user SIM ownership', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    expect(() =>
      requestRedemption(world, 'user-b', 'sim-1', 100),
    ).toThrow('own enrolled SIM');
    expect(() =>
      operatorUpdatePlanRule(world, 'subscriber', 'user-a', 'fixed-2gb', { capMb: 99999 }),
    ).toThrow('Only operator role');
    expect(() =>
      operatorRefundRedemption(world, 'subscriber', 'user-a', 'deb-seed-02'),
    ).toThrow('Only operator role');
    expect(() =>
      operatorUpdatePlanRule(world, 'operator', 'ops-1', 'unlimited-plan', { isEligible: true }),
    ).toThrow('Unlimited plans cannot be marked eligible');
  });

  it('handles missing link, number change reverification, porting lock, and rate limiting', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    applySimLifecycle(world, 'user-a', 'sim-1', 'toggle_missing_link');
    expect(() => requestRedemption(world, 'user-a', 'sim-1', 100)).toThrow('unavailable');

    applySimLifecycle(world, 'user-a', 'sim-1', 'number_change');
    expect(() => requestRedemption(world, 'user-a', 'sim-1', 100)).toThrow('Reverify');

    applySimLifecycle(world, 'user-a', 'sim-1', 'port_out');
    expect(() => requestRedemption(world, 'user-a', 'sim-1', 100)).toThrow('Porting');

    // Rate limit 3 requests per window
    checkRateLimit(world, 'pilot:test@op.test', 3, 60_000, 1000);
    checkRateLimit(world, 'pilot:test@op.test', 3, 60_000, 1001);
    checkRateLimit(world, 'pilot:test@op.test', 3, 60_000, 1002);
    expect(() => checkRateLimit(world, 'pilot:test@op.test', 3, 60_000, 1003)).toThrow('Too many');
  });

  it('supports 3.0 GB/day plan preset and issues data vouchers vs Phase-0 partner perks', () => {
    const world = createDemoWorld('user-a', '2026-12-29');
    expect(world.plans.some((p) => p.planId === 'fixed-3gb' && p.dailyQuotaMb === 3072)).toBe(true);

    switchSimPlan(world, 'user-a', 'sim-1', 'fixed-3gb');
    const sim = world.sims[0];
    sim.settledDates = [];
    sim.operatorUsedTodayMb = 1072;
    expect(settleSimDay(world, sim, '2026-12-29')).toBe(2000);

    // Linked carrier: deducts FIFO MB and issues confirmed data voucher
    const before = getSimBalanceMb(world, 'sim-1', '2026-12-29');
    const v1 = issueDataVoucher(world, 'user-a', 'sim-1', 250, { txId: 'vch-test-1' });
    expect(v1.kind).toBe('data_voucher');
    expect(getSimBalanceMb(world, 'sim-1', '2026-12-29')).toBe(before - 250);

    // Missing carrier link: issues non-cash partner perk ticket WITHOUT deducting MB
    applySimLifecycle(world, 'user-a', 'sim-1', 'toggle_missing_link');
    const afterLinked = getSimBalanceMb(world, 'sim-1', '2026-12-29');
    const v2 = issueDataVoucher(world, 'user-a', 'sim-1', 300, { txId: 'vch-perk-1' });
    expect(v2.kind).toBe('partner_perk_estimate');
    expect(getSimBalanceMb(world, 'sim-1', '2026-12-29')).toBe(afterLinked);

    // Unlimited plan cannot generate vouchers
    expect(() => issueDataVoucher(world, 'user-a', 'sim-2', 100)).toThrow('Unlimited');
  });

  it('supports Data Freeze limit, 5-day Savings Streak bonus, Perk Marketplace, and Team Pool allocation', () => {
    const world = createDemoWorld('user-a', '2026-12-29');

    // Data Freeze: freezes today (2nd day used out of 3 max), skips rollover on advance
    const freezeOn = toggleDataFreeze(world, 'user-a', 'sim-1');
    expect(freezeOn.frozen).toBe(true);
    expect(freezeOn.usedCount).toBe(2);
    const frozenAdv = advanceSimDay(world, 'user-a', 'sim-1');
    expect(frozenAdv.frozen).toBe(true);
    expect(frozenAdv.creditedMb).toBe(0);

    // Next day (not frozen) has 640 MB used -> saves 1,408 MB and hits 5/5 streak -> +20% bonus!
    const streakAdv = advanceSimDay(world, 'user-a', 'sim-1');
    expect(streakAdv.creditedMb).toBe(1408);
    expect(streakAdv.bonusMb).toBe(Math.round(1408 * 0.2));
    expect(world.sims[0].streakDays).toBe(0);

    // Perk Marketplace (Model A): linked carrier deducts FIFO MB
    const beforePerk = getSimBalanceMb(world, 'sim-1', world.sims[0].today);
    const perk = redeemPerkItem(world, 'user-a', 'sim-1', 'perk-delivery');
    expect(perk.amountMb).toBe(300);
    expect(getSimBalanceMb(world, 'sim-1', world.sims[0].today)).toBe(beforePerk - 300);

    // Team Data Pool (Model C): operator-only allocation
    expect(() => transferFromTeamPool(world, 'subscriber', 'user-a', 'tm-4', 250)).toThrow('Only operator role');
    const beforePool = world.teamPoolReserveMb;
    const updatedMember = transferFromTeamPool(world, 'operator', 'ops-1', 'tm-4', 500);
    expect(updatedMember.receivedMb).toBe(500);
    expect(world.teamPoolReserveMb).toBe(beforePool - 500);
  });
});
