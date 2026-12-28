import { AlertTriangle, BellOff, CheckCheck, ChevronRight, Sparkles } from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';
import type { DataBankState, MainTab } from '../types/databank';

interface AlertsScreenProps {
  state: DataBankState;
  onMarkAllRead: () => void;
  onOpenTab: (tab: MainTab) => void;
}

export function AlertsScreen({ state, onMarkAllRead, onOpenTab }: AlertsScreenProps) {
  const unreadCount = state.alerts.filter((a) => !a.read).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader
        showBrand
        rightSlot={
          unreadCount > 0 ? (
            <button type="button" className="btn-sm btn-secondary" onClick={onMarkAllRead}>
              <CheckCheck size={14} />
              Mark read
            </button>
          ) : null
        }
      />
      <div className="app-scroll with-nav">
        <div>
          <span className="micro-label">Notifications</span>
          <h1 className="page-title">Alerts</h1>
          <p className="page-subtitle">Keep track of expiring layers and daily balance dips.</p>
        </div>

        {state.alerts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 28 }}>
            <BellOff size={28} color="#6e888e" />
            <div style={{ fontSize: 14, fontWeight: 800, marginTop: 8 }}>You&apos;re all caught up</div>
            <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)', marginTop: 4 }}>
              No expiry warnings right now.
            </div>
          </div>
        ) : (
          state.alerts.map((alert) => {
            const isExpiry = alert.kind === 'expiry' || alert.kind === 'cap';
            return (
              <button
                key={alert.id}
                type="button"
                className={isExpiry ? 'card-amber' : 'card'}
                onClick={() => onOpenTab(alert.actionTab ?? 'home')}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  opacity: alert.read ? 0.78 : 1,
                }}
              >
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    background: isExpiry ? '#fde5bb' : 'var(--color-aqua-tint)',
                    color: isExpiry ? 'var(--color-amber-dark)' : 'var(--color-teal)',
                  }}
                >
                  {isExpiry ? <AlertTriangle size={18} /> : <Sparkles size={17} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 800 }}>{alert.title}</span>
                    {!alert.read && (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: isExpiry ? 'var(--color-amber-dark)' : 'var(--color-teal)',
                        }}
                        aria-label="Unread"
                      />
                    )}
                  </div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.4, marginTop: 2 }}>{alert.body}</div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      marginTop: 6,
                      opacity: 0.8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    {alert.dateLabel}
                    <ChevronRight size={13} />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
