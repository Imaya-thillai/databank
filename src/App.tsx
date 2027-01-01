import { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DemoPage } from './pages/DemoPage';
import { HomePage, type ProductPage } from './pages/HomePage';
import { HowItWorksPage, PilotPage, SecurityPage, SignInPage } from './pages/InfoPages';
import { OperatorPage } from './pages/OperatorPage';
import {
  advanceSimDay,
  applySimLifecycle,
  checkRateLimit,
  createDemoWorld,
  EngineError,
  issueDataVoucher,
  operatorRefundRedemption,
  operatorRetryRedemption,
  operatorUpdatePlanRule,
  redeemPerkItem,
  requestRedemption,
  switchSimPlan,
  toggleDataFreeze,
  transferFromTeamPool,
  type PlanRule,
  type UserRole,
  type WalletWorld,
} from './lib/walletEngine';
import type { FaultMode } from './lib/operatorAdapter';

const NAV_LINKS: Array<{ id: ProductPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'demo', label: 'Demo' },
  { id: 'operator', label: 'Operator' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'security', label: 'Security' },
  { id: 'pilot', label: 'Pilot' },
];

export default function App() {
  const worldRef = useRef<WalletWorld>(createDemoWorld());
  const [, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  const [page, setPage] = useState<ProductPage>('home');
  const [role, setRole] = useState<UserRole>('operator');
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const world = worldRef.current;

  const notify = (msg: string) => {
    setToast(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const navigate = (next: ProductPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRedeem = (
    simId: string,
    amountMb: number,
    opts: { offline: boolean; fault: FaultMode },
  ) => {
    try {
      const rec = requestRedemption(world, 'demo-subscriber-1', simId, amountMb, {
        offline: opts.offline,
        faultOverride: opts.fault,
      });
      bump();
      if (rec.status === 'confirmed') {
        notify(`Redeemed ${amountMb} MB (${rec.txId}) — operator confirmed.`);
      } else if (opts.offline) {
        notify(`Queued offline (${rec.txId}) — awaiting operator confirmation.`);
      } else {
        notify(`Status: ${rec.status} (${rec.txId}) — retry or refund in Operator console.`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Redemption rejected.');
    }
  };

  const handleAdvanceDay = (simId: string) => {
    try {
      const res = advanceSimDay(world, 'demo-subscriber-1', simId);
      bump();
      if (res.frozen) {
        notify(`Day ${res.newDate}: Data Freeze paused daily deduction.`);
      } else if (res.bonusMb > 0) {
        notify(`Day ${res.newDate}: +${res.creditedMb} MB saved + ${res.bonusMb} MB 5-day streak bonus!`);
      } else {
        notify(`Day ${res.newDate}: banked +${res.creditedMb} MB, expired ${res.expiredMb} MB.`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not advance day.');
    }
  };

  const handleToggleFreeze = (simId: string) => {
    try {
      const res = toggleDataFreeze(world, 'demo-subscriber-1', simId);
      bump();
      notify(
        res.frozen
          ? `Data Freeze ON (${res.usedCount}/${res.limit} days used this month).`
          : `Data Freeze OFF (${res.usedCount}/${res.limit} days used this month).`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not toggle Data Freeze.');
    }
  };

  const handleRedeemPerk = (simId: string, perkId: string) => {
    try {
      const v = redeemPerkItem(world, 'demo-subscriber-1', simId, perkId);
      bump();
      notify(`Unlocked ${v.code} (${v.amountMb} MB ${v.kind === 'partner_perk_estimate' ? 'estimate perk' : 'confirmed'}).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not unlock perk.');
    }
  };

  const handleAllocatePool = (memberId: string, amountMb: number) => {
    try {
      const m = transferFromTeamPool(world, role, 'ops-1', memberId, amountMb);
      bump();
      notify(`Allocated +${amountMb} MB from team pool to ${m.label}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Pool allocation failed.');
    }
  };

  const handleLifecycle = (
    simId: string,
    action: 'change_plan_unlimited' | 'change_plan_fixed' | 'number_change' | 'reverify' | 'port_out' | 'toggle_missing_link',
  ) => {
    try {
      applySimLifecycle(world, 'demo-subscriber-1', simId, action);
      bump();
      notify(`Updated SIM state: ${action.replace(/_/g, ' ')}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Lifecycle action failed.');
    }
  };

  const handleSwitchPlan = (simId: string, planId: string) => {
    try {
      switchSimPlan(world, 'demo-subscriber-1', simId, planId);
      bump();
      notify(`Switched SIM plan to ${planId}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not switch plan.');
    }
  };

  const handleIssueVoucher = (simId: string, amountMb: number) => {
    try {
      const v = issueDataVoucher(world, 'demo-subscriber-1', simId, amountMb);
      bump();
      notify(
        v.kind === 'partner_perk_estimate'
          ? `Perk ticket ${v.code} issued from estimate (no cellular data transferred).`
          : `Data voucher ${v.code} issued (${v.amountMb} MB confirmed).`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not issue voucher.');
    }
  };

  const handleRetryTx = (txId: string, forceSuccess: boolean) => {
    try {
      const out = operatorRetryRedemption(world, role, 'ops-1', txId, forceSuccess);
      bump();
      notify(`Transaction ${txId} -> ${out.status}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Retry failed.');
    }
  };

  const handleRefundTx = (txId: string) => {
    try {
      const out = operatorRefundRedemption(world, role, 'ops-1', txId);
      bump();
      notify(`Returned ${out.amountMb} MB to wallet (${txId}).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Refund failed.');
    }
  };

  const handleUpdatePlan = (
    planId: string,
    patch: Partial<Pick<PlanRule, 'capMb' | 'validityDays' | 'dailyRedemptionLimitMb' | 'offPeakStart' | 'offPeakEnd'>>,
  ) => {
    try {
      operatorUpdatePlanRule(world, role, 'ops-1', planId, patch);
      bump();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update plan rule.');
    }
  };

  const handleCreateTicket = (simId: string, subject: string, txId?: string) => {
    world.tickets.unshift({
      id: `TKT-${105 + world.tickets.length}`,
      simId,
      ownerId: 'demo-subscriber-1',
      txId,
      subject,
      status: 'open',
      createdDate: world.sims[0].today,
    });
    bump();
    notify('Support ticket submitted — view it in Operator console.');
  };

  const handleAdvanceTicket = (ticketId: string) => {
    if (role !== 'operator') {
      notify('Only operator role can update ticket status.');
      return;
    }
    const t = world.tickets.find((x) => x.id === ticketId);
    if (!t) return;
    t.status = t.status === 'open' ? 'investigating' : 'resolved';
    bump();
    notify(`${ticketId} marked ${t.status}.`);
  };

  const handleReset = () => {
    worldRef.current = createDemoWorld();
    bump();
    notify('Demo wallet and operator console reset.');
  };

  const handleSubmitPilot = (data: {
    name: string;
    workEmail: string;
    organization: string;
    simBand: string;
    notes: string;
  }): string | null => {
    try {
      checkRateLimit(world, `pilot:${data.workEmail.toLowerCase()}`, 3, 60_000);
      world.pilotRequests.push({
        id: `plt-${Date.now()}`,
        ...data,
        submittedAt: Date.now(),
      });
      bump();
      notify('Pilot request saved locally in this prototype.');
      return null;
    } catch (err) {
      if (err instanceof EngineError) return err.message;
      return 'Could not submit request.';
    }
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <header className="site-header">
        <div className="wrap header-inner">
          <button type="button" className="brand-btn" onClick={() => navigate('home')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#101415" stroke="#1F2728" strokeWidth="1.5" />
              <rect x="6" y="13" width="12" height="5" rx="1.5" fill="#19C3B1" />
              <rect x="6" y="7" width="12" height="4" rx="1.5" fill="#19C3B1" fillOpacity="0.4" />
            </svg>
            <span>DataTank</span>
          </button>

          <nav className="nav-tabs" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-tab ${page === item.id ? 'active' : ''}`}
                aria-current={page === item.id ? 'page' : undefined}
                onClick={() => navigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <span className="sim-pill">Simulated API</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('signin')}>
              Sign in
            </button>
          </div>
        </div>

        <nav className="mobile-nav-strip" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-tab ${page === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="wrap main-content" style={{ flex: 1 }}>
        {page === 'home' && (
          <HomePage
            world={world}
            onNavigate={navigate}
            onQuickSpend={(simId, mb) => handleRedeem(simId, mb, { offline: false, fault: 'ok' })}
            onStartOperator={() => {
              setRole('operator');
              navigate('operator');
            }}
          />
        )}
        {page === 'demo' && (
          <DemoPage
            world={world}
            onRedeem={handleRedeem}
            onAdvanceDay={handleAdvanceDay}
            onToggleFreeze={handleToggleFreeze}
            onRedeemPerk={handleRedeemPerk}
            onSwitchPlan={handleSwitchPlan}
            onIssueVoucher={handleIssueVoucher}
            onLifecycle={handleLifecycle}
            onCreateTicket={handleCreateTicket}
            onReset={handleReset}
          />
        )}
        {page === 'operator' && (
          <OperatorPage
            world={world}
            role={role}
            onSwitchRole={setRole}
            onRetryTx={handleRetryTx}
            onRefundTx={handleRefundTx}
            onAllocatePool={handleAllocatePool}
            onUpdatePlan={handleUpdatePlan}
            onAdvanceTicket={handleAdvanceTicket}
          />
        )}
        {page === 'how-it-works' && <HowItWorksPage />}
        {page === 'security' && <SecurityPage world={world} />}
        {page === 'pilot' && <PilotPage onSubmitPilot={handleSubmitPilot} />}
        {page === 'signin' && (
          <SignInPage
            onDemoLogin={(targetRole) => {
              setRole(targetRole);
              navigate(targetRole === 'operator' ? 'operator' : 'demo');
              notify(`Entered as demo ${targetRole}.`);
            }}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="wrap footer-row">
          <span>
            DataTank — Working prototype with a simulated operator API. No telecom brands, invented
            customers, testimonials, statistics, or legal compliance claims.
          </span>
          <span className="mono">MIT License · Whole MB · No rupee value</span>
        </div>
      </footer>

      {toast && (
        <div className="toast-bar" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#19C3B1" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
