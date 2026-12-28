import { ChevronLeft, Droplet, Signal, Wifi } from 'lucide-react';
import type { ReactNode } from 'react';

interface BrandHeaderProps {
  onBack?: () => void;
  rightSlot?: ReactNode;
  showBrand?: boolean;
}

export function BrandHeader({ onBack, rightSlot, showBrand = true }: BrandHeaderProps) {
  return (
    <header className="app-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {onBack && (
          <button
            type="button"
            className="icon-btn"
            onClick={onBack}
            aria-label="Go back"
          >
            <ChevronLeft size={22} />
          </button>
        )}
        {showBrand && (
          <div className="brand-mark">
            <span className="brand-droplet" aria-hidden="true">
              <Droplet size={19} fill="#19C3B1" color="#EEF8F6" strokeWidth={2} />
            </span>
            <span>Data Bank</span>
          </div>
        )}
      </div>
      {rightSlot}
    </header>
  );
}

export function DesktopStatusBar({ offline }: { offline: boolean }) {
  return (
    <div className="desktop-status-bar" aria-hidden="true">
      <span>9:41</span>
      <span className="status-icons">
        <Signal size={13} strokeWidth={2.4} />
        <Wifi size={13} strokeWidth={2.4} style={{ opacity: offline ? 0.25 : 1 }} />
        <span
          style={{
            display: 'inline-block',
            width: 18,
            height: 10,
            borderRadius: 3,
            border: '1.5px solid #10262b',
            padding: 1,
          }}
        >
          <span
            style={{
              display: 'block',
              height: '100%',
              width: '78%',
              borderRadius: 1,
              background: '#10262b',
            }}
          />
        </span>
      </span>
    </div>
  );
}
