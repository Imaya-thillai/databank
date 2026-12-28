import { Bell, Clock, Home, Settings } from 'lucide-react';
import type { MainTab } from '../types/databank';

interface BottomNavProps {
  activeTab: MainTab;
  unreadAlerts: number;
  onSelect: (tab: MainTab) => void;
}

const ITEMS: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function BottomNav({ activeTab, unreadAlerts, onSelect }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            className={`nav-item ${active ? 'active' : ''}`}
            onClick={() => onSelect(id)}
            aria-current={active ? 'page' : undefined}
          >
            <span className="nav-pill">
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
            </span>
            {id === 'alerts' && unreadAlerts > 0 && (
              <span className="nav-badge tabular" aria-label={`${unreadAlerts} unread alerts`}>
                {unreadAlerts > 9 ? '9+' : unreadAlerts}
              </span>
            )}
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
