import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, EyeOff, Lock, ShieldCheck, Sparkles, Timer } from 'lucide-react';
import { BrandHeader } from '../components/BrandHeader';

interface WelcomeProps {
  onGetStarted: () => void;
  onTryDemo: () => void;
}

export function WelcomeScreen({ onGetStarted, onTryDemo }: WelcomeProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader
        rightSlot={<span className="pill">Free Tier Demo</span>}
      />
      <div className="app-scroll" style={{ justifyContent: 'space-between', paddingTop: 6 }}>
        <div className="hero-tank-art" aria-hidden="true">
          <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.14em', color: '#9dece2' }}>
            THE DAILY DATA BANK
          </div>
          <div className="hero-mini-tank">
            <div
              className="hero-mini-layer"
              style={{
                height: '22%',
                background: 'linear-gradient(180deg,#f7b85d,#f2a33a)',
                animationDelay: '0s',
              }}
            />
            <div
              className="hero-mini-layer"
              style={{
                height: '28%',
                background: 'linear-gradient(180deg,#19c3b1,#0f8b8d)',
                animationDelay: '0.25s',
              }}
            />
            <div
              className="hero-mini-layer"
              style={{
                height: '24%',
                background: 'linear-gradient(180deg,#5ce8d8,#19c3b1)',
                animationDelay: '0.5s',
              }}
            />
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', color: '#d7f7f2' }}>
            UNUSED TODAY. READY TOMORROW.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--color-ink)',
            }}
          >
            Make every MB count.
            <br />
            Save unused data for another day.
          </h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--color-ink-muted)' }}>
            Track daily usage, bank leftover MB into a 10 GB virtual tank overnight, and redeem
            oldest layers before they expire.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6 }}>
          <button type="button" className="btn btn-primary" onClick={onGetStarted}>
            Get started
            <ArrowRight size={18} />
          </button>
          <button type="button" className="btn btn-secondary" onClick={onTryDemo}>
            <Sparkles size={16} />
            Explore live demo (3.4 GB saved)
          </button>
        </div>
      </div>
    </div>
  );
}

interface MobileStepProps {
  phone: string;
  onChangePhone: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function MobileScreen({ phone, onChangePhone, onBack, onNext }: MobileStepProps) {
  const digits = phone.replace(/\D/g, '');
  const valid = digits.length >= 10;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader onBack={onBack} showBrand={false} />
      <div className="app-scroll" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span className="micro-label">Step 1 of 2 · Carrier link</span>
          <h1 className="page-title">Enter your mobile number</h1>
          <p className="page-subtitle">
            Link your prepaid number to track unused daily data. This prototype uses a simulated
            carrier adapter (no real SMS sent).
          </p>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--color-ink)' }}>
              Mobile number
            </span>
            <input
              type="tel"
              className="input tabular"
              value={phone}
              onChange={(e) => onChangePhone(e.target.value)}
              placeholder="+91 98765 43210"
              inputMode="tel"
              autoComplete="tel"
            />
          </label>

          <div className="card-mint" style={{ fontSize: 12.5, color: 'var(--color-teal)' }}>
            Sample number pre-filled for this prototype. Any 10-digit number works.
          </div>
        </div>

        <button type="button" className="btn btn-primary" disabled={!valid} onClick={onNext}>
          Send code
        </button>
      </div>
    </div>
  );
}

interface OtpStepProps {
  phone: string;
  onBack: () => void;
  onVerified: () => void;
}

export function OtpScreen({ phone, onBack, onVerified }: OtpStepProps) {
  const [digits, setDigits] = useState<string[]>(['2', '4', '8', '6', '3', '9']);
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const complete = digits.every((d) => d.length === 1);

  const handleDigit = (idx: number, raw: string) => {
    const val = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = val;
    setDigits(next);
    if (val && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader onBack={onBack} showBrand={false} />
      <div className="app-scroll" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span className="micro-label">Step 2 of 2 · Verify</span>
          <h1 className="page-title">Check your SMS</h1>
          <p className="page-subtitle">
            Enter the 6-digit demo code for <strong className="tabular">{phone}</strong>.
          </p>

          <div className="otp-grid" role="group" aria-label="6-digit verification code" style={{ marginTop: 6 }}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                className="otp-box tabular"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigit(idx, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
                    refs.current[idx - 1]?.focus();
                  }
                }}
                aria-label={`Digit ${idx + 1}`}
              />
            ))}
          </div>

          <div
            className="card-mint"
            style={{
              fontSize: 12.5,
              color: 'var(--color-teal)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span>Sample OTP pre-filled (248639)</span>
            <button
              type="button"
              className="btn-sm btn-secondary"
              style={{ border: '1px solid var(--color-border-strong)', background: '#fff' }}
              onClick={() => setDigits(['2', '4', '8', '6', '3', '9'])}
            >
              Fill
            </button>
          </div>

          <button type="button" className="btn btn-ghost" onClick={onBack}>
            Edit mobile number
          </button>
        </div>

        <button type="button" className="btn btn-primary" disabled={!complete} onClick={onVerified}>
          <CheckCircle2 size={18} />
          Verify and continue
        </button>
      </div>
    </div>
  );
}

interface ConsentProps {
  onAllow: () => void;
  onSkip: () => void;
}

export function ConsentScreen({ onAllow, onSkip }: ConsentProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <BrandHeader showBrand />
      <div className="app-scroll" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              background: 'var(--color-aqua-tint)',
              color: 'var(--color-teal)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ShieldCheck size={28} strokeWidth={2.1} />
          </div>
          <h1 className="page-title">Save data with your permission</h1>
          <p className="page-subtitle">
            Data Bank only reads what it needs to calculate your nightly unused balance. You stay in
            full control.
          </p>

          <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <Lock size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>What we track</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                Daily plan quota, data used today, and remaining unused MB.
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <EyeOff size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>What stays private</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                We never read messages, calls, apps, or browsing history.
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <Timer size={20} color="#0B4F55" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>Why we need it</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)', marginTop: 2 }}>
                Unused MB is banked overnight for 30 days, capped at 10 GB.
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="btn btn-primary" onClick={onAllow}>
            Allow
          </button>
          <button type="button" className="btn btn-secondary" onClick={onSkip}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
