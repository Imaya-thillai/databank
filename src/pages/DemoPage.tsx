import { useState } from 'react';
import { AlertTriangle, CalendarPlus, Download, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import { buildStatementCsv } from '../lib/format';
import type { FaultMode } from '../lib/operatorAdapter';
import {
  getDaysLeft,
  getPlan,
  getSimBalanceMb,
  getSimCredits,
  PERK_CATALOG,
  type WalletWorld,
} from '../lib/walletEngine';

interface DemoPageProps {
  world: WalletWorld;
  onRedeem: (simId: string, amountMb: number, opts: { offline: boolean; fault: FaultMode }) => void;
  onAdvanceDay: (simId: string) => void;
  onToggleFreeze: (simId: string) => void;
  onRedeemPerk: (simId: string, perkId: string) => void;
  onSwitchPlan: (simId: string, planId: string) => void;
  onIssueVoucher: (simId: string, amountMb: number) => void;
  onLifecycle: (
    simId: string,
    action: 'change_plan_unlimited' | 'change_plan_fixed' | 'number_change' | 'reverify' | 'port_out' | 'toggle_missing_link',
  ) => void;
  onCreateTicket: (simId: string, subject: string, txId?: string) => void;
  onReset: () => void;
}

const FAULTS: Array<{ mode: FaultMode; label: string }> = [
  { mode: 'ok', label: 'Normal' },
  { mode: 'fail', label: 'Fail' },
  { mode: 'timeout', label: 'Timeout' },
  { mode: 'duplicate', label: 'Duplicate reply' },
];

export function DemoPage({
  world,
  onRedeem,
  onAdvanceDay,
  onToggleFreeze,
  onRedeemPerk,
  onSwitchPlan,
  onIssueVoucher,
  onLifecycle,
  onCreateTicket,
  onReset,
}: DemoPageProps) {
  const [simId, setSimId] = useState<'sim-1' | 'sim-2'>('sim-1');
  const [amountMb, setAmountMb] = useState<number>(500);
  const [fault, setFault] = useState<FaultMode>('ok');
  const [offline, setOffline] = useState<boolean>(false);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [ticketSubject, setTicketSubject] = useState('');

  const sim = world.sims.find((s) => s.simId === simId) ?? world.sims[0];
  const plan = getPlan(world, sim.planId);
  const credits = getSimCredits(world, sim.simId, sim.today);
  const balanceMb = getSimBalanceMb(world, sim.simId, sim.today);
  const selectedCredit = credits.find((c) => c.txId === selectedTxId) ?? credits[0] ?? null;
  const ledgerRows = world.ledger.filter((l) => l.simId === sim.simId);
  const simVouchers = world.vouchers.filter((v) => v.simId === sim.simId);
  const isFrozenToday = sim.frozenDates.includes(sim.today);

  const exportCsv = () => {
    const csv = buildStatementCsv(
      ledgerRows.map((r) => ({
        event_date: r.eventDate,
        event_type: r.eventType,
        amount_mb: r.amountMb,
        note: `${r.txId} — ${r.note}`,
      })),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datatank-${sim.simId}-${sim.today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="panel-head">
        <div>
          <h1 className="page-h1">Subscriber Demo</h1>
          <p className="page-desc">
            Isolated sample wallet per SIM. Test dual-SIM eligibility, FIFO redemption, operator
            fault modes, offline queuing, and lifecycle rules.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="warn-pill">
            <AlertTriangle size={12} aria-hidden="true" /> Sample data
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" /> Reset demo
          </button>
        </div>
      </div>

      {/* SIM switcher */}
      <div className="panel" style={{ gap: 12 }}>
        <div className="panel-head">
          <div className="seg-group" role="tablist" aria-label="Select SIM">
            {world.sims.map((s) => (
              <button
                key={s.simId}
                type="button"
                role="tab"
                aria-selected={s.simId === sim.simId}
                className={`seg-btn ${s.simId === sim.simId ? 'active' : ''}`}
                onClick={() => {
                  setSimId(s.simId as 'sim-1' | 'sim-2');
                  setSelectedTxId(null);
                }}
              >
                {s.slotLabel} ({s.maskedMsisdn})
              </button>
            ))}
          </div>
          <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
            {sim.today} · {plan.label}
          </span>
        </div>

        {/* Status alerts */}
        {sim.operatorLinkStatus === 'missing' && (
          <div className="callout callout-warn">
            <span>
              <strong>Operator link unavailable.</strong> Showing device estimate only (
              <span className="mono">{sim.deviceEstimateTodayMb} MB</span>). Redemption is
              disabled until link restores.
            </span>
          </div>
        )}
        {sim.operatorLinkStatus === 'reverify_required' && (
          <div className="callout callout-warn">
            <span>
              <strong>Number changed ({sim.maskedMsisdn}).</strong> Reverify ownership before
              redeeming wallet data.
            </span>
            <button
              type="button"
              className="btn btn-warn btn-sm"
              onClick={() => onLifecycle(sim.simId, 'reverify')}
            >
              Reverify
            </button>
          </div>
        )}
        {sim.operatorLinkStatus === 'ported_locked' && (
          <div className="callout callout-warn">
            <span>
              <strong>SIM ported out.</strong> Zero MB transfers without an approved agreement
              between operators.
            </span>
          </div>
        )}
        {!plan.isEligible && (
          <div className="callout callout-warn">
            <span>
              <strong>Ineligible plan:</strong> unlimited plans do not accrue or redeem saved data.
            </span>
          </div>
        )}
      </div>

      {/* Main 2-column workspace */}
      <div className="grid-2 grid-asymmetric">
        {/* Left: Data Tank */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <div className="metric-label">Saved wallet balance</div>
              <div className="metric-val mono">{balanceMb.toLocaleString('en-IN')} MB</div>
            </div>
            <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
              / {plan.capMb.toLocaleString('en-IN')} MB cap
            </span>
          </div>

          <div className="tank-box" role="group" aria-label="SIM data tank layers">
            {credits.length === 0 ? (
              <div className="mono" style={{ margin: 'auto', fontSize: 12.5, color: 'var(--muted)' }}>
                No active credits
              </div>
            ) : (
              credits.map((lot, idx) => {
                const daysLeft = getDaysLeft(lot.expiresAt, sim.today);
                const expiring = daysLeft <= 3;
                const heightPct = Math.max(15, Math.round((lot.remainingMb / Math.max(1, plan.capMb)) * 180));
                return (
                  <button
                    key={lot.txId}
                    type="button"
                    className={`tank-layer-btn ${expiring ? 'amber' : idx % 2 === 0 ? 'deep' : 'teal'} ${
                      selectedCredit?.txId === lot.txId ? 'selected' : ''
                    }`}
                    style={{ height: `${Math.min(44, heightPct)}%` }}
                    onClick={() => setSelectedTxId(lot.txId)}
                  >
                    <span>{lot.remainingMb} MB</span>
                    <span>{expiring ? `Exp ${daysLeft}d` : lot.expiresAt}</span>
                  </button>
                );
              })
            )}
          </div>

          {selectedCredit && (
            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--accent)' }}>
                {selectedCredit.txId}
              </div>
              Saved {selectedCredit.sourceDate} · Original {selectedCredit.originalMb} MB · Expires{' '}
              <strong style={{ color: getDaysLeft(selectedCredit.expiresAt, sim.today) <= 3 ? 'var(--warn)' : 'var(--text)' }}>
                {selectedCredit.expiresAt} ({getDaysLeft(selectedCredit.expiresAt, sim.today)}d left)
              </strong>
            </div>
          )}

          <div style={{ fontSize: 12.5, color: 'var(--muted)', borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div>
              Operator used today: <strong className="mono">{sim.operatorUsedTodayMb} MB</strong>
            </div>
            <div>
              Device estimate: <span className="mono">{sim.deviceEstimateTodayMb} MB</span> (estimate
              only)
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <span>Savings streak (≥ 500 MB/day)</span>
              <span className="accent-pill mono">{sim.streakDays} / 5 days</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Data Freeze used</span>
              <span className={isFrozenToday ? 'warn-pill mono' : 'sim-pill mono'}>
                {sim.frozenDates.length} / {sim.monthlyFreezeLimit} days{isFrozenToday ? ' · Frozen' : ''}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Redemption, Fault Modes & Lifecycle */}
        <section className="panel" style={{ gap: 20 }}>
          <div className="panel-head">
            <h2 className="panel-title">Use data &amp; fault testing</h2>
            <button
              type="button"
              className={`btn btn-sm ${offline ? 'btn-warn' : 'btn-secondary'}`}
              onClick={() => setOffline((v) => !v)}
            >
              {offline ? <WifiOff size={14} /> : <Wifi size={14} />}
              {offline ? 'Offline (queued)' : 'Online'}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[100, 500, 1024].map((preset) => (
              <button
                key={preset}
                type="button"
                className={`seg-btn ${amountMb === preset ? 'active' : ''}`}
                style={{ border: '1px solid var(--border-strong)' }}
                onClick={() => setAmountMb(preset)}
              >
                {preset} MB
              </button>
            ))}
            <input
              type="number"
              className="input mono"
              style={{ width: 120, minHeight: 36 }}
              min={1}
              step={1}
              value={amountMb}
              onChange={(e) => setAmountMb(Math.max(1, Math.floor(Number(e.target.value) || 0)))}
              aria-label="Custom redemption MB"
            />
          </div>

          <div className="field">
            <span className="field-label">Mock operator API behavior (for testing)</span>
            <div className="seg-group">
              {FAULTS.map((f) => (
                <button
                  key={f.mode}
                  type="button"
                  className={`seg-btn ${fault === f.mode ? `active ${f.mode === 'fail' || f.mode === 'timeout' ? 'warn' : ''}` : ''}`}
                  onClick={() => setFault(f.mode)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onRedeem(sim.simId, amountMb, { offline, fault })}
            >
              Redeem {amountMb} MB
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onAdvanceDay(sim.simId)}
            >
              <CalendarPlus size={16} aria-hidden="true" />
              Advance day
            </button>
            <button
              type="button"
              className={`btn ${isFrozenToday ? 'btn-warn' : 'btn-secondary'}`}
              onClick={() => onToggleFreeze(sim.simId)}
            >
              {isFrozenToday ? 'Unfreeze today' : 'Data Freeze (pause)'}
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label className="field">
              <span className="field-label">Plan preset (1.5 / 2.0 / 3.0 GB/day or Unlimited)</span>
              <select
                className="select"
                value={sim.planId}
                onChange={(e) => onSwitchPlan(sim.simId, e.target.value)}
              >
                {world.plans.map((p) => (
                  <option key={p.planId} value={p.planId}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <span className="field-label" style={{ marginTop: 4 }}>Simulate SIM lifecycle edge cases</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onLifecycle(sim.simId, 'toggle_missing_link')}
              >
                {sim.operatorLinkStatus === 'missing' ? 'Restore link' : 'Missing link'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onLifecycle(sim.simId, 'number_change')}
              >
                Number change
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onLifecycle(sim.simId, 'port_out')}
              >
                Port out (0 MB)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onIssueVoucher(sim.simId, Math.min(amountMb, 500))}
              >
                {sim.operatorLinkStatus === 'missing'
                  ? 'Issue partner perk (est.)'
                  : 'Convert to voucher'}
              </button>
            </div>
          </div>

          {simVouchers.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="field-label">Issued vouchers &amp; Phase-0 perk tickets</span>
              {simVouchers.slice(0, 3).map((v) => (
                <div
                  key={v.txId}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <strong className="mono">{v.code}</strong> ·{' '}
                    <span className="mono">{v.amountMb} MB</span>
                    <div style={{ color: 'var(--muted)', fontSize: 11.5 }}>{v.note}</div>
                  </div>
                  <span className={v.kind === 'partner_perk_estimate' ? 'warn-pill' : 'accent-pill'}>
                    {v.kind === 'partner_perk_estimate' ? 'Perk estimate' : 'Data voucher'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Support Ticket quick raise */}
          <form
            style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ticketSubject.trim()) return;
              onCreateTicket(sim.simId, ticketSubject.trim(), selectedCredit?.txId);
              setTicketSubject('');
            }}
          >
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              placeholder="Raise support ticket (e.g. balance mismatch)"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              Submit ticket
            </button>
          </form>
        </section>
      </div>

      {/* Model A: Generic Partner Perk Marketplace (Zero brand logos, no rupee value) */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Data-to-Perk marketplace (Model A · sample)</h2>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
              Redeem expiring MB for generic non-cash partner perks — zero extra peak network load,
              no brand logos, and no rupee value assigned to raw MB.
            </div>
          </div>
          <span className="sim-pill">
            {sim.operatorLinkStatus === 'missing' ? 'Estimate-only mode' : 'Confirmed FIFO debit'}
          </span>
        </div>

        <div className="grid-4">
          {PERK_CATALOG.map((perk) => (
            <div
              key={perk.perkId}
              className="metric-box"
              style={{ justifyContent: 'space-between', gap: 12 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="sim-pill" style={{ width: 'fit-content' }}>{perk.category}</span>
                <strong className="display" style={{ fontSize: 15.5 }}>{perk.title}</strong>
                <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{perk.description}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                  {perk.costMb} MB
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!plan.isEligible}
                  onClick={() => onRedeemPerk(sim.simId, perk.perkId)}
                >
                  Unlock
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ledger history table */}
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Transaction ledger ({sim.slotLabel})</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </button>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Transaction ID</th>
                <th>Event</th>
                <th>Source</th>
                <th>Amount</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {ledgerRows.map((row) => (
                <tr key={row.txId} className="row-arrive">
                  <td className="mono">{row.eventDate}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{row.txId}</td>
                  <td className="mono">
                    {row.eventType === 'debit_refunded' || row.eventType === 'debit_pending' || row.eventType === 'credit_expired' ? (
                      <span className="warn-pill">{row.eventType}</span>
                    ) : (
                      <span className="accent-pill">{row.eventType}</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{row.sourceLabel}</td>
                  <td className="mono">
                    {row.eventType === 'credit_saved' || row.eventType === 'debit_refunded' ? '+' : '−'}
                    {row.amountMb} MB
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
