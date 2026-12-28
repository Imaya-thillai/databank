import { AlertTriangle, Droplets } from 'lucide-react';
import { EXPIRY_WARN_DAYS, WALLET_CAP_MB } from '../lib/constants';
import { diffDays, formatMB, formatShortDate } from '../lib/format';
import type { CreditRow } from '../types/datatank';

interface DataTankProps {
  credits: CreditRow[];
  today: string;
  capMb?: number;
  compact?: boolean;
  onSelectCredit?: (credit: CreditRow) => void;
}

const NON_AMBER_CLASSES = ['tank-layer-deep', 'tank-layer-teal', 'tank-layer-aqua'] as const;

export function DataTank({
  credits,
  today,
  capMb = WALLET_CAP_MB,
  compact = false,
  onSelectCredit,
}: DataTankProps) {
  // Soonest expiry sits at the bottom (spent first — FIFO).
  const ordered = [...credits]
    .filter((c) => c.remaining_mb > 0)
    .sort((a, b) => a.expires_at.localeCompare(b.expires_at) || a.id - b.id);

  return (
    <div className="tank-layout">
      <div
        className={`tank-vessel ${compact ? 'compact' : ''}`}
        role="group"
        aria-label={`Data tank showing ${ordered.length} saved day layer${ordered.length === 1 ? '' : 's'} out of ${formatMB(capMb)} capacity`}
      >
        <div className="tank-scale" aria-hidden="true">
          {[10, 8, 6, 4, 2].map((gb) => (
            <span key={gb} className="tank-tick">
              {gb} GB
            </span>
          ))}
        </div>

        {ordered.length === 0 ? (
          <div className="tank-empty">
            <Droplets size={28} strokeWidth={1.8} />
            <span>No saved data yet</span>
          </div>
        ) : (
          ordered.map((credit, idx) => {
            const daysLeft = Math.max(0, diffDays(today, credit.expires_at));
            const expiringSoon = daysLeft <= EXPIRY_WARN_DAYS;
            const pct = Math.max(10, (credit.remaining_mb / capMb) * 100);
            const cls = expiringSoon
              ? 'tank-layer-amber'
              : NON_AMBER_CLASSES[Math.min(idx, NON_AMBER_CLASSES.length - 1)];

            return (
              <button
                key={credit.id}
                type="button"
                className={`tank-layer ${cls}`}
                style={{ height: `${pct}%` }}
                onClick={() => onSelectCredit?.(credit)}
                aria-label={`Saved ${formatMB(credit.remaining_mb)} on ${formatShortDate(credit.source_date)}. ${
                  expiringSoon
                    ? `Expiring soon in ${daysLeft} days. Used first.`
                    : `Expires in ${daysLeft} days.`
                }`}
              >
                <span className="tank-layer-label tabular">
                  {expiringSoon && <AlertTriangle size={12} strokeWidth={2.5} aria-hidden="true" />}
                  {formatMB(credit.remaining_mb)}
                </span>
                {pct >= 14 && (
                  <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.88 }}>
                    {expiringSoon ? `${daysLeft}d` : formatShortDate(credit.source_date)}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Interactive FIFO layers breakdown */}
      <div className="layer-list">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 2,
          }}
        >
          <span className="eyebrow">Spend order (soonest expiry first)</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)' }}>
            Tap a layer
          </span>
        </div>

        {ordered.length === 0 ? (
          <div className="card-subtle" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
            Unused daily data is banked automatically when each day ends. Your first layer will
            appear at the bottom of the tank.
          </div>
        ) : (
          ordered.slice(0, 6).map((credit, idx) => {
            const daysLeft = Math.max(0, diffDays(today, credit.expires_at));
            const expiringSoon = daysLeft <= EXPIRY_WARN_DAYS;
            const swatch = expiringSoon
              ? 'var(--amber)'
              : idx === 0
                ? '#0b4f55'
                : idx === 1
                  ? '#0f8b8d'
                  : '#19c3b1';

            return (
              <button
                key={credit.id}
                type="button"
                className={`layer-row ${expiringSoon ? 'amber' : ''}`}
                onClick={() => onSelectCredit?.(credit)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span className="layer-swatch" style={{ background: swatch }} aria-hidden="true" />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: expiringSoon ? 'var(--amber-text)' : 'var(--ink)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>Saved {formatShortDate(credit.source_date)}</span>
                      {expiringSoon && (
                        <span className="badge badge-amber" style={{ fontSize: 10, padding: '2px 7px' }}>
                          <AlertTriangle size={10} /> Expiring soon
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: expiringSoon ? 'var(--amber-text)' : 'var(--ink-subtle)',
                      }}
                    >
                      Expires {formatShortDate(credit.expires_at)} ({daysLeft}d left)
                      {idx === 0 ? ' · Used next' : ''}
                    </div>
                  </div>
                </div>
                <span
                  className="tabular"
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    color: expiringSoon ? 'var(--amber-text)' : 'var(--teal)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatMB(credit.remaining_mb)}
                </span>
              </button>
            );
          })
        )}

        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
          Cap: {formatMB(capMb)} (10 GB) · Valid 30 days · Whole MB accounting
        </div>
      </div>
    </div>
  );
}
