import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ErrorBanner } from '../components/StateViews';

interface AuthScreenProps {
  mode: 'signin' | 'signup';
  busy: boolean;
  error: string | null;
  isAmplifyLive: boolean;
  onSwitchMode: (mode: 'signin' | 'signup') => void;
  onSubmit: (email: string, password: string, name: string) => void;
  onBack: () => void;
}

export function AuthScreen({
  mode,
  busy,
  error,
  isAmplifyLive,
  onSwitchMode,
  onSubmit,
  onBack,
}: AuthScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isSignUp = mode === 'signup';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(email.trim(), password, name.trim());
  };

  return (
    <div className="public-shell">
      <header className="public-nav">
        <div className="public-nav-inner">
          <BrandMark showSimulatorBadge onClick={onBack} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
        </div>
      </header>

      <main className="centered-stage">
        <div className="auth-split">
          <div className="auth-aside">
            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(25, 195, 177, 0.2)',
                  color: '#a8f5ec',
                  border: '1px solid rgba(76, 227, 211, 0.35)',
                }}
              >
                {isAmplifyLive ? 'Amplify Gen 3 Auth' : 'Local Simulator Auth'}
              </span>
              <h1 style={{ margin: '18px 0 0', fontSize: 30, lineHeight: 1.15, fontWeight: 800 }}>
                Your personal data wallet, isolated and audited.
              </h1>
              <p style={{ margin: '12px 0 0', fontSize: 14, color: '#cfece9', lineHeight: 1.55 }}>
                Every account tracks its own 2,048 MB daily allowance, 10,240 MB tank cap, and
                30-day credit validity on Asia/Kolkata boundaries.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#4CE3D3" /> Row-level security per user
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#4CE3D3" /> Balances modified only via DB RPCs
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#4CE3D3" /> Delete your account anytime
              </span>
            </div>
          </div>

          <form className="auth-form-pane" onSubmit={handleSubmit}>
            <div>
              <span className="eyebrow">{isSignUp ? 'Create account' : 'Welcome back'}</span>
              <h2 className="page-title" style={{ fontSize: 28 }}>
                {isSignUp ? 'Sign up for DataTank' : 'Sign in to DataTank'}
              </h2>
            </div>

            {error && <ErrorBanner message={error} />}

            {isSignUp && (
              <label className="field">
                <span className="field-label">Display name</span>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Patel"
                  autoComplete="name"
                />
              </label>
            )}

            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                type="password"
                className="input"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
              />
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
            </button>

            <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
              {isSignUp ? 'Already have an account?' : 'New to DataTank?'}{' '}
              <button
                type="button"
                onClick={() => onSwitchMode(isSignUp ? 'signin' : 'signup')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--teal)',
                  fontWeight: 800,
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                {isSignUp ? 'Sign in' : 'Sign up'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
