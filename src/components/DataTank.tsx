import { AlertTriangle, Droplets } from 'lucide-react';
import { getDaysLeft, isExpiringSoon, sortLayersOldestFirst, WALLET_CAP_MB } from '../lib/engine';
import { formatData, formatShortDate } from '../lib/format';
import type { TankLayer } from '../types/databank';

interface DataTankProps {
  layers: TankLayer[];
  simDate: string;
  capMb?: number;
  selectedLayerId?: string | null;
  isRollingOver?: boolean;
  onSelectLayer: (layer: TankLayer) => void;
}

const NON_AMBER_TONES = ['tank-layer-deep', 'tank-layer-teal', 'tank-layer-aqua'] as const;

export function DataTank({
  layers,
  simDate,
  capMb = WALLET_CAP_MB,
  selectedLayerId,
  isRollingOver = false,
  onSelectLayer,
}: DataTankProps) {
  // Bottom of tank = oldest expiring layer (used first).
  const ordered = sortLayersOldestFirst(layers);
  // Display saving-days list newest-first (matches Figma top-to-bottom order).
  const newestFirst = [...ordered].reverse();

  return (
    <div className="tank-card-grid">
      {/* Left: graduated 10 GB glass tank */}
      <div
        className="tank-shell"
        role="group"
        aria-label={`Data tank holding ${ordered.length} saved layer${ordered.length === 1 ? '' : 's'} out of ${formatData(capMb)} capacity`}
      >
        {/* Capacity tick marks */}
        <div className="tank-scale" aria-hidden="true">
          {[10, 8, 6, 4, 2].map((gb) => (
            <span key={gb} className="tank-tick">
              {gb} GB
            </span>
          ))}
        </div>

        {ordered.length === 0 ? (
          <div className="tank-empty-guide">
            <Droplets size={24} strokeWidth={1.8} />
            <span>Tank empty</span>
          </div>
        ) : (
          ordered.map((layer, idx) => {
            const pct = Math.max(8, (layer.remainingMb / capMb) * 100);
            const expiring = isExpiringSoon(layer, simDate);
            const daysLeft = getDaysLeft(layer, simDate);
            const toneClass = expiring
              ? 'tank-layer-amber'
              : NON_AMBER_TONES[Math.min(idx, NON_AMBER_TONES.length - 1)];

            return (
              <button
                key={layer.id}
                type="button"
                className={`tank-layer ${toneClass} ${selectedLayerId === layer.id ? 'selected' : ''}`}
                style={{ height: `${pct}%` }}
                onClick={() => onSelectLayer(layer)}
                aria-label={`Saved ${formatData(layer.remainingMb)} on ${formatShortDate(layer.savedDate)}. ${
                  expiring ? `Expiring soon in ${daysLeft} day${daysLeft === 1 ? '' : 's'}. Used first.` : `${daysLeft} days left.`
                }`}
              >
                <span className="tank-layer-label tabular">
                  {expiring && <AlertTriangle size={10} strokeWidth={2.5} aria-hidden="true" />}
                  {pct >= 11 ? formatData(layer.remainingMb) : ''}
                </span>
              </button>
            );
          })
        )}

        {isRollingOver && (
          <div className="tank-rollover-overlay" aria-live="polite">
            <div className="tank-drop-anim" title="Saving unused data..." />
          </div>
        )}
      </div>

      {/* Right: interactive Saving Days legend */}
      <div className="saving-days-list">
        <span className="micro-label" style={{ marginBottom: 2 }}>
          Saving days
        </span>

        {newestFirst.length === 0 ? (
          <div
            style={{
              fontSize: 12.5,
              lineHeight: 1.45,
              color: 'var(--color-ink-muted)',
              padding: '8px 0',
            }}
          >
            No layers yet. Every night, unused daily data stacks here from bottom to top.
          </div>
        ) : (
          newestFirst.slice(0, 5).map((layer, idx) => {
            const expiring = isExpiringSoon(layer, simDate);
            const daysLeft = getDaysLeft(layer, simDate);
            const oldestIdx = ordered.findIndex((l) => l.id === layer.id);
            const dotColor = expiring
              ? 'var(--color-amber)'
              : oldestIdx >= 2
                ? '#19c3b1'
                : oldestIdx === 1
                  ? '#0f8b8d'
                  : '#0b4f55';

            return (
              <button
                key={layer.id}
                type="button"
                className={`day-row ${expiring ? 'amber' : ''}`}
                onClick={() => onSelectLayer(layer)}
                aria-label={`Inspect ${formatShortDate(layer.savedDate)} layer (${formatData(layer.remainingMb)})`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span className="day-dot" style={{ background: dotColor }} aria-hidden="true" />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: expiring ? 'var(--color-amber-dark)' : 'var(--color-ink)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {formatShortDate(layer.savedDate)}
                      {expiring && (
                        <AlertTriangle size={12} strokeWidth={2.4} aria-label="Expiring soon" />
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: expiring ? 'var(--color-amber-dark)' : 'var(--color-ink-subtle)',
                      }}
                    >
                      {expiring
                        ? `${daysLeft}d left · Used first`
                        : idx === 0 && ordered.length > 1
                          ? `${daysLeft}d left · Newest`
                          : `${daysLeft}d left`}
                    </div>
                  </div>
                </div>
                <span
                  className="tabular"
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: expiring ? 'var(--color-amber-dark)' : 'var(--color-teal)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatData(layer.remainingMb)}
                </span>
              </button>
            );
          })
        )}

        <div
          style={{
            fontSize: 10.5,
            fontWeight: 600,
            color: 'var(--color-ink-subtle)',
            marginTop: 'auto',
            lineHeight: 1.35,
          }}
        >
          {formatData(capMb)} capacity · Tap any layer for expiry details
        </div>
      </div>
    </div>
  );
}
