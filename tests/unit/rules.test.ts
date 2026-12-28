import { describe, expect, it } from 'vitest';
import {
  advanceDemoDay,
  buildSnapshot,
  computeForecast,
  createFreshStore,
  createSeededDemoStore,
  DEFAULT_ACTIVITY_INPUT,
  estimateDailyActivityMb,
  RuleError,
  settlePendingDays,
  spendData,
} from '../../src/lib/rules';
import { buildStatementCsv, csvEscape, getIstToday } from '../../src/lib/format';
import { DAILY_QUOTA_MB, WALLET_CAP_MB } from '../../src/lib/constants';

describe('DataTank rules engine (whole MB, Asia/Kolkata)', () => {
  it('settles a day only once (idempotent double settlement)', () => {
    const store = createFreshStore('u1', '2026-12-01', true);
    store.dailyUsage.set('2026-12-01', { usage_date: '2026-12-01', used_mb: 1048, settled: false });
    store.demoToday = '2026-12-02';

    const first = settlePendingDays(store, '2026-12-02');
    const second = settlePendingDays(store, '2026-12-02');

    expect(first.credited_mb).toBe(1000);
    expect(second.credited_mb).toBe(0);
    expect(second.settled_days).toBe(0);
    expect(store.credits).toHaveLength(1);
    expect(store.ledger.filter((l) => l.event_type === 'saved')).toHaveLength(1);
  });

  it('expires credits strictly after 30 days and logs expiry in ledger', () => {
    const store = createFreshStore('u1', '2026-12-01', true);
    store.dailyUsage.set('2026-12-01', { usage_date: '2026-12-01', used_mb: 1048, settled: false });
    // Mark Dec 02..Dec 30 as fully used so only Dec 01's 1,000 MB credit is tracked
    for (let day = 2; day <= 30; day++) {
      const iso = `2026-12-${String(day).padStart(2, '0')}`;
      store.dailyUsage.set(iso, { usage_date: iso, used_mb: DAILY_QUOTA_MB, settled: false });
    }

    // Day 30 (2026-12-30): expires_at is 2026-12-31, so still live!
    store.demoToday = '2026-12-30';
    settlePendingDays(store, '2026-12-30');
    expect(buildSnapshot(store, '2026-12-30').saved_mb).toBe(1000);

    // Day 31 (2026-12-31): credit expires!
    advanceDemoDay(store, '2026-12-31');
    const snap = buildSnapshot(store, '2026-12-31');
    expect(snap.credits).toHaveLength(0);
    expect(snap.ledger.some((l) => l.event_type === 'expired' && l.amount_mb === 1000)).toBe(true);
  });

  it('enforces 10,240 MB wallet cap across sequential days', () => {
    const store = createFreshStore('u1', '2026-12-01', true);
    // 6 missed days from signup (0 used each -> 6 * 2048 = 12288 MB unused)
    store.demoToday = '2026-12-07';

    settlePendingDays(store, '2026-12-07');
    const snap = buildSnapshot(store, '2026-12-07');
    expect(snap.saved_mb).toBe(WALLET_CAP_MB);
    expect(snap.credits.reduce((s, c) => s + c.remaining_mb, 0)).toBe(WALLET_CAP_MB);
  });

  it('treats missed days as 0 used starting ONLY from signup_date', () => {
    const store = createFreshStore('u1', '2026-12-10', true);
    store.demoToday = '2026-12-13'; // 3 missed days: 10, 11, 12

    const result = settlePendingDays(store, '2026-12-13');
    expect(result.settled_days).toBe(3);
    expect(result.credited_mb).toBe(3 * DAILY_QUOTA_MB);
    expect(store.credits.every((c) => c.source_date >= '2026-12-10')).toBe(true);
  });

  it('spends today quota first, then saved credits earliest expiry first', () => {
    const store = createSeededDemoStore('demo', '2026-12-28');
    // Today used = 1228 MB -> 820 MB left in today's quota
    // Credits ordered by expiry: 800 MB (+2d), 900 MB (+18d), 1000 MB (+28d), 1200 MB (+29d)
    const { breakdown } = spendData(store, 2000, '2026-12-28');

    expect(breakdown.from_quota_mb).toBe(820);
    expect(breakdown.from_saved_mb).toBe(1180);

    // 800 MB drained completely from oldest credit, 380 MB from second credit (900 - 380 = 520)
    const c1 = store.credits.find((c) => c.id === 1)!;
    const c2 = store.credits.find((c) => c.id === 2)!;
    const c3 = store.credits.find((c) => c.id === 3)!;
    expect(c1.remaining_mb).toBe(0);
    expect(c2.remaining_mb).toBe(520);
    expect(c3.remaining_mb).toBe(1000);
  });

  it('prevents negative balances and rejects insufficient or auto-use-disabled spends atomically', () => {
    const store = createFreshStore('u1', '2026-12-01', true);
    store.dailyUsage.set('2026-12-01', { usage_date: '2026-12-01', used_mb: 1548, settled: false });
    store.demoToday = '2026-12-02';
    settlePendingDays(store, '2026-12-02'); // 500 MB saved
    store.dailyUsage.set('2026-12-02', { usage_date: '2026-12-02', used_mb: DAILY_QUOTA_MB, settled: false });

    // First spend 300 succeeds, second spend 300 must fail cleanly without draining the remaining 200
    spendData(store, 300, '2026-12-02');
    expect(() => spendData(store, 300, '2026-12-02')).toThrow(RuleError);
    expect(buildSnapshot(store, '2026-12-02').saved_mb).toBe(200);

    // Turning off auto-use blocks spending saved credits
    store.autoUseSaved = false;
    expect(() => spendData(store, 100, '2026-12-02')).toThrow('Turn on auto-use');
    expect(buildSnapshot(store, '2026-12-02').saved_mb).toBe(200);
  });

  it('restricts advanceDemoDay to demo accounts only', () => {
    const realUser = createFreshStore('real', '2026-12-28', false);
    expect(() => advanceDemoDay(realUser, '2026-12-28')).toThrow('demo accounts');
  });

  it('computes 7-day forecast with plain arithmetic and counts expiring credits', () => {
    const store = createSeededDemoStore('demo', '2026-12-28');
    const forecast = computeForecast(buildSnapshot(store, '2026-12-28'));

    expect(forecast.days_considered).toBe(7);
    // (1320 + 1100 + 1480 + 920 + 1260 + 1048 + 848) / 7 = 7976 / 7 ≈ 1139
    expect(forecast.avg_daily_used_mb).toBe(1139);
    expect(forecast.expected_daily_saving_mb).toBe(DAILY_QUOTA_MB - 1139);
    expect(forecast.expected_7day_saving_mb).toBe((DAILY_QUOTA_MB - 1139) * 7);
    expect(forecast.expiring_within_3d_mb).toBe(800);
    expect(forecast.expiring_within_7d_mb).toBe(800);
  });

  it('escapes CSV formulas safely and formats Asia/Kolkata day boundary', () => {
    expect(csvEscape('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(csvEscape('hello, "world"')).toBe('"hello, ""world"""');
    const csv = buildStatementCsv([
      { event_date: '2026-12-28', event_type: 'saved', amount_mb: 800, note: '+test' },
    ]);
    expect(csv).toContain("'+test");
    // 2026-12-28T20:00:00Z is 2026-12-29 01:30 IST
    expect(getIstToday(new Date('2026-12-28T20:00:00Z'))).toBe('2026-12-29');
  });

  it('estimates daily activity usage with safety buffer and caps 30-day projection', () => {
    const zero = estimateDailyActivityMb({
      videoHdHours: 0,
      socialHours: 0,
      videoCallsHours: 0,
      musicHours: 0,
      browsingHours: 0,
      navigationHours: 0,
      emailsCount: 0,
      downloadsCount: 0,
      bufferPct: 10,
    });
    expect(zero.estimatedDailyMb).toBe(0);
    expect(zero.surplusMb).toBe(DAILY_QUOTA_MB);
    expect(zero.projected30dTankMb).toBe(WALLET_CAP_MB);

    const sample = estimateDailyActivityMb(DEFAULT_ACTIVITY_INPUT);
    expect(sample.baseMb).toBe(1028); // 450 + 150 + 175 + 60 + 60 + 12.5 + 20 + 100 = 1027.5 -> 1028
    expect(sample.bufferMb).toBe(103); // 10% of 1028 rounded
    expect(sample.estimatedDailyMb).toBe(1131);
    expect(sample.surplusMb).toBe(DAILY_QUOTA_MB - 1131);
  });
});
