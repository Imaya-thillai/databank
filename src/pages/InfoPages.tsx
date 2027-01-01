import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import type { WalletWorld } from '../lib/walletEngine';

export function HowItWorksPage() {
  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 className="page-h1">How it works</h1>
        <p className="page-desc">
          End-to-end architecture connecting verified operator billing records to a transparent,
          idempotent subscriber data wallet.
        </p>
      </div>

      <section className="panel">
        <h2 className="panel-title">Operator API → Validation → Wallet Ledger → Subscriber App</h2>
        <div className="grid-4">
          {[
            ['1. Operator API', 'Authorised feed delivers daily quota & usage. Mocked behind OperatorAdapter in this prototype.'],
            ['2. Validation', 'Checks plan eligibility (no unlimited plans), 10,240 MB cap, daily limit & unique tx_id.'],
            ['3. Wallet Ledger', 'PostgreSQL transactional functions with row locks store credits, pending debits & refunds.'],
            ['4. Subscriber App', 'Shows saved MB, expiry dates & status. Missing operator link shows estimates only.'],
          ].map(([title, desc]) => (
            <div key={title} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ color: 'var(--accent)', fontSize: 14 }}>{title}</strong>
              <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Key technical constraints &amp; edge cases</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Handled behavior</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600 }}>Android / iOS usage tracking</td>
                <td style={{ color: 'var(--muted)' }}>
                  Android <span className="mono">NetworkStatsManager</span> and iOS operator APIs
                  supply estimates only. Final unused MB comes from operator billing records.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Dual SIM devices</td>
                <td style={{ color: 'var(--muted)' }}>
                  Each SIM is tracked under its own <span className="mono">sim_id</span> so users
                  choose explicitly which SIM to enrol.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Redemption failure / timeout</td>
                <td style={{ color: 'var(--muted)' }}>
                  Starts <span className="mono">pending</span>, retries on timeout/error, and
                  refunds exact reserved FIFO slices back to the wallet if retries exhaust.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Duplicate operator reply</td>
                <td style={{ color: 'var(--muted)' }}>
                  Unique <span className="mono">tx_id</span> makes replays idempotent — never
                  double-credits or double-debits.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Plan / number / porting</td>
                <td style={{ color: 'var(--muted)' }}>
                  Plan change applies new rules forward; number change requires reverification;
                  porting transfers 0 MB without an operator agreement.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Prototype vs. production reference architecture</h2>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', maxWidth: '72ch' }}>
          This live prototype runs on <strong>AWS Amplify Gen 3</strong> (PostgreSQL, built-in
          email/password auth, Data API, and row-level security) inside the free Basic tier. A
          production operator pilot can map the same <span className="mono">OperatorAdapter</span>{' '}
          contract onto API Gateway, Lambda, DynamoDB or PostgreSQL, Amazon Cognito (SMS OTP), KMS
          encryption, MFA, and CloudWatch monitoring.
        </p>
      </section>

      <section className="panel">
        <h2 className="panel-title">Phase-0 fallback: vouchers &amp; non-cash partner perks</h2>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', maxWidth: '72ch' }}>
          Third-party apps cannot pause expiration or move cellular MB on their own without an
          operator API. When no carrier link exists, DataTank disables raw MB redemption and can
          instead issue <strong>non-cash partner perk tickets</strong> based on estimated unused
          usage — keeping zero rupee value attached to raw megabytes.
        </p>
      </section>
    </div>
  );
}

