import { Database, EyeOff, ShieldCheck, Timer } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

interface ConsentScreenProps {
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function ConsentScreen({ busy, onAccept, onDecline }: ConsentScreenProps) {
  return (
    <div className="public-shell">
      <header className="public-nav">
        <div className="public-nav-inner">
          <BrandMark showSimulatorBadge />
        </div>
      </header>

      <main className="centered-stage">
        <section className="consent-card" aria-labelledby="consent-heading">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: 'var(--aqua-tint)',
                color: 'var(--teal)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={26} />
            </div>
            <div>
              <span className="eyebrow">Privacy &amp; transparency</span>
              <h1 id="consent-heading" className="page-title" style={{ fontSize: 28 }}>
                Before we start
              </h1>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
            DataTank is a <strong>simulator</strong> with no real telecom connection. Here is
            exactly what your account stores and why:
          </p>

          <div className="consent-list">
            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Database size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>What is stored</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  Simulated daily MB usage, saved credit layers (with 30-day expiry dates), ledger
                  entries (saved, used, expired), and your auto-use setting.
                </div>
              </div>
            </div>

            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <EyeOff size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>What is never collected</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  No phone number, no SIM identity, no real network telemetry, no browsing history,
                  and no telecom credentials.
                </div>
              </div>
            </div>

            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Timer size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>Why we store it</div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  To settle past unsettled days cleanly, enforce the 10,240 MB cap, compute 7-day
                  forecasts, and export your CSV statement. You can delete your account anytime in
                  Settings.
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onDecline}>
              Continue without saving
            </button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={onAccept}>
              {busy ? 'Saving…' : 'Allow & continue'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
