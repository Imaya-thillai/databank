import {
  Cloud,
  FastForward,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { getInsights, getPlan, getTotalSavedMb } from '../lib/engine';
import { formatData, formatINR, formatShortDate } from '../lib/format';
import type { DataBankState } from '../types/databank';

interface CompanionPanelProps {
  state: DataBankState;
  offline: boolean;
  loading: boolean;
  isAmplifyLive: boolean;
  onRollover: () => void;
  onFastForward: () => void;
  onAddUsage: (mb: number) => void;
  onLoadEmpty: () => void;
  onLoadFull: () => void;
  onResetSample: () => void;
  onToggleOffline: () => void;
  onTriggerLoading: () => void;
  onJumpToApp: () => void;
}

export function CompanionPanel({
  state,
  offline,
  loading,
  isAmplifyLive,
  onRollover,
  onFastForward,
  onAddUsage,
  onLoadEmpty,
  onLoadFull,
  onResetSample,
  onToggleOffline,
  onTriggerLoading,
  onJumpToApp,
}: CompanionPanelProps) {
  const plan = getPlan(state.planId);
  const balanceMb = getTotalSavedMb(state.layers);
  const unusedMb = Math.max(0, plan.dailyQuotaMb - state.usedTodayMb);
  const creditMb = Math.min(unusedMb, Math.max(0, plan.rolloverCapMb - balanceMb));
  const insights = getInsights(state);

  return (
    <aside className="companion-panel" aria-label="Judge Companion and Simulation Lab">
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="pill pill-dark">
            <Cloud size={12} />
            {isAmplifyLive ? 'Amplify Gen 3 Live' : 'Demo Mode · Amplify Ready'}
          </span>
          <span className="micro-label">#daily-life-enhancement</span>
        </div>
        <h2 style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
          Data Bank · Judge Lab
        </h2>
        <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: 'var(--color-ink-muted)' }}>
          Simulated day <strong>{formatShortDate(state.simDate)}</strong>. Trigger real FIFO
          rollover math, aging amber layers, and every edge state instantly.
        </p>
      </div>

      {/* Live Idempotent Math Preview */}
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} color="#0B4F55" />
          <span className="micro-label">Live midnight formula</span>
        </div>
        <div className="formula-box tabular">
          <div>unused = {formatData(plan.dailyQuotaMb)} − {formatData(state.usedTodayMb)} = <strong>{formatData(unusedMb)}</strong></div>
          <div>room   = 10 GB − {formatData(balanceMb)} = {formatData(Math.max(0, plan.rolloverCapMb - balanceMb))}</div>
          <div>credit = min(unused, room) = <strong>{formatData(creditMb)}</strong></div>
          <div style={{ marginTop: 6, color: '#7beadf' }}>
            value  ≈ {formatINR(insights.estimatedSavedInr)} saved ({formatINR(insights.inrPerGb)}/GB)
          </div>
        </div>
        <div className="panel-btn-grid">
          <button
            type="button"
            className="panel-btn primary"
            onClick={() => {
              if (!state.isAuthenticated) onJumpToApp();
              onRollover();
            }}
          >
            <Moon size={13} />
            Midnight Rollover
          </button>
          <button
            type="button"
            className="panel-btn"
            onClick={() => {
              if (!state.isAuthenticated) onJumpToApp();
              onFastForward();
            }}
          >
            <FastForward size={13} />
            +1 Day Clock
          </button>
          <button type="button" className="panel-btn" onClick={() => onAddUsage(350)}>
            +350 MB Used
          </button>
          <button type="button" className="panel-btn" onClick={onResetSample}>
            <RefreshCw size={13} />
            Reset 3.4 GB
          </button>
        </div>
      </div>

      {/* One-click edge states */}
      <div className="panel-card">
        <span className="micro-label">Inspect UI states</span>
        <div className="panel-btn-grid">
          <button type="button" className="panel-btn" onClick={onLoadEmpty}>
            Empty Tank (0 GB)
          </button>
          <button type="button" className="panel-btn" onClick={onLoadFull}>
            Tank Full (10 GB)
          </button>
          <button type="button" className="panel-btn" onClick={onTriggerLoading}>
            {loading ? 'Loading...' : 'Loading Shimmer'}
          </button>
          <button type="button" className="panel-btn" onClick={onToggleOffline}>
            <WifiOff size={13} />
            {offline ? 'Go Online' : 'No Internet'}
          </button>
        </div>
      </div>

      <div className="panel-card" style={{ gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={15} color="#0B4F55" />
          <span className="micro-label">AWS Amplify Gen 3 Stack</span>
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--color-ink-muted)' }}>
          Vite + React SPA on Amplify Free Tier · PostgreSQL RLS migration in{' '}
          <code>migrations/</code> with <code>UNIQUE(owner_id, credit_date)</code> idempotency
          guard. Carrier APIs are simulated adapters with zero trademark usage.
        </div>
      </div>
    </aside>
  );
}
