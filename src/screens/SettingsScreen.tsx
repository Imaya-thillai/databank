import { AlertTriangle, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { Switch } from '../components/Switch';
import { formatMB } from '../lib/format';
import type { AuthSessionUser, WalletSnapshot } from '../types/datatank';

interface SettingsScreenProps {
  user: AuthSessionUser;
  snapshot: WalletSnapshot;
  busy: boolean;
  onToggleAutoUse: (next: boolean) => void;
  onToggleConsent: (next: boolean) => void;
  onSignOut: () => void;
  onRequestDeleteAccount: () => void;
}

export function SettingsScreen({
  user,
  snapshot,
  busy,
  onToggleAutoUse,
  onToggleConsent,
  onSignOut,
  onRequestDeleteAccount,
}: SettingsScreenProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 820 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="eyebrow">Preferences &amp; account</span>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Control automatic saved-data spending, privacy consent, and account lifecycle.
          </p>
        </div>
      </div>

      {/* Wallet Preferences */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Auto-use saved data</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              Automatically spend earliest-expiring saved credits after today&apos;s 2,048 MB quota
              runs out. When off, spending past quota is rejected.
            </div>
          </div>
          <Switch
            checked={snapshot.auto_use_saved}
            label="Auto-use saved data"
            onChange={onToggleAutoUse}
          />
        </div>

        <div style={{ height: 1, background: 'var(--border)' }} />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Simulation consent</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              Confirms you understand DataTank stores simulated MB usage and no real telecom data.
            </div>
          </div>
          <Switch
            checked={snapshot.consent_granted}
            label="Simulation consent"
            onChange={onToggleConsent}
          />
        </div>
      </section>

      {/* Rules summary */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={18} color="#0B4F55" />
          <h2 className="section-title">Wallet rules (whole MB)</h2>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
          }}
        >
          {[
            ['Daily quota', formatMB(snapshot.quota_mb)],
            ['Wallet cap', formatMB(snapshot.cap_mb)],
            ['Credit validity', `${snapshot.validity_days} days`],
            ['Day boundary', snapshot.timezone],
          ].map(([label, value]) => (
            <div key={label} className="card-subtle">
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-subtle)' }}>
                {label}
              </div>
              <div className="tabular" style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Account */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h2 className="section-title">Account</h2>
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 4 }}>
            Signed in as <strong>{user.name}</strong> ({user.email}) ·{' '}
            {user.isDemo ? 'Demo account' : 'Standard account'}
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onSignOut}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </section>

      {/* Danger zone */}
      <section
        className="card"
        style={{
          borderColor: 'var(--danger-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)' }}>
          <AlertTriangle size={18} />
          <h2 className="section-title" style={{ color: 'var(--danger)' }}>
            Danger zone
          </h2>
        </div>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)' }}>
          Permanently deletes your DataTank account, usage history, saved credits, and ledger rows.
          This cannot be undone.
        </p>
        <div>
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={busy}
            onClick={onRequestDeleteAccount}
          >
            <Trash2 size={16} />
            Delete account
          </button>
        </div>
      </section>
    </div>
  );
}
