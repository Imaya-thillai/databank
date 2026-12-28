import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock, Gift } from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';
import { formatData, formatGroupDate } from '../lib/format';
import type { DataBankState, LedgerKind } from '../types/databank';

interface HistoryScreenProps {
  state: DataBankState;
}

const FILTERS: Array<{ id: 'all' | LedgerKind; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'saved', label: 'Saved' },
  { id: 'used', label: 'Used' },
  { id: 'shared', label: 'Shared' },
  { id: 'expired', label: 'Expired' },
];

export function HistoryScreen({ state }: HistoryScreenProps) {
  const [filter, setFilter] = useState<'all' | LedgerKind>('all');
  const filtered =
    filter === 'all' ? state.history : state.history.filter((e) => e.kind === filter);

  const groups = filtered.reduce<Record<string, typeof filtered>>((acc, item) => {
    (acc[item.date] ??= []).push(item);
    return acc;
  }, {});
  const orderedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader showBrand />
      <div className="app-scroll with-nav">
        <div>
          <span className="micro-label">Activity</span>
          <h1 className="page-title">History</h1>
          <p className="page-subtitle">See what went in and out of your tank.</p>
        </div>

        <div className="chip-row" role="tablist" aria-label="Filter history">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`chip ${filter === f.id ? 'active' : ''}`}
              style={{ minHeight: 36, padding: '0 13px', fontSize: 12.5 }}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {orderedDates.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 28 }}>
            <Clock size={28} color="#6e888e" />
            <div style={{ fontSize: 14, fontWeight: 800, marginTop: 8 }}>No entries yet</div>
            <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)', marginTop: 4 }}>
              Try running a midnight rollover or redeeming saved data.
            </div>
          </div>
        ) : (
          orderedDates.map((date) => (
            <section key={date} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="micro-label" style={{ color: 'var(--color-ink-subtle)' }}>
                {formatGroupDate(date, state.simDate)}
              </div>
              {groups[date].map((entry) => {
                const isCredit = entry.kind === 'saved';
                const isExpired = entry.kind === 'expired';
                const isShared = entry.kind === 'shared';

                return (
                  <div
                    key={entry.id}
                    className="card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <span
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                          background: isCredit
                            ? 'var(--color-aqua-tint)'
                            : isExpired
                              ? 'var(--color-amber-bg)'
                              : 'var(--color-mint-card)',
                          color: isCredit
                            ? 'var(--color-teal)'
                            : isExpired
                              ? 'var(--color-amber-dark)'
                              : 'var(--color-ink)',
                        }}
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={19} />
                        ) : isShared ? (
                          <Gift size={18} />
                        ) : isExpired ? (
                          <Clock size={18} />
                        ) : (
                          <ArrowUpRight size={19} />
                        )}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 800 }}>{entry.title}</div>
                        <div
                          style={{
                            fontSize: 11.5,
                            color: 'var(--color-ink-muted)',
                            lineHeight: 1.35,
                          }}
                        >
                          {entry.subtitle} · {entry.timeLabel}
                        </div>
                      </div>
                    </div>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        color: isCredit
                          ? 'var(--color-success)'
                          : isExpired
                            ? 'var(--color-amber-dark)'
                            : 'var(--color-ink)',
                      }}
                    >
                      {isCredit ? '+' : '−'}
                      {formatData(entry.amountMb)}
                    </span>
                  </div>
                );
              })}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
