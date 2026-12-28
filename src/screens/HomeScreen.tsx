import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FastForward,
  Gift,
  Moon,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';
import { DataTank } from '../components/DataTank';
import { getExpiringSoonMb, getInsights, getPlan, getTotalSavedMb } from '../lib/engine';
import { formatData, formatGbNumber, formatINR, formatShortDate } from '../lib/format';
import type { DataBankState, TankLayer } from '../types/databank';

interface HomeScreenProps {
  state: DataBankState;
  selectedLayerId: string | null;
  isRollingOver: boolean;
  banner: { kind: 'success' | 'info' | 'amber'; text: string; ctaLabel?: string; onCta?: () => void } | null;
  onSelectLayer: (layer: TankLayer) => void;
  onOpenUse: () => void;
  onOpenShare: () => void;
  onEnableConsent: () => void;
  onRollover: () => void;
  onFastForward: () => void;
  onAddUsage: (mb: number) => void;
  onOpenAlerts: () => void;
}

export function HomeScreen({
  state,
  selectedLayerId,
  isRollingOver,
  banner,
  onSelectLayer,
  onOpenUse,
  onOpenShare,
  onEnableConsent,
  onRollover,
  onFastForward,
  onAddUsage,
  onOpenAlerts,
}: HomeScreenProps) {
  const [labOpen, setLabOpen] = useState(false);

  const plan = getPlan(state.planId);
  const totalSavedMb = getTotalSavedMb(state.layers);
  const expiringSoonMb = getExpiringSoonMb(state.layers, state.simDate);
  const isFull = totalSavedMb >= plan.rolloverCapMb;
  const isEmpty = totalSavedMb === 0;
  const leftTodayMb = Math.max(0, plan.dailyQuotaMb - state.usedTodayMb);
  const usedPct = Math.min(100, Math.round((state.usedTodayMb / plan.dailyQuotaMb) * 100));
  const dailyLow = leftTodayMb <= 300;
  const insights = getInsights(state);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader
        rightSlot={
          <span className="pill tabular" title="Simulated calendar date">
            {formatShortDate(state.simDate)}
          </span>
        }
      />

      <div className="app-scroll with-nav">
        {/* Hero balance readout */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-ink-muted)' }}>
              Saved data
            </div>
            <div
              className="tabular"
              style={{
                fontSize: 44,
                lineHeight: 1.05,
                fontWeight: 800,
                letterSpacing: '-0.04em',
                color: 'var(--color-ink)',
                display: 'flex',
                alignItems: 'baseline',
                gap: 5,
              }}
            >
              {formatGbNumber(totalSavedMb)}
              <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-ink-muted)' }}>
                GB
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <span className="pill">{plan.expiryDays}-day expiry</span>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-teal)' }}>
              ≈ {formatINR(insights.estimatedSavedInr)} value saved
            </span>
          </div>
        </div>

        {/* Dynamic feedback banner (Rollover complete / Success / Info) */}
        {banner && (
          <div
            className={
              banner.kind === 'amber'
                ? 'card-amber'
                : banner.kind === 'success'
                  ? 'card-success'
                  : 'card-mint'
            }
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {banner.kind === 'amber' ? (
                <AlertTriangle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
              <span>{banner.text}</span>
            </div>
            {banner.ctaLabel && banner.onCta && (
              <button
                type="button"
                className="btn-sm btn-secondary"
                onClick={banner.onCta}
              >
                {banner.ctaLabel}
              </button>
            )}
          </div>
        )}

        {/* Screen 25: Permission paused state */}
        {!state.settings.consentGranted && (
          <div className="card-amber" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div className="micro-label" style={{ color: 'var(--color-amber-dark)' }}>
                  Permission not granted
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}>Saving is paused</div>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>
                  Allow daily usage access so unused MB can enter your tank overnight.
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={onEnableConsent}>
              Enable usage permission
            </button>
          </div>
        )}

        {/* Signature Glass Data Tank card */}
        <section className="card" aria-label="Virtual Data Tank">
          <DataTank
            layers={state.layers}
            simDate={state.simDate}
            capMb={plan.rolloverCapMb}
            selectedLayerId={selectedLayerId}
            isRollingOver={isRollingOver}
            onSelectLayer={onSelectLayer}
          />
        </section>

        {/* Empty tank callout (State 18) */}
        {isEmpty && (
          <div className="card-mint" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Sparkles size={18} color="#0B4F55" />
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-teal)' }}>
              Your first unused MB will appear here tonight.
            </div>
          </div>
        )}

        {/* Tank full callout (State 22) */}
        {isFull && (
          <div
            className="card-mint"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--color-teal)',
            }}
          >
            <span>Tank full · 10 GB cap reached</span>
            <button type="button" className="btn-sm btn-primary" onClick={onOpenUse}>
              Free room
            </button>
          </div>
        )}

        {/* Amber expiry strip (strictly amber for ≤ 3 day warnings) */}
        {expiringSoonMb > 0 && (
          <button
            type="button"
            className="card-amber"
            onClick={onOpenAlerts}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} strokeWidth={2.4} style={{ flexShrink: 0 }} />
              <span className="tabular" style={{ fontSize: 13, fontWeight: 800 }}>
                {formatData(expiringSoonMb)} expires within 3 days · Used first
              </span>
            </div>
            <ChevronRight size={18} />
          </button>
        )}

        {/* Today's usage card */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-ink-muted)' }}>
                Today&apos;s usage · {plan.carrierName}
              </div>
              <div className="tabular" style={{ fontSize: 19, fontWeight: 800, marginTop: 2 }}>
                {formatData(state.usedTodayMb)}{' '}
                <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--color-ink-muted)' }}>
                  of {formatData(plan.dailyQuotaMb)}
                </span>
              </div>
            </div>
            <span
              className={`pill tabular ${dailyLow ? 'pill-amber' : ''}`}
            >
              {formatData(leftTodayMb)} left today
            </span>
          </div>
          <div className="usage-track" role="progressbar" aria-valuenow={usedPct} aria-valuemin={0} aria-valuemax={100}>
            <div className={`usage-fill ${dailyLow ? 'low' : ''}`} style={{ width: `${usedPct}%` }} />
          </div>
        </section>

        {/* Primary CTA + Family Share innovation */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isEmpty || isRollingOver}
            onClick={onOpenUse}
          >
            {isRollingOver ? 'Saving unused data...' : 'Use saved data'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: 54, padding: 0 }}
            disabled={totalSavedMb < 250 || isRollingOver}
            onClick={onOpenShare}
            aria-label="Share expiring data with family"
            title="Family Share Vault"
          >
            <Gift size={20} />
          </button>
        </div>

        {/* Smart Value & Plan Right-Sizing Insight */}
        <section className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'var(--color-aqua-tint)',
              color: 'var(--color-teal)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <TrendingUp size={19} />
          </div>
          <div>
            <div className="micro-label">Smart insight</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.45, color: 'var(--color-ink)', marginTop: 2 }}>
              {insights.suggestedPlanTip}
            </div>
          </div>
        </section>

        {/* Collapsible Mobile Simulation Lab (so mobile judges can test rollover too!) */}
        <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setLabOpen((v) => !v)}
            style={{
              width: '100%',
              minHeight: 48,
              border: 'none',
              background: 'transparent',
              padding: '0 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontWeight: 800,
              fontSize: 12.5,
              color: 'var(--color-teal)',
            }}
            aria-expanded={labOpen}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Moon size={15} />
              Demo simulator (rollover &amp; clock)
            </span>
            {labOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {labOpen && (
            <div
              style={{
                padding: '0 14px 14px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
              }}
            >
              <button type="button" className="panel-btn primary" onClick={onRollover}>
                <Moon size={13} />
                Midnight rollover
              </button>
              <button type="button" className="panel-btn" onClick={onFastForward}>
                <FastForward size={13} />
                +1 day clock
              </button>
              <button type="button" className="panel-btn" onClick={() => onAddUsage(350)}>
                +350 MB used
              </button>
              <button type="button" className="panel-btn" onClick={() => onAddUsage(800)}>
                +800 MB used
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
