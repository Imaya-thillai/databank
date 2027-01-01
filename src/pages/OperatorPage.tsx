import { AlertTriangle, CheckCircle2, RefreshCw, Shield } from 'lucide-react';
import {
  getReconciliationReport,
  type PlanRule,
  type UserRole,
  type WalletWorld,
} from '../lib/walletEngine';

interface OperatorPageProps {
  world: WalletWorld;
  role: UserRole;
  onSwitchRole: (next: UserRole) => void;
  onRetryTx: (txId: string, forceSuccess: boolean) => void;
  onRefundTx: (txId: string) => void;
  onAllocatePool: (memberId: string, amountMb: number) => void;
  onUpdatePlan: (
    planId: string,
    patch: Partial<Pick<PlanRule, 'capMb' | 'validityDays' | 'dailyRedemptionLimitMb' | 'offPeakStart' | 'offPeakEnd'>>,
  ) => void;
  onAdvanceTicket: (ticketId: string) => void;
}

function mbToGb(mb: number): string {
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function OperatorPage({
  world,
  role,
  onSwitchRole,
  onRetryTx,
  onRefundTx,
  onAllocatePool,
  onUpdatePlan,
  onAdvanceTicket,
}: OperatorPageProps) {
  const recon = getReconciliationReport(world);
  const failedOrPending = world.redemptions.filter((r) => r.status !== 'confirmed');

  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="panel-head">
        <div>
          <h1 className="page-h1">Operator Console</h1>
          <p className="page-desc">
            Manage plan rules, reconcile ledger totals against operator records, retry failed
            redemptions, and track support tickets.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="warn-pill">
            <AlertTriangle size={12} aria-hidden="true" /> Sample data
          </span>
          <div className="seg-group" role="tablist" aria-label="Simulate access role">
            <button
              type="button"
              role="tab"
              aria-selected={role === 'operator'}
              className={`seg-btn ${role === 'operator' ? 'active' : ''}`}
              onClick={() => onSwitchRole('operator')}
            >
              Operator role
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'subscriber'}
              className={`seg-btn ${role === 'subscriber' ? 'active warn' : ''}`}
              onClick={() => onSwitchRole('subscriber')}
            >
              Subscriber role
            </button>
          </div>
        </div>
      </div>

      {role !== 'operator' && (
        <div className="callout callout-warn">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={17} aria-hidden="true" />
            <span>
              <strong>Access restricted (role separation test):</strong> subscribers cannot edit
              plan rules, retry/refund transactions, or view the global ticket queue. Switch back to{' '}
              <strong>Operator role</strong> above to manage ops.
            </span>
          </div>
        </div>
      )}

      {/* Totals (GB, no rupee value!) */}
      <section className="grid-4" aria-label="Aggregate wallet metrics">
        <div className="metric-box">
          <span className="metric-label">Saved (sample)</span>
          <span className="metric-val accent mono">{mbToGb(recon.savedTotalMb)}</span>
        </div>
        <div className="metric-box">
          <span className="metric-label">Redeemed (confirmed)</span>
          <span className="metric-val mono">{mbToGb(recon.ledgerConfirmedMb)}</span>
        </div>
        <div className="metric-box">
          <span className="metric-label">Expired</span>
          <span className="metric-val warn mono">{mbToGb(recon.expiredTotalMb)}</span>
        </div>
        <div className="metric-box">
          <span className="metric-label">Failed / pending</span>
          <span className={`metric-val mono ${recon.failedCount > 0 ? 'warn' : ''}`}>
            {recon.failedCount}
          </span>
        </div>
      </section>

      {/* Reconciliation panel */}
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Reconciliation status</h2>
          <span className={recon.matched ? 'accent-pill' : 'warn-pill'}>
            {recon.matched ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
            {recon.matched ? 'Matched' : `Mismatch (${recon.differenceMb} MB)`}
          </span>
        </div>
        <div className="grid-4">
          <div>
            <div className="metric-label">Wallet ledger confirmed</div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 600 }}>
              {recon.ledgerConfirmedMb} MB
            </div>
          </div>
          <div>
            <div className="metric-label">Mock operator confirmed</div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 600 }}>
              {recon.operatorConfirmedMb} MB
            </div>
          </div>
          <div>
            <div className="metric-label">Difference</div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 600 }}>
              {recon.differenceMb} MB
            </div>
          </div>
          <div>
            <div className="metric-label">Currency conversion</div>
            <div className="mono" style={{ fontSize: 15, color: 'var(--muted)' }}>
              None (MB/GB only)
            </div>
          </div>
        </div>
      </section>

      {/* Failed / pending transactions */}
      <section className="panel">
        <h2 className="panel-title">Pending, retrying &amp; refunded transactions</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>tx_id</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Last error</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {failedOrPending.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--muted)' }}>
                    No failed or pending transactions. Test fault modes in the Demo tab.
                  </td>
                </tr>
              ) : (
                failedOrPending.map((tx) => (
                  <tr key={tx.txId}>
                    <td className="mono">{tx.txId}</td>
                    <td className="mono">{tx.amountMb} MB</td>
                    <td>
                      <span className="warn-pill">{tx.status}</span>
                    </td>
                    <td className="mono">
                      {tx.attempts}/{tx.maxAttempts}
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{tx.lastError || '—'}</td>
                    <td>
                      {tx.status === 'failed_refunded' ? (
                        <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Returned</span>
                      ) : (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={role !== 'operator'}
                            onClick={() => onRetryTx(tx.txId, true)}
                          >
                            <RefreshCw size={13} /> Retry (confirm)
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={role !== 'operator'}
                            onClick={() => onRefundTx(tx.txId)}
                          >
                            Refund
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Plan rules editor */}
      <section className="panel">
        <h2 className="panel-title">Plan rules (generic plans — no telecom brands)</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Eligible</th>
                <th>Cap (MB)</th>
                <th>Validity (d)</th>
                <th>Daily limit (MB)</th>
                <th>Off-peak window</th>
              </tr>
            </thead>
            <tbody>
              {world.plans.map((plan) => (
                <tr key={plan.planId}>
                  <td style={{ fontWeight: 600 }}>{plan.label}</td>
                  <td>
                    {plan.isEligible ? (
                      <span className="accent-pill">Eligible</span>
                    ) : (
                      <span className="warn-pill">Excluded</span>
                    )}
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input mono"
                      style={{ width: 112, minHeight: 36 }}
                      disabled={role !== 'operator' || plan.isUnlimited}
                      value={plan.capMb}
                      onChange={(e) =>
                        onUpdatePlan(plan.planId, { capMb: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                      }
                      aria-label={`${plan.label} cap MB`}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input mono"
                      style={{ width: 80, minHeight: 36 }}
                      disabled={role !== 'operator' || plan.isUnlimited}
                      value={plan.validityDays}
                      onChange={(e) =>
                        onUpdatePlan(plan.planId, {
                          validityDays: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        })
                      }
                      aria-label={`${plan.label} validity days`}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input mono"
                      style={{ width: 112, minHeight: 36 }}
                      disabled={role !== 'operator' || plan.isUnlimited}
                      value={plan.dailyRedemptionLimitMb}
                      onChange={(e) =>
                        onUpdatePlan(plan.planId, {
                          dailyRedemptionLimitMb: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        })
                      }
                      aria-label={`${plan.label} daily redemption limit`}
                    />
                  </td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>
                    {plan.offPeakStart}–{plan.offPeakEnd}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Model C: Enterprise Team Data Pool (B2B fleet pooling) */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Enterprise Team Data Pool (Model C · sample)</h2>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
              Unused daily MB from low-usage seats flows into a shared pool for field agents who
              need extra bandwidth.
            </div>
          </div>
          <span className="accent-pill mono">
            Pool reserve: {world.teamPoolReserveMb.toLocaleString('en-IN')} MB
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Seat</th>
                <th>Profile</th>
                <th>Used / Quota</th>
                <th>Contributed</th>
                <th>Received</th>
                <th>Allocate</th>
              </tr>
            </thead>
            <tbody>
              {world.teamPool.map((m) => (
                <tr key={m.memberId}>
                  <td className="mono" style={{ fontWeight: 600 }}>{m.label}</td>
                  <td style={{ color: 'var(--muted)' }}>{m.role}</td>
                  <td className="mono">
                    {m.usedTodayMb} / {m.dailyQuotaMb} MB
                  </td>
                  <td className="mono" style={{ color: m.contributedMb > 0 ? 'var(--accent)' : 'var(--muted)' }}>
                    +{m.contributedMb} MB
                  </td>
                  <td className="mono">+{m.receivedMb} MB</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={role !== 'operator' || world.teamPoolReserveMb < 250}
                        onClick={() => onAllocatePool(m.memberId, 250)}
                      >
                        +250 MB
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={role !== 'operator' || world.teamPoolReserveMb < 500}
                        onClick={() => onAllocatePool(m.memberId, 500)}
                      >
                        +500 MB
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Support tickets queue */}
      <section className="panel">
        <h2 className="panel-title">Support tickets</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>SIM</th>
                <th>tx_id</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {world.tickets.map((t) => (
                <tr key={t.id}>
                  <td className="mono">{t.id}</td>
                  <td>{t.simId}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{t.txId || '—'}</td>
                  <td>{t.subject}</td>
                  <td>
                    <span className={t.status === 'resolved' ? 'accent-pill' : 'warn-pill'}>
                      {t.status}
                    </span>
                  </td>
                  <td>
                    {t.status !== 'resolved' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={role !== 'operator'}
                        onClick={() => onAdvanceTicket(t.id)}
                      >
                        {t.status === 'open' ? 'Investigate' : 'Resolve'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
