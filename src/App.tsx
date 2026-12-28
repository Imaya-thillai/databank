import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { Modal } from './components/Modal';
import { ErrorBanner, LoadingDashboard, OfflineBanner } from './components/StateViews';
import {
  applyLocalQuickState,
  deleteAccount,
  executeSpend,
  getSessionUser,
  IS_AMPLIFY_LIVE,
  loadWalletSnapshot,
  setConsent,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  startDemoAccess,
  triggerAdvanceDemoDay,
  triggerResetDemoWallet,
  updateAutoUse,
} from './lib/backend';
import { diffDays, formatFullDate, formatMB } from './lib/format';
import { AuthScreen } from './screens/AuthScreen';
import { ConsentScreen } from './screens/ConsentScreen';
import { ForecastScreen } from './screens/ForecastScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LandingScreen } from './screens/LandingScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SimulatorScreen } from './screens/SimulatorScreen';
import { StatementScreen } from './screens/StatementScreen';
import type { AppRoute, AuthSessionUser, CreditRow, WalletSnapshot } from './types/datatank';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [snapshot, setSnapshot] = useState<WalletSnapshot | null>(null);

  const [booting, setBooting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [simError, setSimError] = useState<string | null>(null);
  const [simStatus, setSimStatus] = useState<string | null>(null);

  const [selectedCredit, setSelectedCredit] = useState<CreditRow | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Restore existing session on load
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const sessionUser = await getSessionUser();
        if (!alive) return;
        if (sessionUser) {
          setUser(sessionUser);
          const snap = await loadWalletSnapshot();
          if (!alive) return;
          setSnapshot(snap);
          setRoute(snap.consent_granted ? 'home' : 'consent');
        }
      } catch (err) {
        if (!alive) return;
        setGlobalError(err instanceof Error ? err.message : 'Could not load session.');
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleTryDemo = async () => {
    setBusy(true);
    setGlobalError(null);
    try {
      const res = await startDemoAccess();
      setUser(res.user);
      setSnapshot(res.snapshot);
      setRoute('consent');
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Could not launch demo wallet.');
    } finally {
      setBusy(false);
    }
  };

  const handleAuthSubmit = async (email: string, password: string, name: string) => {
    setBusy(true);
    setAuthError(null);
    try {
      const res =
        route === 'signup'
          ? await signUpWithEmail(email, password, name)
          : await signInWithEmail(email, password);
      setUser(res.user);
      setSnapshot(res.snapshot);
      setRoute(res.snapshot.consent_granted ? 'home' : 'consent');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConsent = async (granted: boolean) => {
    setBusy(true);
    setGlobalError(null);
    try {
      const next = await setConsent(granted);
      setSnapshot(next);
      setRoute('home');
      showToast(granted ? 'Consent saved — welcome to DataTank.' : 'You can enable consent anytime in Settings.');
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Could not save consent.');
    } finally {
      setBusy(false);
    }
  };

  const handleSpend = async (amountMb: number) => {
    setBusy(true);
    setSimError(null);
    setSimStatus(null);
    try {
      const next = await executeSpend(amountMb);
      setSnapshot(next);
      const b = next.last_spend;
      const msg = b
        ? `Used ${formatMB(b.requested_mb)}: ${formatMB(b.from_quota_mb)} from today's quota and ${formatMB(b.from_saved_mb)} from saved credits.`
        : `Used ${formatMB(amountMb)}.`;
      setSimStatus(msg);
      showToast(`Used ${formatMB(amountMb)}`);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Could not apply spend.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceDay = async () => {
    setBusy(true);
    setSimError(null);
    setSimStatus(null);
    try {
      const next = await triggerAdvanceDemoDay();
      setSnapshot(next);
      const s = next.last_settlement;
      const msg = s
        ? `Day advanced to ${formatFullDate(next.today)}. Credited ${formatMB(s.credited_mb)}, expired ${formatMB(s.expired_mb)}.`
        : `Day advanced to ${formatFullDate(next.today)}.`;
      setSimStatus(msg);
      showToast('Advanced to next day');
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Could not advance day.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    setSimError(null);
    setSimStatus(null);
    try {
      const next = await triggerResetDemoWallet();
      setSnapshot(next);
      setSimStatus('Demo wallet restored to its seeded starting state (3,900 MB saved).');
      showToast('Demo data reset');
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Could not reset demo.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickState = async (kind: 'empty' | 'full') => {
    setBusy(true);
    setSimError(null);
    try {
      const next = await applyLocalQuickState(kind);
      setSnapshot(next);
      setSimStatus(kind === 'empty' ? 'Tank cleared to 0 MB.' : 'Tank filled to 10,240 MB cap.');
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Could not load state.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAutoUse = async (nextVal: boolean) => {
    setBusy(true);
    setGlobalError(null);
    try {
      const next = await updateAutoUse(nextVal);
      setSnapshot(next);
      showToast(`Auto-use saved data turned ${nextVal ? 'on' : 'off'}.`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Could not update setting.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleConsent = async (nextVal: boolean) => {
    setBusy(true);
    setGlobalError(null);
    try {
      const next = await setConsent(nextVal);
      setSnapshot(next);
      showToast(`Consent ${nextVal ? 'enabled' : 'paused'}.`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Could not update consent.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    setSnapshot(null);
    setSelectedCredit(null);
    setDeleteOpen(false);
    setSimError(null);
    setSimStatus(null);
    setRoute('landing');
  };

  const handleConfirmDeleteAccount = async () => {
    setBusy(true);
    setGlobalError(null);
    try {
      await deleteAccount();
      setUser(null);
      setSnapshot(null);
      setDeleteOpen(false);
      setRoute('landing');
      showToast('Account and wallet data deleted.');
    } catch (err) {
      setDeleteOpen(false);
      setGlobalError(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setBusy(false);
    }
  };

  // Public screens
  if (booting) {
    return (
      <div className="public-shell">
        <main className="landing-container" style={{ maxWidth: 960 }}>
          <LoadingDashboard />
        </main>
      </div>
    );
  }

  if (!user || !snapshot || route === 'landing') {
    if (route === 'signin' || route === 'signup') {
      return (
        <AuthScreen
          mode={route}
          busy={busy}
          error={authError}
          isAmplifyLive={IS_AMPLIFY_LIVE}
          onSwitchMode={(m) => {
            setAuthError(null);
            setRoute(m);
          }}
          onSubmit={handleAuthSubmit}
          onBack={() => {
            setAuthError(null);
            setRoute('landing');
          }}
        />
      );
    }

    return (
      <>
        {globalError && (
          <div style={{ maxWidth: 1200, margin: '12px auto 0', padding: '0 24px' }}>
            <ErrorBanner message={globalError} />
          </div>
        )}
        <LandingScreen
          busy={busy}
          onTryDemo={handleTryDemo}
          onSignUp={() => {
            setAuthError(null);
            setRoute('signup');
          }}
          onSignIn={() => {
            setAuthError(null);
            setRoute('signin');
          }}
        />
      </>
    );
  }

  if (route === 'consent') {
    return (
      <ConsentScreen
        busy={busy}
        onAccept={() => handleConsent(true)}
        onDecline={() => handleConsent(false)}
      />
    );
  }

  return (
    <AppShell
      activeRoute={route}
      user={user}
      snapshot={snapshot}
      isAmplifyLive={IS_AMPLIFY_LIVE}
      offline={offline}
      onNavigate={(r) => {
        setSimError(null);
        setSimStatus(null);
        setRoute(r);
      }}
      onSignOut={handleSignOut}
    >
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} color="#4CE3D3" />
          <span>{toast}</span>
        </div>
      )}

      {offline && <OfflineBanner />}
      {globalError && (
        <ErrorBanner
          message={globalError}
          onRetry={async () => {
            setGlobalError(null);
            try {
              setSnapshot(await loadWalletSnapshot());
            } catch (e) {
              setGlobalError(e instanceof Error ? e.message : 'Retry failed.');
            }
          }}
        />
      )}

      {route === 'home' && (
        <HomeScreen
          snapshot={snapshot}
          onSelectCredit={setSelectedCredit}
          onNavigate={setRoute}
        />
      )}

      {route === 'simulator' && (
        <SimulatorScreen
          snapshot={snapshot}
          busy={busy}
          error={simError}
          statusMessage={simStatus}
          isAmplifyLive={IS_AMPLIFY_LIVE}
          onSpend={handleSpend}
          onAdvanceDay={handleAdvanceDay}
          onResetDemo={handleResetDemo}
          onQuickState={handleQuickState}
        />
      )}

      {route === 'statement' && <StatementScreen snapshot={snapshot} />}
      {route === 'forecast' && <ForecastScreen snapshot={snapshot} />}
      {route === 'settings' && (
        <SettingsScreen
          user={user}
          snapshot={snapshot}
          busy={busy}
          onToggleAutoUse={handleToggleAutoUse}
          onToggleConsent={handleToggleConsent}
          onSignOut={handleSignOut}
          onRequestDeleteAccount={() => setDeleteOpen(true)}
        />
      )}

      {/* Credit Layer Detail Modal */}
      <Modal
        open={Boolean(selectedCredit)}
        titleId="credit-modal-title"
        onClose={() => setSelectedCredit(null)}
      >
        {selectedCredit && (() => {
          const daysLeft = Math.max(0, diffDays(snapshot.today, selectedCredit.expires_at));
          const expiringSoon = daysLeft <= 3;
          return (
            <>
              <span className="eyebrow">
                Saved {formatFullDate(selectedCredit.source_date)}
              </span>
              <h2
                id="credit-modal-title"
                className="tabular"
                style={{ margin: 0, fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em' }}
              >
                {formatMB(selectedCredit.remaining_mb)}
              </h2>
              <div className={`callout ${expiringSoon ? 'callout-amber' : 'callout-teal'}`}>
                <div className="callout-main">
                  {expiringSoon && <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />}
                  <span>
                    {expiringSoon
                      ? `Expiring soon: ${daysLeft} day${daysLeft === 1 ? '' : 's'} left (${formatFullDate(selectedCredit.expires_at)}). Deducted first.`
                      : `Expires ${formatFullDate(selectedCredit.expires_at)} (${daysLeft} days remaining).`}
                  </span>
                </div>
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                Original credit: <strong className="tabular">{formatMB(selectedCredit.original_mb)}</strong>.
                Saved data stays valid for 30 days on Asia/Kolkata day boundaries.
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedCredit(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setSelectedCredit(null);
                    setRoute('simulator');
                  }}
                >
                  Spend in Simulator
                </button>
              </div>
            </>
          );
        })()}
      </Modal>

      {/* Confirm Account Deletion Modal */}
      <Modal
        open={deleteOpen}
        titleId="delete-modal-title"
        onClose={() => setDeleteOpen(false)}
      >
        <span className="eyebrow" style={{ color: 'var(--danger)' }}>
          Permanent action
        </span>
        <h2 id="delete-modal-title" style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
          Delete your DataTank account?
        </h2>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)' }}>
          This permanently removes your wallet, saved credits, daily usage records, and ledger
          statement.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setDeleteOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={handleConfirmDeleteAccount}
          >
            {busy ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
