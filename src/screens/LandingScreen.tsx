import { ArrowRight, CheckCircle2, Clock, Database, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { DataTank } from '../components/DataTank';
import { buildSnapshot, createSeededDemoStore } from '../lib/rules';
import { getIstToday } from '../lib/format';

interface LandingScreenProps {
  onTryDemo: () => void;
  onSignUp: () => void;
  onSignIn: () => void;
  busy: boolean;
}

const PREVIEW_TODAY = getIstToday();
const PREVIEW_SNAPSHOT = buildSnapshot(createSeededDemoStore('landing-preview', PREVIEW_TODAY), PREVIEW_TODAY);

export function LandingScreen({ onTryDemo, onSignUp, onSignIn, busy }: LandingScreenProps) {
  return (
    <div className="public-shell">
      <header className="public-nav">
        <div className="public-nav-inner">
          <BrandMark showSimulatorBadge />
          <div className="public-nav-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onSignIn}>
              Sign in
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSignUp}>
              Sign up
            </button>
          </div>
        </div>
      </header>

      <main className="landing-container">
        {/* Split hero */}
        <section className="hero-grid" aria-labelledby="hero-heading">
          <div>
            <span className="badge badge-teal">Simulator · No real telecom connection</span>
            <h1 id="hero-heading" className="hero-title">
              Save unused daily data. <span>Spend it when it matters.</span>
            </h1>
            <p className="hero-copy">
              Fixed daily mobile data disappears at midnight. DataTank models a transparent virtual
              wallet that banks leftover MB automatically, tracks 30-day expiry in layers, and
              deducts oldest credits first.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={onTryDemo}
              >
                <Sparkles size={17} />
                {busy ? 'Creating demo wallet…' : 'Try the demo'}
                <ArrowRight size={17} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onSignUp}>
                Create account
              </button>
            </div>
            <div className="hero-meta">
              <span className="hero-meta-item">
                <CheckCircle2 size={15} color="#0B4F55" /> One-click isolated demo
              </span>
              <span className="hero-meta-item">
                <CheckCircle2 size={15} color="#0B4F55" /> No email check required
              </span>
              <span className="hero-meta-item">
                <CheckCircle2 size={15} color="#0B4F55" /> Zero telecom brands
              </span>
            </div>
          </div>

          <div className="hero-preview-card" aria-label="Interactive DataTank preview">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <div>
                <div className="eyebrow">Live wallet preview</div>
                <div className="tabular" style={{ fontSize: 28, fontWeight: 800, marginTop: 2 }}>
                  3,900 MB saved
                </div>
              </div>
              <span className="badge badge-amber">800 MB expires soon</span>
            </div>
            <DataTank credits={PREVIEW_SNAPSHOT.credits} today={PREVIEW_TODAY} compact />
          </div>
        </section>

        {/* Core formula strip */}
        <section className="formula-banner" aria-label="Settlement rule formula">
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#88ece0',
              }}
            >
              Deterministic whole-MB accounting
            </div>
            <h2 style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 800 }}>
              Every unsettled day runs once, oldest first — no scheduler needed.
            </h2>
          </div>
          <div className="formula-code tabular">
            credit = max(0, min(2048 − used, 10240 − balance))
          </div>
        </section>

        {/* Feature pillars */}
        <section className="feature-grid" aria-label="Key capabilities">
          <article className="card">
            <div className="feature-icon">
              <Layers size={22} />
            </div>
            <h3 className="section-title">Layered FIFO expiry</h3>
            <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>
              Each saved day forms one tank layer valid for 30 days. Today&apos;s 2,048 MB quota is
              always spent first, followed by saved credits soonest expiry first.
            </p>
          </article>

          <article className="card">
            <div className="feature-icon">
              <Clock size={22} />
            </div>
            <h3 className="section-title">Asia/Kolkata day boundaries</h3>
            <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>
              When you open the app or spend data, past unsettled days since signup settle
              automatically using the live balance on each day.
            </p>
          </article>

          <article className="card">
            <div className="feature-icon">
              <ShieldCheck size={22} />
            </div>
            <h3 className="section-title">Row-locked Postgres security</h3>
            <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>
              All writes run inside transactional PostgreSQL functions with row locks and
              row-level security. The browser can never edit balances directly.
            </p>
          </article>

          <article className="card">
            <div className="feature-icon">
              <Database size={22} />
            </div>
            <h3 className="section-title">Forecast &amp; CSV statement</h3>
            <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>
              Inspect saved, used, and expired entries by date, export safe CSV statements, and
              view plain 7-day arithmetic estimates.
            </p>
          </article>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>
            <strong>DataTank</strong> — Simulator only. No real telecom connection, no operator
            branding.
          </span>
          <span>Built on AWS Amplify Gen 3 · PostgreSQL · React + TypeScript · MIT License</span>
        </div>
      </footer>
    </div>
  );
}
