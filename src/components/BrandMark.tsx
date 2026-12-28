import { Droplet } from 'lucide-react';

interface BrandMarkProps {
  showSimulatorBadge?: boolean;
  onClick?: () => void;
}

export function BrandMark({ showSimulatorBadge = false, onClick }: BrandMarkProps) {
  const inner = (
    <>
      <span className="brand-icon" aria-hidden="true">
        <Droplet size={20} fill="#19C3B1" color="#EEF8F6" strokeWidth={2} />
      </span>
      <span>DataTank</span>
      {showSimulatorBadge && <span className="badge badge-teal">Simulator</span>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="brand" onClick={onClick} aria-label="Go to DataTank home">
        {inner}
      </button>
    );
  }
  return <div className="brand">{inner}</div>;
}
