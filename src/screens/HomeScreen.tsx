import { AlertTriangle, ArrowRight, FlaskConical, Sparkles } from 'lucide-react';
import { DataTank } from '../components/DataTank';
import { diffDays, formatGB, formatMB, formatShortDate } from '../lib/format';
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
          <span className="eyebrow">Dashboard · Asia/Kolkata</span>
          <h1 className="page-title">Your DataTank</h1>
          <p className="page-subtitle">
            Monitor saved data layers, today&apos;s daily quota, and upcoming expiries at a glance.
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

      {/* 4 KPI summary cards */}
      <section className="kpi-grid" aria-label="Wallet summary metrics">
        <div className="kpi-card">
          <span className="eyebrow">Total saved</span>
          <div className="kpi-value tabular">{formatMB(snapshot.saved_mb)}</div>
          <div className="kpi-sub tabular">
            {formatGB(snapshot.saved_mb)} · {capPct}% of 10,240 MB cap
          </div>
        </div>

        <div className="kpi-card">
          <span className="eyebrow">Today&apos;s usage</span>
          <div className="kpi-value tabular">{formatMB(snapshot.used_today_mb)}</div>
          <div className="progress-track" style={{ marginTop: 4 }} role="progressbar" aria-valuenow={usedPct} aria-valuemin={0} aria-valuemax={100}>
            <div className={`progress-fill ${quotaLeftMb <= 300 ? 'high' : ''}`} style={{ width: `${usedPct}%` }} />
          </div>
          <div className="kpi-sub tabular">
            {formatMB(quotaLeftMb)} left of {formatMB(snapshot.quota_mb)} quota
          </div>
        </div>

        <div className={`kpi-card ${nextExpirySoon ? 'amber' : ''}`}>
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
            Auto-use: <strong>{snapshot.auto_use_saved ? 'On' : 'Off'}</strong> · Valid 30 days
          </div>
        </div>
      </section>

      {/* Main data tank + Recent activity */}
      <div className="two-col-grid">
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
                One layer per saved day. Soonest expiry sits at the bottom and is used first.
              </div>
            </div>
            <span className="badge badge-teal tabular">{capPct}% full</span>
          </div>
          <DataTank
            credits={snapshot.credits}
            today={snapshot.today}
            capMb={snapshot.cap_mb}
            onSelectCredit={onSelectCredit}
          />
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 className="section-title">Recent ledger</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('statement')}
            >
              Full statement <ArrowRight size={14} />
            </button>
          </div>

          {snapshot.ledger.length === 0 ? (
            <div className="card-subtle" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              No activity recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {snapshot.ledger.slice(0, 6).map((row) => (
                <div
                  key={row.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>
                      {row.note}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>
                      {formatShortDate(row.event_date)}
                    </div>
                  </div>
                  <span
                    className={`badge tabular ${
                      row.event_type === 'saved'
                        ? 'badge-success'
                        : row.event_type === 'expired'
                          ? 'badge-amber'
                          : 'badge-neutral'
                    }`}
                  >
                    {row.event_type === 'saved' ? '+' : '−'}
                    {formatMB(row.amount_mb)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
