import { useState } from 'react';
import { AlertTriangle, Calculator, Info, RotateCcw } from 'lucide-react';
import { UsageBarChart } from '../components/UsageBarChart';
import {
  computeForecast,
  DEFAULT_ACTIVITY_INPUT,
  estimateDailyActivityMb,
  type ActivityInput,
} from '../lib/rules';
import { formatFullDate, formatMB } from '../lib/format';
import type { WalletSnapshot } from '../types/datatank';

interface ForecastScreenProps {
  snapshot: WalletSnapshot;
}

const SLIDERS: Array<{
  key: keyof ActivityInput;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'videoHdHours', label: 'HD Video', unit: 'hrs/day', min: 0, max: 4, step: 0.5 },
  { key: 'socialHours', label: 'Social Apps', unit: 'hrs/day', min: 0, max: 5, step: 0.5 },
  { key: 'videoCallsHours', label: 'Video Calls', unit: 'hrs/day', min: 0, max: 4, step: 0.5 },
  { key: 'musicHours', label: 'Music Streaming', unit: 'hrs/day', min: 0, max: 6, step: 0.5 },
  { key: 'browsingHours', label: 'Web Browsing', unit: 'hrs/day', min: 0, max: 6, step: 0.5 },
  { key: 'navigationHours', label: 'Maps / Navigation', unit: 'hrs/day', min: 0, max: 3, step: 0.5 },
  { key: 'downloadsCount', label: 'Downloads (~50 MB)', unit: '/day', min: 0, max: 10, step: 1 },
  { key: 'bufferPct', label: 'Safety Buffer', unit: '%', min: 0, max: 30, step: 5 },
];

export function ForecastScreen({ snapshot }: ForecastScreenProps) {
  const forecast = computeForecast(snapshot);
  const [activity, setActivity] = useState<ActivityInput>(DEFAULT_ACTIVITY_INPUT);
  const planEstimate = estimateDailyActivityMb(activity, snapshot.quota_mb, snapshot.cap_mb);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Plain arithmetic · Estimate</span>
          <h1 className="page-title">Forecast &amp; Usage Planner</h1>
          <p className="page-subtitle">
            Review your 7-day rolling average and estimate daily activity surplus versus the{' '}
            {formatMB(snapshot.quota_mb)} daily quota. All figures are plain arithmetic estimates.
          </p>
        </div>
        <span className="badge badge-teal">Estimate only</span>
      </div>

      {/* 7-day arithmetic KPIs */}
      <section className="kpi-grid" aria-label="Forecast estimates">
        <div className="kpi-card">
          <span className="eyebrow">Avg daily used</span>
          <div className="kpi-value tabular">{formatMB(forecast.avg_daily_used_mb)}</div>
          <div className="kpi-sub">
            From {forecast.days_considered} settled day{forecast.days_considered === 1 ? '' : 's'}
          </div>
        </div>
        <div className="kpi-card accent-aqua">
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
        <div className={`kpi-card ${forecast.expiring_within_3d_mb > 0 ? 'amber' : 'accent-aqua'}`}>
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

      {/* Activity-based Daily Data Usage Planner */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calculator size={18} color="#0B4F55" />
              <h2 className="section-title">Daily activity planner</h2>
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
              Estimate how much of your {formatMB(snapshot.quota_mb)} daily quota stays unused to
              fill your DataTank.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setActivity(DEFAULT_ACTIVITY_INPUT)}
          >
            <RotateCcw size={14} /> Reset defaults
          </button>
        </div>

        <div className="planner-grid">
          {SLIDERS.map((s) => (
            <label key={s.key} className="planner-control">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{s.label}</span>
                <span className="tabular" style={{ fontWeight: 800, color: 'var(--teal)' }}>
                  {activity[s.key]} {s.unit}
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={activity[s.key]}
                onChange={(e) =>
                  setActivity((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))
                }
              />
            </label>
          ))}
        </div>

        <div
          className={planEstimate.surplusMb >= 0 ? 'callout callout-teal' : 'callout callout-amber'}
          style={{ alignItems: 'center', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="tabular" style={{ fontSize: 14, fontWeight: 800 }}>
              Estimated daily usage: {formatMB(planEstimate.estimatedDailyMb)} (incl.{' '}
              {formatMB(planEstimate.bufferMb)} buffer)
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>
              {planEstimate.surplusMb >= 0
                ? `${formatMB(planEstimate.surplusMb)} unused/day → projects ${formatMB(planEstimate.projected30dTankMb)} in your tank over 30 days (10,240 MB cap).`
                : `Exceeds daily quota by ${formatMB(Math.abs(planEstimate.surplusMb))}/day — your saved tank credits can cover this deficit.`}
            </span>
          </div>
          <span className="badge badge-dark tabular">
            {planEstimate.surplusMb >= 0
              ? `+${formatMB(planEstimate.surplusMb)} / day`
              : `−${formatMB(Math.abs(planEstimate.surplusMb))} / day`}
          </span>
        </div>
      </section>

      {/* Rolling 7-day SVG chart */}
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
            <strong>How this works:</strong> the rolling forecast averages your last{' '}
            {forecast.days_considered} settled day{forecast.days_considered === 1 ? '' : 's'} of
            usage. The activity planner multiplies typical MB/hr rates and adds your chosen safety
            buffer. Both are plain-arithmetic estimates, not guarantees.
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
