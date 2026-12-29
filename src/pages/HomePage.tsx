import { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, X } from 'lucide-react';

interface PreviewLayer {
  id: string;
  label: string;
  savedMb: number;
  expiresInDays: number;
  txId: string;
}

const INITIAL_LAYERS: PreviewLayer[] = [
  { id: 'sim1-d1', label: '01 Dec', savedMb: 800, expiresInDays: 2, txId: 'crd-sim1-20261201' },
  { id: 'sim1-d2', label: '12 Dec', savedMb: 900, expiresInDays: 14, txId: 'crd-sim1-20261212' },
  { id: 'sim1-d3', label: '26 Dec', savedMb: 1000, expiresInDays: 28, txId: 'crd-sim1-20261226' },
  { id: 'sim1-d4', label: '27 Dec', savedMb: 1200, expiresInDays: 29, txId: 'crd-sim1-20261227' },
];

interface LedgerPreviewRow {
  txId: string;
  event: 'credit_saved' | 'debit_confirmed' | 'debit_pending' | 'debit_refunded' | 'credit_expired';
  amountMb: number;
  sim: string;
  status: string;
}

const INITIAL_LEDGER: LedgerPreviewRow[] = [
  { txId: 'crd-sim1-20261227', event: 'credit_saved', amountMb: 1200, sim: 'SIM 1', status: 'Settled' },
  { txId: 'deb-sim1-8f2a9c', event: 'debit_refunded', amountMb: 500, sim: 'SIM 1', status: 'Returned after timeout' },
  { txId: 'deb-sim1-4b91e0', event: 'debit_confirmed', amountMb: 320, sim: 'SIM 1', status: 'Operator confirmed' },
  { txId: 'crd-sim1-20261201', event: 'credit_saved', amountMb: 800, sim: 'SIM 1', status: 'Expires in 2d' },
];

