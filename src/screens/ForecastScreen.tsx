import { AlertTriangle, Info } from 'lucide-react';
import { UsageBarChart } from '../components/UsageBarChart';
import { computeForecast } from '../lib/rules';
import { formatFullDate, formatMB } from '../lib/format';
import type { WalletSnapshot } from '../types/datatank';

interface ForecastScreenProps {
  snapshot: WalletSnapshot;
}

export function ForecastScreen({ snapshot }: ForecastScreenProps) {
  const forecast = computeForecast(snapshot);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Plain arithmetic · Estimate</span>
          <h1 className="page-title">7-Day Forecast</h1>
          <p className="page-subtitle">
            Simple average of your last {forecast.days_considered || 0} settled day
            {forecast.days_considered === 1 ? '' : 's'} — clearly an estimate, not a guarantee or
            machine-learning prediction.
          </p>
        </div>
        <span className="badge badge-teal">Estimate only</span>
      </div>

      <section className="kpi-grid" aria-label="Forecast estimates">
        <div className="kpi-card">
          <span className="eyebrow">Avg daily used</span>
          <div className="kpi-value tabular">{formatMB(forecast.avg_daily_used_mb)}</div>
          <div className="kpi-sub">
            From {forecast.days_considered} settled day{forecast.days_considered === 1 ? '' : 's'}
          </div>
        </div>
        <div className="kpi-card">
          <span className="eyebrow">Expected daily saving</span>
          <div className="kpi-value tabular" style={{ color: 'var(--success)' }}>
            +{formatMB(forecast.expected_daily_saving_mb)}
          </div>
          <div className="kpi-sub tabular">max(0, 2,048 − {forecast.avg_daily_used_mb})</div>
        </div>
        <div className="kpi-card">
          <span className="eyebrow">Expected 7-day saving</span>
          <div className="kpi-value tabular" style={{ color: 'var(--teal)' }}>
            +{formatMB(forecast.expected_7day_saving_mb)}
          </div>
          <div className="kpi-sub">Before 10,240 MB cap</div>
        </div>
        <div className={`kpi-card ${forecast.expiring_within_3d_mb > 0 ? 'amber' : ''}`}>
          <span
            className="eyebrow"
            style={{ color: forecast.expiring_within_3d_mb > 0 ? 'var(--amber-text)' : undefined }}
          >
            Expiring within 7 days
          </span>
          <div
            className="kpi-value tabular"
            style={{ color: forecast.expiring_within_3d_mb > 0 ? 'var(--amber-text)' : undefined }}
          >
            {formatMB(forecast.expiring_within_7d_mb)}
          </div>
          <div
            className="kpi-sub"
            style={{ color: forecast.expiring_within_3d_mb > 0 ? 'var(--amber-text)' : undefined }}
          >
            {forecast.expiring_within_3d_mb > 0
              ? `${formatMB(forecast.expiring_within_3d_mb)} within 3 days`
              : 'No urgent expiries'}
          </div>
        </div>
      </section>

      {forecast.expiring_within_3d_mb > 0 && (
        <div className="callout callout-amber">
          <div className="callout-main">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>{formatMB(forecast.expiring_within_3d_mb)}</strong> will expire within 3 days
              unless spent first in the Simulator.
            </span>
          </div>
        </div>
      )}

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
          <h2 className="section-title">Last 7 settled days: used vs. quota</h2>
          <div style={{ display: 'flex', gap: 14, fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#0B4F55' }} /> Used
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#19C3B1', opacity: 0.45 }} /> Unused (savable)
            </span>
          </div>
        </div>
        <UsageBarChart series={forecast.series} quotaMb={snapshot.quota_mb} />
      </section>

      <div className="callout callout-teal">
        <div className="callout-main">
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>How this estimate works:</strong> we sum daily MB used over the last{' '}
            {forecast.days_considered} settled day{forecast.days_considered === 1 ? '' : 's'}, divide
            by {forecast.days_considered || 1}, subtract from the {formatMB(snapshot.quota_mb)}{' '}
            daily quota, and multiply by 7. Actual savings vary with daily usage and the 10,240 MB
            cap.
          </span>
        </div>
      </div>

      {forecast.series.length > 0 && (
        <section className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Settled day</th>
                  <th style={{ textAlign: 'right' }}>Used</th>
                  <th style={{ textAlign: 'right' }}>Quota − Used</th>
                </tr>
              </thead>
              <tbody>
                {forecast.series.map((d) => (
                  <tr key={d.usage_date}>
                    <td style={{ fontWeight: 600 }}>{formatFullDate(d.usage_date)}</td>
                    <td className="tabular" style={{ textAlign: 'right' }}>
                      {formatMB(d.used_mb)}
                    </td>
                    <td className="tabular" style={{ textAlign: 'right', fontWeight: 800, color: 'var(--success)' }}>
                      +{formatMB(d.saved_mb)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
