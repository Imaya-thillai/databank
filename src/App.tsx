import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplet,
  Gift,
  LogOut,
  WifiOff,
} from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { BottomSheet } from './components/BottomSheet';
import { DesktopStatusBar } from './components/BrandHeader';
import { CompanionPanel } from './components/CompanionPanel';
import {
  isAmplifyBackendConfigured,
  loadLocalState,
  saveLocalState,
} from './lib/amplifyClient';
import {
  applyFastForwardDay,
  applyRedemption,
  calculateRollover,
  createEmptyState,
  createFullState,
  createSampleState,
  getDaysLeft,
  getPlan,
  getTotalSavedMb,
  isExpiringSoon,
  previewFifoDrain,
} from './lib/engine';
import { formatData, formatShortDate } from './lib/format';
import { AlertsScreen } from './screens/AlertsScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import {
  ConsentScreen,
  MobileScreen,
  OtpScreen,
  WelcomeScreen,
} from './screens/OnboardingScreens';
import { SettingsScreen } from './screens/SettingsScreen';
import { UseDataScreen } from './screens/UseDataScreen';
import type { DataBankState, MainTab, Screen, TankLayer, UserSettings } from './types/databank';

type BannerState = {
  kind: 'success' | 'info' | 'amber';
  text: string;
  ctaLabel?: string;
  onCta?: () => void;
} | null;

