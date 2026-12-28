import {
  FileSpreadsheet,
  FlaskConical,
  Home,
  LogOut,
  Settings,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';
import { formatFullDate } from '../lib/format';
import type { AppRoute, AuthSessionUser, WalletSnapshot } from '../types/datatank';

interface AppShellProps {
  activeRoute: AppRoute;
  user: AuthSessionUser;
  snapshot: WalletSnapshot;
  isAmplifyLive: boolean;
  offline: boolean;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'simulator', label: 'Simulator', icon: FlaskConical },
  { id: 'statement', label: 'Statement', icon: FileSpreadsheet },
  { id: 'forecast', label: 'Forecast', icon: TrendingUp },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  user,
  snapshot,
  isAmplifyLive,
  offline,
  onNavigate,
  onSignOut,
  children,
}: AppShellProps) {
  return (
    <div className="app-shell">
      {/* Desktop persistent left sidebar */}
      <aside className="sidebar" aria-label="Primary navigation">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <BrandMark onClick={() => onNavigate('home')} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-teal">Simulator</span>
            {snapshot.is_demo && <span className="badge badge-dark">Demo</span>}
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeRoute === id;
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>{user.name}</div>
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--ink-subtle)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user.isDemo ? 'Isolated demo session' : user.email}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ justifyContent: 'flex-start', padding: '0 8px' }}
            onClick={onSignOut}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-brand-mobile">
            <BrandMark onClick={() => onNavigate('home')} />
          </div>
          <div className="topbar-meta" style={{ marginLeft: 'auto' }}>
            {offline && (
              <span className="badge badge-amber">
                <WifiOff size={12} /> Offline
              </span>
            )}
            <span className="badge badge-neutral tabular">
              {formatFullDate(snapshot.today)} · IST
            </span>
            <span className={`badge ${isAmplifyLive ? 'badge-success' : 'badge-teal'}`}>
              {isAmplifyLive ? 'Amplify Gen 3 Live' : 'Local Simulator'}
            </span>
          </div>
        </header>

        <main className="workspace">{children}</main>
      </div>

      {/* Mobile sticky bottom nav */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeRoute === id;
          return (
            <button
              key={id}
              type="button"
              className={`bottom-nav-btn ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon size={19} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
