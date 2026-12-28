import { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  FlaskConical,
  Layers,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { ErrorBanner } from '../components/StateViews';
import { SPEND_PRESETS_MB } from '../lib/constants';
import { previewSpend } from '../lib/rules';
import { formatMB, formatShortDate } from '../lib/format';
import type { WalletSnapshot } from '../types/datatank';

interface SimulatorScreenProps {
  snapshot: WalletSnapshot;
  busy: boolean;
  error: string | null;
  statusMessage: string | null;
  isAmplifyLive: boolean;
  onSpend: (amountMb: number) => void;
  onAdvanceDay: () => void;
  onResetDemo: () => void;
  onQuickState: (kind: 'empty' | 'full') => void;
}

export function SimulatorScreen({
  snapshot,
  busy,
  error,
  statusMessage,
  isAmplifyLive,
  onSpend,
  onAdvanceDay,
  onResetDemo,
  onQuickState,
}: SimulatorScreenProps) {
  const [amountMb, setAmountMb] = useState<number>(500);

  const preview = previewSpend(snapshot, amountMb);
  const quotaLeft = Math.max(0, snapshot.quota_mb - snapshot.used_today_mb);
  const maxSpendPreview = Math.max(0, quotaLeft + (snapshot.auto_use_saved ? snapshot.saved_mb : 0));
  const expectedNightCredit = Math.max(
    0,
    Math.min(snapshot.quota_mb - snapshot.used_today_mb, snapshot.cap_mb - snapshot.saved_mb),
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Simulator · No real telecom connection</span>
          <h1 className="page-title">Usage &amp; Day Clock Simulator</h1>
          <p className="page-subtitle">
            Test quota-first spending, FIFO credit deductions, 30-day expiry, and the 10,240 MB
            wallet cap in whole MB.
          </p>
        </div>
        <span className={`badge ${snapshot.is_demo ? 'badge-dark' : 'badge-neutral'}`}>
          {snapshot.is_demo ? 'Demo clock enabled' : 'Real clock (IST)'}
        </span>
      </div>

      {error && <ErrorBanner message={error} />}

      {statusMessage && (
        <div className="callout callout-success" role="status">
          <div className="callout-main">
            <CheckCircle2 size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      <div className="two-col-grid two-col-equal">
        {/* Left: Spend Data */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 className="section-title">Simulate data spend</h2>
            <span className="badge badge-teal tabular">
              {formatMB(maxSpendPreview)} spendable
            </span>
          </div>

          <div className="chip-row" role="group" aria-label="Preset spend amounts">
            {SPEND_PRESETS_MB.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`chip tabular ${amountMb === preset ? 'active' : ''}`}
                onClick={() => setAmountMb(preset)}
              >
                {preset} MB
              </button>
            ))}
            <button
              type="button"
              className={`chip tabular ${amountMb === 6000 ? 'active' : ''}`}
              onClick={() => setAmountMb(6000)}
            >
              6,000 MB (test limit)
            </button>
          </div>

          <label className="field">
            <span className="field-label">Custom amount (whole MB)</span>
            <input
              type="number"
              className="input tabular"
              min={1}
              step={1}
              value={amountMb}
              onChange={(e) => setAmountMb(Math.max(1, Math.floor(Number(e.target.value) || 0)))}
            />
          </label>

          {/* Deduction Preview */}
          {preview.blockedByAutoUse ? (
            <div className="callout callout-amber" role="alert">
              <div className="callout-main">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  This spend needs <strong>{formatMB(preview.fromSavedMb)}</strong> from saved
                  credits, but auto-use saved data is turned off in Settings.
                </span>
              </div>
            </div>
          ) : !preview.sufficient ? (
            <div className="callout callout-danger" role="alert">
              <div className="callout-main">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  <strong>Not enough data.</strong> You only have{' '}
                  {formatMB(quotaLeft)} quota left today and {formatMB(snapshot.saved_mb)} saved.
                </span>
              </div>
            </div>
          ) : (
            <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={15} color="#0B4F55" />
                <span className="eyebrow">Exact deduction breakdown</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>1. Today&apos;s quota ({formatMB(quotaLeft)} left)</span>
                <strong className="tabular">−{formatMB(preview.fromQuotaMb)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>2. Saved credits (earliest expiry first)</span>
                <strong className="tabular">−{formatMB(preview.fromSavedMb)}</strong>
              </div>
              {preview.slices.map((s) => (
                <div
                  key={s.credit.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    paddingLeft: 14,
                    color: s.daysLeft <= 3 ? 'var(--amber-text)' : 'var(--ink-muted)',
                  }}
                >
                  <span>
                    Saved {formatShortDate(s.credit.source_date)} ({s.daysLeft}d left)
                  </span>
                  <span className="tabular">−{formatMB(s.takeMb)}</span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={busy || !preview.sufficient || amountMb <= 0}
            onClick={() => onSpend(amountMb)}
          >
            <FlaskConical size={17} />
            {busy ? 'Applying…' : `Use ${formatMB(amountMb)}`}
          </button>
        </section>

        {/* Right: Day Clock & Reset */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h2 className="section-title">Day boundary &amp; settlement clock</h2>

          <div
            style={{
              background: '#0f2c31',
              color: '#d4f7f2',
              borderRadius: 16,
              padding: '16px 18px',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              fontSize: 12.5,
              lineHeight: 1.65,
            }}
            className="tabular"
          >
            <div>day       = {snapshot.today} (Asia/Kolkata)</div>
            <div>unused    = {snapshot.quota_mb} − {snapshot.used_today_mb} = {quotaLeft} MB</div>
            <div>room      = {snapshot.cap_mb} − {snapshot.saved_mb} = {Math.max(0, snapshot.cap_mb - snapshot.saved_mb)} MB</div>
            <div style={{ color: '#5ce7d8', fontWeight: 700 }}>
              nextSave  = max(0, min({quotaLeft}, {Math.max(0, snapshot.cap_mb - snapshot.saved_mb)})) = {expectedNightCredit} MB
            </div>
          </div>

          {!snapshot.is_demo ? (
            <div className="callout callout-teal">
              <div className="callout-main">
                <Lock size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  The demo clock applies to <strong>demo accounts only</strong>. Your real account
                  automatically settles past unsettled days using <code>Asia/Kolkata</code> dates.
                </span>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-block"
                disabled={busy}
                onClick={onAdvanceDay}
              >
                <CalendarPlus size={17} />
                Advance to next day
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-block"
                disabled={busy}
                onClick={onResetDemo}
              >
                <RotateCcw size={16} />
                Reset demo data
              </button>

              {!isAmplifyLive && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div className="eyebrow" style={{ marginBottom: 10 }}>
                    Inspect edge states (local demo)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onQuickState('empty')}
                    >
                      Empty tank
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onQuickState('full')}
                    >
                      Full tank (10 GB)
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