export default function App() {
  const [state, setState] = useState<DataBankState>(() => loadLocalState() ?? createSampleState(false));
  const [screen, setScreen] = useState<Screen>(() => {
    const saved = loadLocalState();
    return saved?.isAuthenticated ? 'home' : 'welcome';
  });

  const [useAmountMb, setUseAmountMb] = useState(1024);
  const [selectedLayer, setSelectedLayer] = useState<TankLayer | null>(null);
  const [confirmUseOpen, setConfirmUseOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareAmountMb, setShareAmountMb] = useState(500);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const [isRollingOver, setIsRollingOver] = useState(false);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [isBrowserOffline, setIsBrowserOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [banner, setBanner] = useState<BannerState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const offline = simulatedOffline || isBrowserOffline;
  const unreadAlerts = state.alerts.filter((a) => !a.read).length;

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  useEffect(() => {
    const onOnline = () => setIsBrowserOffline(false);
    const onOffline = () => setIsBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const navigateTab = (tab: MainTab) => {
    setScreen(tab);
  };

  // ── Midnight Rollover (Screen 23 -> 24, smooth animation) ────────────────
  const handleRollover = () => {
    if (isRollingOver) return;
    setIsRollingOver(true);
    setBanner({ kind: 'info', text: 'Daily plan reset · rollover is saving...' });

    window.setTimeout(() => {
      setState((prev) => {
        const result = calculateRollover(prev);
        if (result.status === 'credited') {
          setBanner({
            kind: 'success',
            text: `${formatData(result.creditedMb)} saved from your daily plan`,
            ctaLabel: 'View activity',
            onCta: () => setScreen('history'),
          });
          showToast(`Banked +${formatData(result.creditedMb)} into your Data Tank`);
        } else if (result.status === 'duplicate-blocked') {
          setBanner({ kind: 'info', text: result.message });
          showToast('Duplicate credit prevented (idempotent)');
        } else if (result.status === 'cap-full' || result.status === 'consent-paused') {
          setBanner({ kind: 'amber', text: result.message });
          showToast(result.message);
        } else {
          setBanner({ kind: 'info', text: result.message });
          showToast(result.message);
        }
        return result.nextState;
      });
      setIsRollingOver(false);
    }, 950);
  };

  // ── Fast-forward clock +1 day ────────────────────────────────────────────
  const handleFastForward = () => {
    setState((prev) => {
      const { nextState, expiredMb, newlyAmberMb } = applyFastForwardDay(prev);
      if (expiredMb > 0) {
        setBanner({
          kind: 'amber',
          text: `${formatData(expiredMb)} expired after 30 days.`,
          ctaLabel: 'History',
          onCta: () => setScreen('history'),
        });
      } else if (newlyAmberMb > 0) {
        setBanner({
          kind: 'amber',
          text: `${formatData(newlyAmberMb)} turned amber — expires in 3 days!`,
        });
      } else {
        showToast(`Clock moved to ${formatShortDate(nextState.simDate)}`);
      }
      return nextState;
    });
  };

  // ── Simulate daily usage (triggers auto-use if enabled & quota exceeded!) ─
  const handleAddUsage = (mb: number) => {
    setState((prev) => {
      const plan = getPlan(prev.planId);
      const nextUsedRaw = prev.usedTodayMb + mb;
      if (nextUsedRaw <= plan.dailyQuotaMb) {
        showToast(`+${formatData(mb)} used today`);
        return { ...prev, usedTodayMb: nextUsedRaw };
      }

      const overflow = nextUsedRaw - plan.dailyQuotaMb;
      const cappedState = { ...prev, usedTodayMb: plan.dailyQuotaMb };
      if (prev.settings.autoUseSavedData && getTotalSavedMb(prev.layers) >= overflow) {
        const redeemed = applyRedemption(cappedState, overflow, 'used');
        setBanner({
          kind: 'info',
          text: `Daily limit hit · auto-used ${formatData(overflow)} from oldest layer`,
        });
        showToast(`Auto-use covered ${formatData(overflow)} seamlessly`);
        return redeemed;
      }

      showToast(`Daily quota reached (${formatData(plan.dailyQuotaMb)})`);
      return cappedState;
    });
  };

  // ── Confirm redemption (FIFO) ────────────────────────────────────────────
  const handleConfirmUse = () => {
    const fifo = previewFifoDrain(state.layers, useAmountMb, state.simDate);
    if (!fifo.sufficient) return;
    setState((prev) => applyRedemption(prev, useAmountMb, 'used'));
    setConfirmUseOpen(false);
    setScreen('home');
    setBanner({
      kind: 'success',
      text: `${formatData(useAmountMb)} ready to use · oldest layers deducted first`,
      ctaLabel: 'View activity',
      onCta: () => setScreen('history'),
    });
    showToast(`Redeemed ${formatData(useAmountMb)} from your tank`);
  };

  // ── Family Share Vault (FIFO gifting innovation) ─────────────────────────
  const handleConfirmShare = () => {
    const fifo = previewFifoDrain(state.layers, shareAmountMb, state.simDate);
    if (!fifo.sufficient) {
      showToast('Not enough saved data to share');
      return;
    }
    setState((prev) => {
      const next = applyRedemption(prev, shareAmountMb, 'shared');
      if (next.lastVoucher) {
        setBanner({
          kind: 'success',
          text: `Shared ${formatData(shareAmountMb)} · Code ${next.lastVoucher.code}`,
        });
        showToast(`Voucher ${next.lastVoucher.code} created!`);
      }
      return next;
    });
    setShareOpen(false);
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    showToast('Settings saved');
  };

  const handleChangePlan = (planId: string) => {
    setState((prev) => ({
      ...prev,
      planId,
      usedTodayMb: Math.min(prev.usedTodayMb, getPlan(planId).dailyQuotaMb),
    }));
    showToast(`Switched to ${getPlan(planId).carrierName}`);
  };

  const handleResetSample = () => {
    const fresh = createSampleState(true);
    setState(fresh);
    setBanner(null);
    setSimulatedOffline(false);
    setScreen('home');
    showToast('Sample 3.4 GB tank restored');
  };

  const handleTriggerLoading = () => {
    setIsLoading(true);
    window.setTimeout(() => setIsLoading(false), 1400);
  };

  const handleTryDemo = () => {
    const demo = createSampleState(true);
    setState(demo);
    setBanner({ kind: 'info', text: 'Demo mode ready · tap any tank layer to inspect' });
    setScreen('home');
  };

  const handleLogout = () => {
    setLogoutOpen(false);
    setBanner(null);
    setState((prev) => ({ ...prev, isAuthenticated: false }));
    setScreen('welcome');
  };

  const activeNavTab: MainTab =
    screen === 'history' || screen === 'alerts' || screen === 'settings' ? screen : 'home';
  const showBottomNav =
    state.isAuthenticated &&
    !offline &&
    !isLoading &&
    (screen === 'home' || screen === 'history' || screen === 'alerts' || screen === 'settings');

  const fifoPreview = previewFifoDrain(state.layers, useAmountMb, state.simDate);
  const shareFifo = previewFifoDrain(state.layers, shareAmountMb, state.simDate);

  return (
    <div className="studio-shell">
      <main className="phone-stage">
        <div className="phone-frame">
          <DesktopStatusBar offline={offline} />

          {toast && (
            <div className="toast-float" role="status" aria-live="polite">
              <CheckCircle2 size={16} color="#49E0CF" />
              <span>{toast}</span>
            </div>
          )}

          {/* State 19: Loading shimmer */}
          {isLoading ? (
            <div
              className="app-scroll"
              style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 16 }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 22,
                  background: 'var(--color-aqua-tint)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Droplet size={34} fill="#19C3B1" color="#0B4F55" />
              </div>
              <span className="micro-label">One moment</span>
              <h1 className="page-title" style={{ fontSize: 22 }}>
                Getting your tank ready
              </h1>
              <p className="page-subtitle" style={{ maxWidth: 250 }}>
                Checking your daily plan and saved data layers.
              </p>
              <div className="loading-bar" style={{ maxWidth: 220 }} />
            </div>
          ) : offline ? (
            /* State 20: No internet */
            <div
              className="app-scroll"
              style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 14 }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 22,
                  background: 'var(--color-amber-bg)',
                  color: 'var(--color-amber-dark)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <WifiOff size={32} />
              </div>
              <span className="micro-label" style={{ color: 'var(--color-amber-dark)' }}>
                You&apos;re offline
              </span>
              <h1 className="page-title" style={{ fontSize: 23 }}>
                No internet
              </h1>
              <p className="page-subtitle" style={{ maxWidth: 260 }}>
                Connect to mobile data or Wi-Fi, then try again. Your saved data is safe.
              </p>
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setSimulatedOffline(false);
                    handleTriggerLoading();
                  }}
                >
                  Try again
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSimulatedOffline(false);
                    setScreen('home');
                  }}
                >
                  Back to Home
                </button>
              </div>
            </div>
          ) : screen === 'welcome' ? (
            <WelcomeScreen
              onGetStarted={() => setScreen('mobile')}
              onTryDemo={handleTryDemo}
            />
          ) : screen === 'mobile' ? (
            <MobileScreen
              phone={state.phoneNumber}
              onChangePhone={(phoneNumber) => setState((p) => ({ ...p, phoneNumber }))}
              onBack={() => setScreen('welcome')}
              onNext={() => setScreen('otp')}
            />
          ) : screen === 'otp' ? (
            <OtpScreen
              phone={state.phoneNumber}
              onBack={() => setScreen('mobile')}
              onVerified={() => setScreen('consent')}
            />
          ) : screen === 'consent' ? (
            <ConsentScreen
              onAllow={() => {
                setState((p) => ({
                  ...p,
                  isAuthenticated: true,
                  settings: { ...p.settings, consentGranted: true },
                }));
                setScreen('home');
                showToast('Permission granted — tank is active!');
              }}
              onSkip={() => {
                setState((p) => ({
                  ...p,
                  isAuthenticated: true,
                  settings: { ...p.settings, consentGranted: false },
                }));
                setScreen('home');
              }}
            />
          ) : screen === 'home' ? (
            <HomeScreen
              state={state}
              selectedLayerId={selectedLayer?.id ?? null}
              isRollingOver={isRollingOver}
              banner={banner}
              onSelectLayer={(layer) => setSelectedLayer(layer)}
              onOpenUse={() => {
                setUseAmountMb(Math.min(1024, Math.max(500, getTotalSavedMb(state.layers))));
                setScreen('use');
              }}
              onOpenShare={() => {
                setShareAmountMb(Math.min(500, getTotalSavedMb(state.layers)));
                setShareOpen(true);
              }}
              onEnableConsent={() => handleUpdateSettings({ consentGranted: true })}
              onRollover={handleRollover}
              onFastForward={handleFastForward}
              onAddUsage={handleAddUsage}
              onOpenAlerts={() => setScreen('alerts')}
            />
          ) : screen === 'use' ? (
            <UseDataScreen
              state={state}
              amountMb={useAmountMb}
              onChangeAmount={setUseAmountMb}
              onBack={() => setScreen('home')}
              onContinue={() => setConfirmUseOpen(true)}
            />
          ) : screen === 'history' ? (
            <HistoryScreen state={state} />
          ) : screen === 'alerts' ? (
            <AlertsScreen
              state={state}
              onMarkAllRead={() =>
                setState((p) => ({
                  ...p,
                  alerts: p.alerts.map((a) => ({ ...a, read: true })),
                }))
              }
              onOpenTab={navigateTab}
            />
          ) : (
            <SettingsScreen
              state={state}
              onUpdateSettings={handleUpdateSettings}
              onChangePlan={handleChangePlan}
              onResetSample={handleResetSample}
              onRequestLogout={() => setLogoutOpen(true)}
            />
          )}

          {showBottomNav && (
            <BottomNav
              activeTab={activeNavTab}
              unreadAlerts={unreadAlerts}
              onSelect={navigateTab}
            />
          )}

          {/* Bottom Sheet: Day Detail (tap any layer in the glass tank) */}
          <BottomSheet
            open={Boolean(selectedLayer)}
            onClose={() => setSelectedLayer(null)}
            titleId="layer-detail-title"
          >
            {selectedLayer && (() => {
              const expiring = isExpiringSoon(selectedLayer, state.simDate);
              const daysLeft = getDaysLeft(selectedLayer, state.simDate);
              return (
                <>
                  <span className="micro-label">
                    Saved on {formatShortDate(selectedLayer.savedDate)}
                  </span>
                  <div
                    id="layer-detail-title"
                    className="tabular"
                    style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.05 }}
                  >
                    {formatData(selectedLayer.remainingMb)}
                  </div>
                  <div className={expiring ? 'card-amber' : 'card-mint'} style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {expiring && <AlertTriangle size={18} />}
                    <span>
                      {expiring
                        ? `Expiring soon (${daysLeft} day${daysLeft === 1 ? '' : 's'} left · ${formatShortDate(selectedLayer.expiresAt)}) · Used first`
                        : `Expires on ${formatShortDate(selectedLayer.expiresAt)} (${daysLeft} days left)`}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--color-ink-muted)' }}>
                    Originally saved: <strong className="tabular">{formatData(selectedLayer.originalMb)}</strong>. Saved
                    data stays valid for 30 days and is redeemed oldest-first.
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setUseAmountMb(selectedLayer.remainingMb);
                        setSelectedLayer(null);
                        setScreen('use');
                      }}
                    >
                      Use this layer ({formatData(selectedLayer.remainingMb)})
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setSelectedLayer(null)}
                    >
                      Done
                    </button>
                  </div>
                </>
              );
            })()}
          </BottomSheet>

          {/* Bottom Sheet: Confirm Use Data (Screens 08 & 09) */}
          <BottomSheet
            open={confirmUseOpen}
            onClose={() => setConfirmUseOpen(false)}
            titleId="confirm-use-title"
          >
            <span className="micro-label">Confirm withdrawal</span>
            <h2 id="confirm-use-title" className="page-title" style={{ fontSize: 24 }}>
              Use {formatData(useAmountMb)} now?
            </h2>
            <div className="card-mint" style={{ fontSize: 13, color: 'var(--color-teal)', lineHeight: 1.45 }}>
              <strong>Oldest-first deduction:</strong> {fifoPreview.summaryText}
            </div>
            <button type="button" className="btn btn-primary" onClick={handleConfirmUse}>
              Confirm and use {formatData(useAmountMb)}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmUseOpen(false)}>
              Cancel
            </button>
          </BottomSheet>

          {/* Bottom Sheet: Family Share Vault (Innovation feature!) */}
          <BottomSheet
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            titleId="share-title"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={18} color="#0B4F55" />
              <span className="micro-label">Family Share Vault</span>
            </div>
            <h2 id="share-title" className="page-title" style={{ fontSize: 22 }}>
              Gift expiring data
            </h2>
            <p className="page-subtitle">
              Generate a one-time voucher code using your oldest saved layer so unused MB never goes
              to waste.
            </p>
            <div className="chip-row">
              {[250, 500, 1024].map((mb) => (
                <button
                  key={mb}
                  type="button"
                  className={`chip tabular ${shareAmountMb === mb ? 'active' : ''}`}
                  onClick={() => setShareAmountMb(mb)}
                >
                  {formatData(mb)}
                </button>
              ))}
            </div>
            <div className="card-mint" style={{ fontSize: 12.5, color: 'var(--color-teal)' }}>
              {shareFifo.sufficient ? `Will deduct: ${shareFifo.summaryText}` : shareFifo.summaryText}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!shareFifo.sufficient}
              onClick={handleConfirmShare}
            >
              Generate share code ({formatData(shareAmountMb)})
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShareOpen(false)}>
              Cancel
            </button>
          </BottomSheet>

          {/* Bottom Sheet: Confirm Log Out */}
          <BottomSheet
            open={logoutOpen}
            onClose={() => setLogoutOpen(false)}
            titleId="logout-title"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-danger)' }}>
              <LogOut size={18} />
              <span className="micro-label" style={{ color: 'var(--color-danger)' }}>
                Log out
              </span>
            </div>
            <h2 id="logout-title" className="page-title" style={{ fontSize: 22 }}>
              Log out of Data Bank?
            </h2>
            <p className="page-subtitle">
              Sign in again anytime to access your saved tank layers.
            </p>
            <button type="button" className="btn btn-danger" onClick={handleLogout}>
              Log out
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setLogoutOpen(false)}>
              Cancel
            </button>
          </BottomSheet>
        </div>
      </main>

      {/* Desktop-only Judge Companion & Simulation Lab */}
      <CompanionPanel
        state={state}
        offline={offline}
        loading={isLoading}
        isAmplifyLive={isAmplifyBackendConfigured()}
        onRollover={handleRollover}
        onFastForward={handleFastForward}
        onAddUsage={handleAddUsage}
        onLoadEmpty={() => {
          setState((p) => createEmptyState(p));
          setBanner(null);
          setScreen('home');
          showToast('Empty tank state loaded');
        }}
        onLoadFull={() => {
          setState((p) => createFullState(p));
          setBanner({ kind: 'info', text: 'Tank full · 10 GB cap reached' });
          setScreen('home');
          showToast('Tank full (10 GB) state loaded');
        }}
        onResetSample={handleResetSample}
        onToggleOffline={() => setSimulatedOffline((v) => !v)}
        onTriggerLoading={handleTriggerLoading}
        onJumpToApp={handleTryDemo}
      />
    </div>
  );
}
