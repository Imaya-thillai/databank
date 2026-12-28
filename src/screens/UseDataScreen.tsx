import { AlertCircle, ArrowRight, Layers } from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';
import { previewFifoDrain } from '../lib/engine';
import { formatData, formatShortDate } from '../lib/format';
import type { DataBankState } from '../types/databank';

interface UseDataScreenProps {
  state: DataBankState;
  amountMb: number;
  onChangeAmount: (mb: number) => void;
  onBack: () => void;
  onContinue: () => void;
}

const QUICK_CHIPS = [
  { label: '500 MB', mb: 500 },
  { label: '1 GB', mb: 1024 },
  { label: '2 GB', mb: 2048 },
  { label: '3.5 GB', mb: 3584 }, // Handy to demonstrate Screen 21 "Not enough data"
];

export function UseDataScreen({
  state,
  amountMb,
  onChangeAmount,
  onBack,
  onContinue,
}: UseDataScreenProps) {
  const fifo = previewFifoDrain(state.layers, amountMb, state.simDate);
  const maxSlider = Math.max(4096, Math.ceil(fifo.totalAvailableMb / 512) * 512);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader onBack={onBack} showBrand={false} />
      <div className="app-scroll" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <span className="micro-label">Use saved data</span>
            <h1 className="page-title">Choose an amount</h1>
            <p className="page-subtitle tabular">
              You have <strong>{formatData(fifo.totalAvailableMb)}</strong> in your tank. Oldest
              data is always deducted first.
            </p>
          </div>

          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="micro-label">Amount to use</span>
              <span
                className="tabular"
                style={{
                  fontSize: 34,
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  color: fifo.sufficient ? 'var(--color-teal)' : 'var(--color-danger)',
                }}
              >
                {formatData(amountMb)}
              </span>
            </div>

            <input
              type="range"
              className="range-slider"
              min={100}
              max={maxSlider}
              step={100}
              value={amountMb}
              onChange={(e) => onChangeAmount(Number(e.target.value))}
              aria-label="Amount of saved data to use in megabytes"
            />

            <div className="chip-row">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  className={`chip tabular ${amountMb === chip.mb ? 'active' : ''}`}
                  onClick={() => onChangeAmount(chip.mb)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </section>

          {/* State 21: Not enough saved data */}
          {!fifo.sufficient ? (
            <div className="card-danger" role="alert" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>Not enough saved data</div>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>{fifo.summaryText}</div>
              </div>
            </div>
          ) : (
            <section className="card-mint" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-teal)' }}>
                <Layers size={15} />
                <span className="micro-label">FIFO deduction preview</span>
              </div>
              {fifo.slices.map((s) => (
                <div
                  key={s.layerId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 13,
                    fontWeight: 700,
                    color: s.daysLeft <= 3 ? 'var(--color-amber-dark)' : 'var(--color-ink)',
                  }}
                >
                  <span>
                    Saved {formatShortDate(s.savedDate)}
                    {s.daysLeft <= 3 ? ' · Expiring soon' : ''}
                  </span>
                  <span className="tabular">−{formatData(s.takeMb)}</span>
                </div>
              ))}
            </section>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!fifo.sufficient || amountMb <= 0}
          onClick={onContinue}
        >
          Continue with {formatData(amountMb)}
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
