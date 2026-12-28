import { AlertTriangle, ArrowRight, FlaskConical, Sparkles } from 'lucide-react';
import { CapacityRing } from '../components/CapacityRing';
import { DataTank } from '../components/DataTank';
import { diffDays, formatFullDate, formatGB, formatMB, formatShortDate } from '../lib/format';
import type { AppRoute, CreditRow, WalletSnapshot } from '../types/datatank';

interface HomeScreenProps {
  snapshot: WalletSnapshot;
  onSelectCredit: (credit: CreditRow) => void;
  onNavigate: (route: AppRoute) => void;
}

export function HomeScreen({ snapshot, onSelectCredit, onNavigate }: HomeScreenProps) {
  const quotaLeftMb = Math.max(0, snapshot.quota_mb - snapshot.used_today_mb);
  const usedPct = Math.min(100, Math.round((snapshot.used_today_mb / snapshot.quota_mb) * 100));
  const capPct = Math.min(100, Math.round((snapshot.saved_mb / snapshot.cap_mb) * 100));
  const isEmpty = snapshot.saved_mb === 0;
  const isFull = snapshot.saved_mb >= snapshot.cap_mb;
  const nextExpiryDays = snapshot.next_expiry
    ? Math.max(0, diffDays(snapshot.today, snapshot.next_expiry))
    : null;
  const nextExpirySoon = nextExpiryDays !== null && nextExpiryDays <= 3;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Overview · Asia/Kolkata</span>
          <h1 className="page-title">Your DataTank</h1>
          <p className="page-subtitle">
            Monitor saved data layers, daily quota health, and FIFO expiry status in one view.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('simulator')}>
          <FlaskConical size={17} />
          Open simulator
        </button>
      </div>

      {/* State callouts */}
      {isFull && (
        <div className="callout callout-teal" role="status">
          <div className="callout-main">
            <Sparkles size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Tank full (10,240 MB cap reached).</strong> Spend saved data in the Simulator
              to free room before the next day settles.
            </span>
          </div>
        </div>
      )}

      {isEmpty && (
        <div className="callout callout-teal" role="status">
          <div className="callout-main">
            <Sparkles size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Your tank is empty.</strong> Unused MB from today&apos;s 2,048 MB quota will
              appear here when the day settles.
            </span>
          </div>
        </div>
      )}

      {snapshot.expiring_soon_mb > 0 && (
        <div className="callout callout-amber" role="alert">
          <div className="callout-main">
            <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong className="tabular">{formatMB(snapshot.expiring_soon_mb)}</strong> expires
              within 3 days. Saved data is always deducted earliest expiry first.
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('simulator')}>
            Use now
          </button>
        </div>
      )}

      {/* Row 1: 4 Minimalist Executive KPI Tiles */}
      <section className="kpi-grid" aria-label="Wallet summary metrics">
        <div className="kpi-card">
          <span className="eyebrow">Total saved</span>
          <div className="kpi-value tabular">{formatMB(snapshot.saved_mb)}</div>
          <div className="kpi-sub tabular">
            {formatGB(snapshot.saved_mb)} available in wallet
          </div>
        </div>

        <div className="kpi-card accent-aqua">
          <span className="eyebrow">Today&apos;s usage</span>
          <div className="kpi-value tabular">{formatMB(snapshot.used_today_mb)}</div>
          <div
            className="progress-track"
            style={{ marginTop: 4 }}
            role="progressbar"
            aria-valuenow={usedPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={`progress-fill ${quotaLeftMb <= 300 ? 'high' : ''}`} style={{ width: `${usedPct}%` }} />
          </div>
          <div className="kpi-sub tabular">
            {formatMB(quotaLeftMb)} left of {formatMB(snapshot.quota_mb)}
          </div>
        </div>

        <div className={`kpi-card ${nextExpirySoon ? 'amber' : 'accent-aqua'}`}>
          <span
            className="eyebrow"
            style={{ color: nextExpirySoon ? 'var(--amber-text)' : undefined }}
          >
            Next expiry
          </span>
          <div
            className="kpi-value tabular"
            style={{ color: nextExpirySoon ? 'var(--amber-text)' : undefined }}
          >
            {snapshot.next_expiry ? formatShortDate(snapshot.next_expiry) : 'None'}
          </div>
          <div
            className="kpi-sub"
            style={{ color: nextExpirySoon ? 'var(--amber-text)' : undefined }}
          >
            {nextExpiryDays === null
              ? 'No active credits'
              : nextExpirySoon
                ? `Expiring soon · ${nextExpiryDays} day${nextExpiryDays === 1 ? '' : 's'} left`
                : `In ${nextExpiryDays} days`}
          </div>
        </div>

        <div className="kpi-card">
          <span className="eyebrow">Active layers</span>
          <div className="kpi-value tabular">{snapshot.credits.length}</div>
          <div className="kpi-sub">
            Auto-use: <strong>{snapshot.auto_use_saved ? 'On' : 'Off'}</strong> · 30-day validity
          </div>
        </div>
      </section>

      {/* Row 2: Executive Analytics Row (Layered Tank + Capacity Ring Gauge) */}
      <div className="analytics-row">
        <section className="card" aria-label="Layered data tank">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <h2 className="section-title">Data tank</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                One layer per saved day. Soonest expiry sits at the bottom and is spent first.
              </div>
            </div>
            <span className="badge badge-teal tabular">{capPct}% cap</span>
          </div>
          <DataTank
            credits={snapshot.credits}
            today={snapshot.today}
            capMb={snapshot.cap_mb}
            onSelectCredit={onSelectCredit}
          />
        </section>

        <section
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <div style={{ width: '100%' }}>
            <h2 className="section-title">Wallet health</h2>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
              Capacity &amp; daily headroom
            </div>
          </div>

          <CapacityRing
            percent={capPct}
            label="Cap filled"
            sublabel={`${formatMB(Math.max(0, snapshot.cap_mb - snapshot.saved_mb))} room left`}
            amber={capPct >= 95}
          />

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>
                <span>Daily quota used</span>
                <span className="tabular">{usedPct}%</span>
              </div>
              <div className="progress-track" style={{ height: 8 }}>
                <div className="progress-fill" style={{ width: `${usedPct}%` }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--ink-muted)' }}>
              <span>Expiring ≤ 3 days</span>
              <strong
                className="tabular"
                style={{ color: snapshot.expiring_soon_mb > 0 ? 'var(--amber-text)' : 'var(--success)' }}
              >
                {formatMB(snapshot.expiring_soon_mb)}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-block"
              onClick={() => onNavigate('forecast')}
            >
              Open Usage Planner <ArrowRight size={14} />
            </button>
          </div>
        </section>
      </div>

      {/* Row 3: Full-width clean executive Ledger Table */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="section-title">Recent ledger activity</h2>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
              Latest saved, used, and expired entries recorded in whole MB.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('statement')}
          >
            View full statement <ArrowRight size={14} />
          </button>
        </div>

        {snapshot.ledger.length === 0 ? (
          <div className="card-subtle" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
            No activity recorded yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Event</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.ledger.slice(0, 6).map((row) => (
                  <tr key={row.id}>
                    <td className="tabular" style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {formatFullDate(row.event_date)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          row.event_type === 'saved'
                            ? 'badge-success'
                            : row.event_type === 'expired'
                              ? 'badge-amber'
                              : 'badge-neutral'
                        }`}
                      >
                        {row.event_type}
                      </span>
                    </td>
                    <td style={{ color: 'var(--ink-muted)' }}>{row.note}</td>
                    <td
                      className="tabular"
                      style={{
                        textAlign: 'right',
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        color:
                          row.event_type === 'saved'
                            ? 'var(--success)'
                            : row.event_type === 'expired'
                              ? 'var(--amber-text)'
                              : 'var(--ink)',
                      }}
                    >
                      {row.event_type === 'saved' ? '+' : '−'}
                      {formatMB(row.amount_mb)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
