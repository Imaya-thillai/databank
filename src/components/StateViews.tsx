import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';

export function LoadingDashboard() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} aria-live="polite" aria-busy="true">
      <div className="skeleton" style={{ height: 36, width: 260 }} />
      <div className="kpi-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="kpi-card">
            <div className="skeleton" style={{ width: '48%', height: 12 }} />
            <div className="skeleton" style={{ width: '72%', height: 30, marginTop: 6 }} />
            <div className="skeleton" style={{ width: '58%', height: 12, marginTop: 4 }} />
          </div>
        ))}
      </div>
      <div className="card">
        <div className="skeleton" style={{ height: 260, width: '100%' }} />
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="callout callout-danger" role="alert">
      <div className="callout-main">
        <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

export function OfflineBanner() {
  return (
    <div className="callout callout-amber" role="status">
      <div className="callout-main">
        <WifiOff size={19} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          You appear to be offline. Reconnect to sync changes — your saved wallet data remains safe.
        </span>
      </div>
    </div>
  );
}