export function SecurityPage({ world }: { world: WalletWorld }) {
  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 className="page-h1">Security &amp; privacy</h1>
        <p className="page-desc">
          Prototype security posture: informed consent, minimal data collection, server-side
          balance integrity, separate roles, and auditable history.
        </p>
      </div>

      <div className="callout callout-warn">
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>No legal compliance claim:</strong> DataTank is a prototype with a simulated
            operator API. Applicable privacy and telecom regulations (including DPDP considerations)
            must be reviewed with legal counsel before any live pilot.
          </span>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Controls built into the prototype</h2>
            <ShieldCheck size={18} color="#19C3B1" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--muted)' }}>
            <div><strong style={{ color: 'var(--text)' }}>Server-side balance writes:</strong> direct browser edits to usage, credits, or ledger are denied (SELECT-only grants).</div>
            <div><strong style={{ color: 'var(--text)' }}>Row-level security:</strong> each user reads only their own rows; operator ops require the <span className="mono">operator</span> role.</div>
            <div><strong style={{ color: 'var(--text)' }}>Rate limiting:</strong> throttles sign-in, pilot form submissions, and repeated retries.</div>
            <div><strong style={{ color: 'var(--text)' }}>Minimal data &amp; deletion:</strong> informed consent before enrolment, account wipe path, zero secrets in Git.</div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Planned for production pilots</h2>
            <Lock size={18} color="#9AA6A4" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--muted)' }}>
            <div><strong style={{ color: 'var(--text)' }}>SMS OTP verification:</strong> replaces email sign-in via Amazon Cognito or operator identity provider.</div>
            <div><strong style={{ color: 'var(--text)' }}>KMS encryption &amp; MFA:</strong> sensitive history encrypted with managed keys; MFA for operator role changes.</div>
            <div><strong style={{ color: 'var(--text)' }}>Anomaly &amp; CloudWatch alerts:</strong> rate spikes, repeated failed redemptions, and reconciliation drift.</div>
          </div>
        </section>
      </div>

      <section className="panel">
        <h2 className="panel-title">Audit trail (sample)</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Role</th>
                <th>Action</th>
                <th>Target</th>
                <th>Summary</th>
              </tr>
            </thead>
            <tbody>
              {world.auditLog.slice(0, 8).map((entry) => (
                <tr key={entry.id}>
                  <td className="mono">{entry.date}</td>
                  <td><span className="sim-pill">{entry.actorRole}</span></td>
                  <td className="mono">{entry.action}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{entry.targetId}</td>
                  <td style={{ color: 'var(--muted)' }}>{entry.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function PilotPage({
  onSubmitPilot,
}: {
  onSubmitPilot: (data: { name: string; workEmail: string; organization: string; simBand: string; notes: string }) => string | null;
}) {
  const [name, setName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [simBand, setSimBand] = useState('Under 100k SIMs (cohort)');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onSubmitPilot({ name, workEmail, organization, simBand, notes });
    if (err) {
      setError(err);
      return;
    }
    setSubmitted(true);
    setName('');
    setWorkEmail('');
    setOrganization('');
    setNotes('');
  };

  return (
    <div className="page-view" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 className="page-h1">Request a pilot</h1>
        <p className="page-desc">
          Validate the retention hypothesis on one eligible prepaid cohort using a sandbox operator
          API.
        </p>
      </div>

      <div className="grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="panel">
            <h2 className="panel-title">Proposed pilot scope</h2>
            <div style={{ fontSize: 14, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>• Single eligible fixed-quota prepaid plan (unlimited plans excluded)</div>
              <div>• Sandbox API integration behind <span className="mono">OperatorAdapter</span></div>
              <div>• Configured cap, validity window, and daily redemption limit</div>
              <div>• Reconciliation &amp; support ticket review at end of pilot window</div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Success measures (to evaluate)</h2>
            <div style={{ fontSize: 14, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>• Enrolment rate inside eligible cohort (no invented target claimed)</div>
              <div>• Redemption confirmation rate vs. retry/refund count</div>
              <div>• Support ticket volume for balance mismatches</div>
              <div>• Peak-hour load impact under operator-defined policies</div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Three monetization models (open, proposed)</h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
              No fixed prices, revenue-share percentages, or lift claims are stated as fact. Options
              to validate with one operator pilot:
            </p>
            <div style={{ fontSize: 14, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <strong style={{ color: 'var(--text)' }}>Model A — Partner Perk Marketplace (lowest friction):</strong>{' '}
                users exchange expiring MB for generic sponsor-funded non-cash perks; zero extra
                peak-hour network load.
              </div>
              <div>
                <strong style={{ color: 'var(--text)' }}>Model C — Enterprise Team Data Pool (B2B SaaS):</strong>{' '}
                companies pool unused daily MB across field/fleet seats and allocate to high-usage
                agents on a per-seat monthly model.
              </div>
              <div>
                <strong style={{ color: 'var(--text)' }}>Model B — Early Vault Unlock fee (higher UX risk):</strong>{' '}
                optional micro-fee to unlock locked rollover early; flagged honestly because charging
                to access already-paid data can create subscriber backlash.
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Go-to-market roadmap (white-label B2B SDK)</h2>
            <div style={{ fontSize: 14, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>• <strong>Phase 1 (Prototype):</strong> mock <span className="mono">OperatorAdapter</span> + interactive tank &amp; console</div>
              <div>• <strong>Phase 2 (Single-circle pilot):</strong> sandbox OCS API integration on one eligible fixed-quota cohort</div>
              <div>• <strong>Phase 3 (Commercial agreement):</strong> operator-approved fee or rev-share terms based on pilot evidence</div>
            </div>
          </section>
        </div>

        <form className="panel" onSubmit={handleSubmit}>
          <h2 className="panel-title">Pilot inquiry (rate-limited demo form)</h2>
          {submitted && (
            <div className="callout callout-accent">
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <CheckCircle2 size={17} color="#19C3B1" />
                <span>Saved locally in this prototype session. No external email was sent.</span>
              </div>
            </div>
          )}
          {error && <div className="callout callout-warn">{error}</div>}
          <label className="field">
            <span className="field-label">Full name</span>
            <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
          <label className="field">
            <span className="field-label">Work email</span>
            <input className="input" type="email" required value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} placeholder="name@operator.example" />
          </label>
          <label className="field">
            <span className="field-label">Organization</span>
            <input className="input" required value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Telecom / MVNO name" />
          </label>
          <label className="field">
            <span className="field-label">Estimated pilot cohort</span>
            <select className="select" value={simBand} onChange={(e) => setSimBand(e.target.value)}>
              <option>Under 100k SIMs (cohort)</option>
              <option>100k – 1M SIMs</option>
              <option>Over 1M SIMs</option>
              <option>Sandbox / evaluation only</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Goals or questions</span>
            <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Plan eligibility rules, API sandbox readiness…" />
          </label>
          <button type="submit" className="btn btn-primary">
            Submit pilot request
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

export function SignInPage({ onDemoLogin }: { onDemoLogin: (role: 'subscriber' | 'operator') => void }) {
  return (
    <div className="page-view" style={{ maxWidth: 460, margin: '24px auto', width: '100%' }}>
      <div className="panel">
        <h1 className="page-h1" style={{ fontSize: 26 }}>Sign in</h1>
        <p className="page-desc" style={{ fontSize: 14 }}>
          Demo uses email/password auth via AWS Amplify Gen 3. SMS OTP (e.g., Amazon Cognito) is
          listed as a later production pilot step.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => onDemoLogin('subscriber')}>
          Enter as Demo Subscriber
          <ArrowRight size={16} />
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => onDemoLogin('operator')}>
          Enter as Operator Console Demo
        </button>
      </div>
    </div>
  );
}
