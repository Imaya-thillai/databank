import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { buildStatementCsv, formatFullDate, formatMB } from '../lib/format';
import type { LedgerEventType, WalletSnapshot } from '../types/datatank';

interface StatementScreenProps {
  snapshot: WalletSnapshot;
}

const FILTERS: Array<{ id: 'all' | LedgerEventType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'saved', label: 'Saved' },
  { id: 'used', label: 'Used' },
  { id: 'expired', label: 'Expired' },
];

export function StatementScreen({ snapshot }: StatementScreenProps) {
  const [filter, setFilter] = useState<'all' | LedgerEventType>('all');

  const rows =
    filter === 'all' ? snapshot.ledger : snapshot.ledger.filter((r) => r.event_type === filter);

  const totalSaved = snapshot.ledger
    .filter((r) => r.event_type === 'saved')
    .reduce((s, r) => s + r.amount_mb, 0);
  const totalUsed = snapshot.ledger
    .filter((r) => r.event_type === 'used')
    .reduce((s, r) => s + r.amount_mb, 0);
  const totalExpired = snapshot.ledger
    .filter((r) => r.event_type === 'expired')
    .reduce((s, r) => s + r.amount_mb, 0);

  const handleDownloadCsv = () => {
    const csv = buildStatementCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datatank-statement-${snapshot.today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Ledger statement</span>
          <h1 className="page-title">Statement</h1>
          <p className="page-subtitle">
            Auditable record of saved, used, and expired MB grouped chronologically by date.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={rows.length === 0}
          onClick={handleDownloadCsv}
        >
          <Download size={17} />
          Download CSV
        </button>
      </div>

      <section className="kpi-grid" aria-label="Statement totals">
        <div className="kpi-card">
          <span className="eyebrow">Total saved</span>
          <div className="kpi-value tabular" style={{ color: 'var(--success)' }}>
            +{formatMB(totalSaved)}
          </div>
        </div>
        <div className="kpi-card">
          <span className="eyebrow">Total used</span>
          <div className="kpi-value tabular">−{formatMB(totalUsed)}</div>
        </div>
        <div className="kpi-card">
          <span className="eyebrow">Total expired</span>
          <div className="kpi-value tabular" style={{ color: 'var(--amber-text)' }}>
            −{formatMB(totalExpired)}
          </div>
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="chip-row" role="tablist" aria-label="Filter statement by event type">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <div className="card-subtle" style={{ textAlign: 'center', padding: 36 }}>
            <FileSpreadsheet size={28} color="#688288" />
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 10 }}>No statement entries</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              Use the Simulator to spend data or advance to the next day.
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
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
