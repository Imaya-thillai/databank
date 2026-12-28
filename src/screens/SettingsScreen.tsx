import { LogOut, RefreshCw, Smartphone } from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';
import { Switch } from '../components/Switch';
import { CARRIER_PLANS, getPlan } from '../lib/engine';
import { formatData } from '../lib/format';
import type { DataBankState, UserSettings } from '../types/databank';

interface SettingsScreenProps {
  state: DataBankState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onChangePlan: (planId: string) => void;
  onResetSample: () => void;
  onRequestLogout: () => void;
}

export function SettingsScreen({
  state,
  onUpdateSettings,
  onChangePlan,
  onResetSample,
  onRequestLogout,
}: SettingsScreenProps) {
  const plan = getPlan(state.planId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader showBrand />
      <div className="app-scroll with-nav">
        <div>
          <span className="micro-label">Preferences</span>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage how Data Bank tracks and protects your tank.</p>
        </div>

        {/* Toggle preferences */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Auto-use saved data</div>
              <div style={{ fontSize: 12, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                Redeem oldest layer automatically when daily limit hits 0.
              </div>
            </div>
            <Switch
              checked={state.settings.autoUseSavedData}
              onChange={(val) => onUpdateSettings({ autoUseSavedData: val })}
              label="Auto-use saved data"
            />
          </div>

          <div style={{ height: 1, background: 'var(--color-border)' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Notifications</div>
              <div style={{ fontSize: 12, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                Expiry warnings (3 days prior) and low-balance nudges.
              </div>
            </div>
            <Switch
              checked={state.settings.notificationsEnabled}
              onChange={(val) => onUpdateSettings({ notificationsEnabled: val })}
              label="Notifications"
            />
          </div>

          <div style={{ height: 1, background: 'var(--color-border)' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Usage tracking consent</div>
              <div style={{ fontSize: 12, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                Pause overnight banking anytime without losing saved GB.
              </div>
            </div>
            <Switch
              checked={state.settings.consentGranted}
              onChange={(val) => onUpdateSettings({ consentGranted: val })}
              label="Usage tracking consent"
            />
          </div>
        </section>

        {/* Carrier plan adapter selector */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Smartphone size={18} color="#0B4F55" />
            <span className="micro-label">Plan &amp; universal carrier adapter</span>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>Active demo operator</span>
            <select
              className="input"
              value={state.planId}
              onChange={(e) => onChangePlan(e.target.value)}
              style={{ minHeight: 48, fontSize: 14 }}
            >
              {CARRIER_PLANS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.carrierName} — {p.planLabel} (₹{p.priceInr}/{p.validityDays}d)
                </option>
              ))}
            </select>
          </label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              fontSize: 12,
              background: 'var(--color-mint-card)',
              borderRadius: 12,
              padding: 10,
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ color: 'var(--color-ink-subtle)', fontWeight: 700 }}>Daily</div>
              <div className="tabular" style={{ fontWeight: 800, marginTop: 2 }}>
                {formatData(plan.dailyQuotaMb)}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--color-ink-subtle)', fontWeight: 700 }}>Cap</div>
              <div className="tabular" style={{ fontWeight: 800, marginTop: 2 }}>
                {formatData(plan.rolloverCapMb)}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--color-ink-subtle)', fontWeight: 700 }}>Expiry</div>
              <div className="tabular" style={{ fontWeight: 800, marginTop: 2 }}>
                {plan.expiryDays} days
              </div>
            </div>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--color-ink-subtle)' }}>
            Linked number: <strong className="tabular">{state.phoneNumber}</strong> (demo adapter)
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onResetSample}>
            <RefreshCw size={16} />
            Reset sample data (3.4 GB)
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ color: 'var(--color-danger)' }}
            onClick={onRequestLogout}
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