export function HomePage() {
  const [layers, setLayers] = useState<PreviewLayer[]>(INITIAL_LAYERS);
  const [ledger, setLedger] = useState<LedgerPreviewRow[]>(INITIAL_LEDGER);
  const [selectedId, setSelectedId] = useState<string>('sim1-d1');
  const [notice, setNotice] = useState<string | null>(null);

  const totalMb = layers.reduce((sum, l) => sum + l.savedMb, 0);
  const selectedLayer = layers.find((l) => l.id === selectedId) ?? layers[0] ?? null;

  const notifyPhase = (label: string) => {
    setNotice(`${label} opens in Phases 3–5. Phase 2 is Home + DESIGN.md approval only.`);
  };

  const handlePreviewUse500 = () => {
    if (totalMb < 500) return;
    let remaining = 500;
    const nextLayers = layers
      .map((l) => {
        if (remaining <= 0) return l;
        const take = Math.min(l.savedMb, remaining);
        remaining -= take;
        return { ...l, savedMb: l.savedMb - take };
      })
      .filter((l) => l.savedMb > 0);

    const newTx = `deb-sim1-${Math.random().toString(16).slice(2, 8)}`;
    setLayers(nextLayers);
    setLedger((prev) => [
      { txId: newTx, event: 'debit_confirmed', amountMb: 500, sim: 'SIM 1', status: 'Sample debit (FIFO)' },
      ...prev.slice(0, 3),
    ]);
    if (nextLayers.length > 0 && !nextLayers.some((l) => l.id === selectedId)) {
      setSelectedId(nextLayers[0].id);
    }
  };

  const handlePreviewReset = () => {
    setLayers(INITIAL_LAYERS);
    setLedger(INITIAL_LEDGER);
    setSelectedId('sim1-d1');
  };

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" className="wordmark" aria-label="DataTank home">
            <svg
              className="wordmark-mark"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#101415" stroke="#1F2728" strokeWidth="1.5" />
              <rect x="6" y="13" width="12" height="5" rx="1.5" fill="#19C3B1" />
              <rect x="6" y="7" width="12" height="4" rx="1.5" fill="#19C3B1" fillOpacity="0.4" />
            </svg>
            <span>DataTank</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#workflow">How it works</a>
            <a href="#preview">Demo</a>
            <button type="button" onClick={() => notifyPhase('Operator console')}>
              Operator
            </button>
            <a href="#modules">Architecture</a>
            <a href="#pilot">Pilot</a>
          </nav>

          <div className="header-right">
            <span className="sim-tag">Simulated API</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => notifyPhase('Sign in')}
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* ── Hero ────────────────────────────────────────────────────────── */}
        <section className="hero">
          <div className="wrap">
            <h1 className="hero-h1">Unused data, turned into customer loyalty.</h1>
            <p className="hero-lead">
              A B2B data wallet prototype that lets telecom and virtual operators bank eligible
              unused daily mobile data per SIM and redeem it later under configurable plan rules.
              Framed as a hypothesis to test in one operator pilot — not a proven retention claim.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth' });
                  notifyPhase('Full interactive Demo (/demo)');
                }}
              >
                Try the demo
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => notifyPhase('Pilot request (/pilot)')}
              >
                Request a pilot
              </button>
            </div>
            <p className="hero-note">
              Prototype notice: uses a simulated operator API. No live telecom connection, no
              rupee value assigned to data.
            </p>

            {/* Thin row of facts */}
            <div className="facts-row" aria-label="Core system defaults">
              <div className="fact-cell">
                <span className="fact-value">Whole MB</span>
                <span className="fact-label">Zero currency conversion</span>
              </div>
              <div className="fact-cell">
                <span className="fact-value">10,240 MB</span>
                <span className="fact-label">Default wallet cap</span>
              </div>
              <div className="fact-cell">
                <span className="fact-value">30 days</span>
                <span className="fact-label">Default credit validity</span>
              </div>
              <div className="fact-cell">
                <span className="fact-value">Unique tx_id</span>
                <span className="fact-label">Idempotent credits &amp; debits</span>
              </div>
              <div className="fact-cell">
                <span className="fact-value">Per SIM</span>
                <span className="fact-label">Dual-SIM explicit enrolment</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Annotated Product Preview (Sample data) ─────────────────────── */}
        <section id="preview" className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-h2">One ledger for the subscriber tank and operator ops</h2>
              <p className="section-copy">
                Interactive preview using sample data. Select a layer or deduct 500 MB to inspect
                earliest-expiry-first (FIFO) accounting.
              </p>
            </div>

            <div className="preview-frame" aria-label="Interactive wallet and ledger preview">
              <div className="preview-bar">
                <span>SIM 1 · •••• 4102 · Prepaid Fixed-Quota Plan (Eligible)</span>
                <span className="warn-tag">
                  <AlertTriangle size={12} aria-hidden="true" />
                  Sample data · Simulated API
                </span>
              </div>

              <div className="preview-body">
                {/* Left: Flat layered data tank */}
                <div className="tank-pane">
                  <div className="tank-head">
                    <div>
                      <div className="fact-label">Live wallet balance</div>
                      <div className="tank-total mono">{totalMb.toLocaleString('en-IN')} MB</div>
                    </div>
                    <span className="fact-label mono">/ 10,240 MB</span>
                  </div>

                  <div className="tank-vessel" role="group" aria-label="Saved data layers ordered soonest expiry first">
                    {layers.length === 0 ? (
                      <div
                        className="mono"
                        style={{
                          margin: 'auto',
                          fontSize: 12,
                          color: 'var(--muted)',
                          textAlign: 'center',
                        }}
                      >
                        Tank empty (0 MB)
                      </div>
                    ) : (
                      layers.map((layer, idx) => {
                        const isExpiring = layer.expiresInDays <= 3;
                        const pct = Math.max(12, Math.round((layer.savedMb / 10240) * 100 * 1.9));
                        const tone = isExpiring
                          ? 'tank-layer-amber'
                          : idx % 2 === 0
                            ? 'tank-layer-deep'
                            : 'tank-layer-teal';

                        return (
                          <button
                            key={layer.id}
                            type="button"
                            className={`tank-layer ${tone} ${selectedLayer?.id === layer.id ? 'active' : ''}`}
                            style={{ height: `${Math.min(42, pct)}%` }}
                            onClick={() => setSelectedId(layer.id)}
                            aria-label={`${layer.label}: ${layer.savedMb} MB, expires in ${layer.expiresInDays} days`}
                          >
                            <span>{layer.savedMb} MB</span>
                            <span>
                              {isExpiring ? `Exp ${layer.expiresInDays}d` : `${layer.expiresInDays}d`}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {selectedLayer && (
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.45 }}>
                      <strong style={{ color: 'var(--text)' }}>{selectedLayer.label}</strong> ·{' '}
                      <span className="mono">{selectedLayer.savedMb} MB</span> remaining ·{' '}
                      {selectedLayer.expiresInDays <= 3 ? (
                        <span style={{ color: 'var(--warn)', fontWeight: 600 }}>
                          Expiring in {selectedLayer.expiresInDays}d (spent first)
                        </span>
                      ) : (
                        <span>Expires in {selectedLayer.expiresInDays}d</span>
                      )}
                    </div>
                  )}

                  <div className="tank-controls">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      disabled={totalMb < 500}
                      onClick={handlePreviewUse500}
                    >
                      Use 500 MB (FIFO)
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handlePreviewReset}
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Right: Operator ledger snapshot */}
                <div className="ledger-pane">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>Recent wallet ledger</span>
                    <span className="accent-tag">Operator record = source of truth</span>
                  </div>

                  <div className="ledger-table-wrap">
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>Transaction ID</th>
                          <th>Event</th>
                          <th>SIM</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ledger.map((row) => (
                          <tr key={row.txId}>
                            <td className="mono" style={{ color: 'var(--muted)' }}>
                              {row.txId}
                            </td>
                            <td className="mono">{row.event}</td>
                            <td>{row.sim}</td>
                            <td className="mono">
                              {row.event === 'credit_saved' || row.event === 'debit_refunded'
                                ? '+'
                                : '−'}
                              {row.amountMb} MB
                            </td>
                            <td>
                              {row.event === 'debit_refunded' || row.status.includes('Expires') ? (
                                <span className="warn-tag">
                                  <AlertTriangle size={11} aria-hidden="true" />
                                  {row.status}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--muted)' }}>{row.status}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p style={{ margin: 'auto 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                    Recording a ledger row does not transfer data by itself. Redemptions remain{' '}
                    <span className="mono">pending</span> until the operator API confirms; on
                    timeout or failure, data retries and returns to the wallet.
                  </p>
                </div>
              </div>
            </div>

            {/* Numbered annotation notes (1–4) */}
            <div className="notes-grid" aria-label="Product preview notes">
              <div className="note-item">
                <span className="note-num">01</span>
                <span className="note-title">Per-SIM eligibility</span>
                <p className="note-desc">
                  Dual-SIM users enrol one SIM explicitly. Unlimited plans are excluded from
                  rollover credits.
                </p>
              </div>
              <div className="note-item">
                <span className="note-num">02</span>
                <span className="note-title">FIFO expiry layers</span>
                <p className="note-desc">
                  Soonest-expiring layer sits at the bottom and highlights amber with an explicit
                  text label within 3 days.
                </p>
              </div>
              <div className="note-item">
                <span className="note-num">03</span>
                <span className="note-title">Pending, retry, refund</span>
                <p className="note-desc">
                  Failed or timed-out redemptions retry automatically; exhausted retries return the
                  exact MB slices to the tank.
                </p>
              </div>
              <div className="note-item">
                <span className="note-num">04</span>
                <span className="note-title">Idempotent ledger</span>
                <p className="note-desc">
                  Every credit and debit holds a unique <span className="mono">tx_id</span>,
                  preventing double credits or duplicate debits on replay.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Workflow Diagram ────────────────────────────────────────────── */}
        <section id="workflow" className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-h2">How data moves end to end</h2>
              <p className="section-copy">
                The mock operator API sits behind a single replaceable interface so an authorised
                operator integration can replace it during a pilot.
              </p>
            </div>

            <div className="pipeline" role="list">
              <div className="pipe-step" role="listitem">
                <div className="pipe-step-head">
                  <span>STEP 1</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
                <h3 className="pipe-title">Operator API</h3>
                <p className="pipe-desc">
                  Authorised billing feed supplies verified daily allowance and usage. Device
                  tracking (Android <span className="mono">NetworkStatsManager</span> / iOS API) is
                  used for estimates only.
                </p>
              </div>

              <div className="pipe-step" role="listitem">
                <div className="pipe-step-head">
                  <span>STEP 2</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
                <h3 className="pipe-title">Validation</h3>
                <p className="pipe-desc">
                  Server-side logic checks plan eligibility, wallet cap (10,240 MB), daily
                  redemption limits, off-peak rules, and unique <span className="mono">tx_id</span>{' '}
                  idempotency.
                </p>
              </div>

              <div className="pipe-step" role="listitem">
                <div className="pipe-step-head">
                  <span>STEP 3</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
                <h3 className="pipe-title">Wallet ledger</h3>
                <p className="pipe-desc">
                  Transactional PostgreSQL functions with row locks and RLS record credits, pending
                  debits, confirmations, refunds, and expiries.
                </p>
              </div>

              <div className="pipe-step" role="listitem">
                <div className="pipe-step-head">
                  <span>STEP 4</span>
                  <span>UI</span>
                </div>
                <h3 className="pipe-title">Subscriber app</h3>
                <p className="pipe-desc">
                  Displays saved MB, expiry dates, transaction history, and redemption status. When
                  no operator link exists, redemption is marked unavailable.
                </p>
              </div>
            </div>

            <p className="policy-note">
              Prototype stack: AWS Amplify Gen 3 (PostgreSQL, built-in auth, Data API, RLS).
              Reference production operator architecture can map the same{' '}
              <span className="mono">OperatorAdapter</span> contract to API Gateway, Lambda,
              DynamoDB or PostgreSQL, Cognito OTP, KMS, MFA, and CloudWatch.
            </p>
          </div>
        </section>

        {/* ── Operator vs Subscriber Benefits + Proposed Policies ─────────── */}
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-h2">Built around operator economics and subscriber clarity</h2>
            </div>

            <div className="split-list">
              <div>
                <h3 className="list-heading">For operators and MVNOs</h3>
                <ul className="plain-list">
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Pilot-first adoption:</strong> start with one eligible prepaid cohort
                      and sandbox API before broader rollout.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Congestion controls:</strong> configurable cap, daily redemption
                      limit, and optional off-peak scheduling.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Lower dispute cost:</strong> unique transaction IDs, retry queue,
                      reconciliation checks, and support ticket console.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>No currency liability:</strong> balances stay in whole MB units per
                      plan rule, never converted to fixed currency value.
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="list-heading">For subscribers</h3>
                <ul className="plain-list">
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Transparent limits:</strong> wallet cap and expiry dates visible at
                      all times, with amber warnings 3 days prior.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Dual-SIM choice:</strong> pick which SIM enrols without mixing usage
                      across numbers.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Safe failed redemptions:</strong> offline or failed requests queue,
                      retry, and return unused MB if unconfirmed.
                    </span>
                  </li>
                  <li>
                    <Check size={17} color="#19C3B1" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                    <span>
                      <strong>Honest fallback:</strong> missing operator link shows tracking
                      estimates only and disables redemption.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Proposed congestion policy windows */}
            <div className="policy-grid">
              <div className="ledger-table-wrap">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Time window</th>
                      <th>Proposed redemption policy</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="mono">06:00 – 10:00</td>
                      <td>Normal</td>
                      <td style={{ color: 'var(--muted)' }}>Standard daily redemption limit</td>
                    </tr>
                    <tr>
                      <td className="mono">10:00 – 17:00</td>
                      <td>Normal</td>
                      <td style={{ color: 'var(--muted)' }}>Standard daily redemption limit</td>
                    </tr>
                    <tr>
                      <td className="mono">17:00 – 22:00</td>
                      <td>Operator-defined limits</td>
                      <td style={{ color: 'var(--muted)' }}>Optional peak throttling or cap</td>
                    </tr>
                    <tr>
                      <td className="mono">22:00 – 06:00</td>
                      <td>Optional off-peak incentives</td>
                      <td style={{ color: 'var(--muted)' }}>Bonus allowance, operator approved</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <p className="policy-note">
              Proposed policy examples only — not existing operator restrictions.
            </p>
          </div>
        </section>

        {/* ── Six Core Modules & Edge Cases ───────────────────────────────── */}
        <section id="modules" className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="section-h2">Six core modules and real edge cases</h2>
              <p className="section-copy">
                Every lifecycle failure mode is handled explicitly in the data model before any
                live operator integration.
              </p>
            </div>

            <table className="module-table">
              <tbody>
                <tr>
                  <td>1. Smart Data Tracker</td>
                  <td>
                    Monitors daily consumption per SIM. Device tracking serves as an estimate only;
                    operator billing records govern credits.
                  </td>
                </tr>
                <tr>
                  <td>2. Unused Data Calculator</td>
                  <td>
                    Computes eligible whole-MB surplus using operator plan rules; unlimited plans
                    are excluded by database constraint.
                  </td>
                </tr>
                <tr>
                  <td>3. Digital Data Wallet</td>
                  <td>
                    Stores FIFO credit layers with cap (10,240 MB) and validity (30 days). Plan
                    changes apply new rules going forward.
                  </td>
                </tr>
                <tr>
                  <td>4. Data Redemption</td>
                  <td>
                    Requests remain pending until confirmed. Offline or failed calls retry, then
                    refund to the wallet on exhausted retries.
                  </td>
                </tr>
                <tr>
                  <td>5. Security &amp; Verification</td>
                  <td>
                    Separate operator and subscriber roles, RLS, server-side balance functions,
                    number-change reverification, and zero-transfer porting without operator
                    agreement. No legal compliance claims.
                  </td>
                </tr>
                <tr>
                  <td>6. Analytics Dashboard</td>
                  <td>
                    Tracks saved, redeemed, and expired GB (sample data), failed transactions,
                    reconciliation checks, and support tickets.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Pilot CTA ───────────────────────────────────────────────────── */}
        <section id="pilot" className="section" style={{ paddingBottom: 0, borderBottom: 'none' }}>
          <div className="wrap cta-section" style={{ borderTop: 'none', paddingTop: 0 }}>
            <div style={{ maxWidth: '52ch' }}>
              <h2 className="section-h2">Start with one eligible prepaid cohort.</h2>
              <p className="section-copy">
                Explore the simulated subscriber tank and operator console now, or scope a sandbox
                pilot with open, operator-agreed pricing.
              </p>
            </div>
            <div className="hero-actions" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth' });
                  notifyPhase('Full interactive Demo (/demo)');
                }}
              >
                Try the demo
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => notifyPhase('Pilot request (/pilot)')}
              >
                Request a pilot
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <span>
            DataTank — Prototype with a simulated operator API. No telecom brands, invented
            customers, testimonials, statistics, or legal compliance claims.
          </span>
          <span className="mono">MIT License · Phase 2 review</span>
        </div>
      </footer>

      {notice && (
        <div className="notice-banner" role="status" aria-live="polite">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 32, padding: '0 8px' }}
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
