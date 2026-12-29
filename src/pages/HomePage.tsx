import { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  getDaysLeft,
  getPlan,
  getSimBalanceMb,
  getSimCredits,
  type WalletWorld,
} from '../lib/walletEngine';

export type ProductPage =
  | 'home'
  | 'demo'
  | 'operator'
  | 'how-it-works'
  | 'security'
  | 'pilot'
  | 'signin';

interface HomePageProps {
  world: WalletWorld;
  onNavigate: (page: ProductPage) => void;
  onQuickSpend: (simId: string, amountMb: number) => void;
  onStartOperator: () => void;
}

export function HomePage({ world, onNavigate, onQuickSpend, onStartOperator }: HomePageProps) {
  const [simId, setSimId] = useState<'sim-1' | 'sim-2'>('sim-1');
  const sim = world.sims.find((s) => s.simId === simId) ?? world.sims[0];
  const plan = getPlan(world, sim.planId);
  const credits = getSimCredits(world, sim.simId, sim.today);
  const balanceMb = getSimBalanceMb(world, sim.simId, sim.today);

  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      {/* Product-first split hero with LIVE interactive tank */}
      <section className="hero-product">
        <div>
          <span className="accent-pill" style={{ marginBottom: 14 }}>
            B2B Data Wallet · Simulated API
          </span>
          <h1 className="hero-h1">Unused data, turned into customer loyalty.</h1>
          <p className="hero-sub">
            Try the working wallet and operator console right now. Every credit, debit, retry, and
            expiry runs on whole-MB rules with a replaceable mock operator API.
          </p>
          <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
            Hypothesis to test in one operator pilot — not a proven retention claim.
          </p>

          <div className="hero-cta-row">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('demo')}>
              Try the demo
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('pilot')}>
              Request a pilot
            </button>
          </div>

          <div className="facts-strip" aria-label="Default wallet rules">
            <span className="fact-chip">10,240 MB cap</span>
            <span className="fact-chip">30-day expiry</span>
            <span className="fact-chip">FIFO spend</span>
            <span className="fact-chip">Unique tx_id</span>
            <span className="fact-chip">No rupee value</span>
          </div>
        </div>

        {/* Live interactive product widget (no fake screenshot!) */}
        <div className="panel panel-interactive" aria-label="Live interactive wallet widget">
          <div className="panel-head">
            <div className="seg-group" role="tablist" aria-label="Choose SIM">
              <button
                type="button"
                role="tab"
                aria-selected={simId === 'sim-1'}
                className={`seg-btn ${simId === 'sim-1' ? 'active' : ''}`}
                onClick={() => setSimId('sim-1')}
              >
                SIM 1 · Fixed
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={simId === 'sim-2'}
                className={`seg-btn ${simId === 'sim-2' ? 'active warn' : ''}`}
                onClick={() => setSimId('sim-2')}
              >
                SIM 2 · Unlimited
              </button>
            </div>
            <span className="warn-pill">
              <AlertTriangle size={11} aria-hidden="true" /> Sample data
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <div>
              <div className="metric-label">{sim.slotLabel} · {sim.maskedMsisdn}</div>
              <div className="metric-val mono">
                {balanceMb.toLocaleString('en-IN')} MB
              </div>
            </div>
            <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
              {plan.isEligible ? `cap ${plan.capMb.toLocaleString('en-IN')} MB` : 'not eligible'}
            </span>
          </div>

          {!plan.isEligible ? (
            <div className="callout callout-warn">
              <span>
                <strong>Unlimited plans are excluded.</strong> Switch to SIM 1 or open Demo to
                change plans and test lifecycle states.
              </span>
            </div>
          ) : (
            <>
              <div className="tank-box" role="group" aria-label="Saved data layers">
                {credits.length === 0 ? (
                  <div className="mono" style={{ margin: 'auto', fontSize: 12.5, color: 'var(--muted)' }}>
                    Empty tank (0 MB)
                  </div>
                ) : (
                  credits.map((lot, idx) => {
                    const daysLeft = getDaysLeft(lot.expiresAt, sim.today);
                    const expiring = daysLeft <= 3;
                    const heightPct = Math.max(15, Math.round((lot.remainingMb / 10240) * 180));
                    return (
                      <button
                        key={lot.txId}
                        type="button"
                        className={`tank-layer-btn ${expiring ? 'amber' : idx % 2 === 0 ? 'deep' : 'teal'}`}
                        style={{ height: `${Math.min(44, heightPct)}%` }}
                        onClick={() => onNavigate('demo')}
                      >
                        <span>{lot.remainingMb} MB</span>
                        <span>{expiring ? `Exp ${daysLeft}d` : `${daysLeft}d left`}</span>
                      </button>
                    );
                  })
                )}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={balanceMb < 500}
                  onClick={() => onQuickSpend('sim-1', 500)}
                >
                  Use 500 MB (FIFO)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate('demo')}
                >
                  Open full Demo
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Direct product launcher cards (friendly, scannable, clickable!) */}
      <section className="grid-4" aria-label="Explore the product">
        <button
          type="button"
          className="metric-box"
          style={{ textAlign: 'left', border: '1px solid var(--border)' }}
          onClick={() => onNavigate('demo')}
        >
          <span className="accent-pill" style={{ width: 'fit-content', marginBottom: 6 }}>Subscriber</span>
          <span className="display" style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>
            Try Subscriber Demo
          </span>
          <span className="metric-label">Dual-SIM tank, FIFO redemption, fault testing</span>
        </button>

        <button
          type="button"
          className="metric-box"
          style={{ textAlign: 'left', border: '1px solid var(--border)' }}
          onClick={onStartOperator}
        >
          <span className="sim-pill" style={{ width: 'fit-content', marginBottom: 6 }}>Operator</span>
          <span className="display" style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>
            Operator Console
          </span>
          <span className="metric-label">Plan rules, retry queue, reconciliation, tickets</span>
        </button>

        <button
          type="button"
          className="metric-box"
          style={{ textAlign: 'left', border: '1px solid var(--border)' }}
          onClick={() => onNavigate('how-it-works')}
        >
          <span className="sim-pill" style={{ width: 'fit-content', marginBottom: 6 }}>Flow</span>
          <span className="display" style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>
            How it works
          </span>
          <span className="metric-label">Operator API → Validation → Ledger → App</span>
        </button>

        <button
          type="button"
          className="metric-box"
          style={{ textAlign: 'left', border: '1px solid var(--border)' }}
          onClick={() => onNavigate('security')}
        >
          <span className="sim-pill" style={{ width: 'fit-content', marginBottom: 6 }}>Trust</span>
          <span className="display" style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>
            Security &amp; privacy
          </span>
          <span className="metric-label">Roles, RLS, consent, audit trail, deletion</span>
        </button>
      </section>

      {/* Compact live workflow strip */}
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Four-step pipeline behind every MB</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('how-it-works')}
          >
            Inspect architecture
          </button>
        </div>
        <div className="grid-4">
          {[
            ['01', 'Operator API', 'Verified daily usage feed behind one replaceable interface.'],
            ['02', 'Validation', 'Checks cap, eligibility, redemption limit & unique tx_id.'],
            ['03', 'Wallet Ledger', 'Row-locked credits, pending debits, retries & refunds.'],
            ['04', 'Subscriber App', 'Shows saved MB, expiry warnings & honest offline states.'],
          ].map(([num, title, desc]) => (
            <div key={num} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>{num}</span>
              <strong style={{ fontSize: 15, color: 'var(--text)' }}>{title}</strong>
              <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Friendly quick pilot bar */}
      <section
        className="panel"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, maxWidth: '58ch' }}>
          <CheckCircle2 size={20} color="#19C3B1" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <strong className="display" style={{ fontSize: 16 }}>
              Start small with one eligible prepaid cohort
            </strong>
            <div style={{ fontSize: 13.5, color: 'var(--muted)', marginTop: 2 }}>
              Sandbox API integration, operator-defined rules, and open pilot pricing structure (no
              invented prices or compliance claims).
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('pilot')}>
          Request a pilot
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
