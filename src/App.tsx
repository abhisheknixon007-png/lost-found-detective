import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Briefcase,
  Command,
  LayoutDashboard,
  Link2,
  Menu,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CaseDetailView } from './components/CaseDetailView';
import { CasesView } from './components/CasesView';
import { CommandPalette } from './components/CommandPalette';
import { DashboardView } from './components/DashboardView';
import { MatchesView } from './components/MatchesView';
import { NotificationFeed } from './components/NotificationFeed';
import { NewReportDraft, ReportItemView } from './components/ReportItemView';
import { ToastStack } from './components/Toast';
import { VerificationView } from './components/VerificationView';
import { createInitialDemoData } from './data/demoData';
import {
  evaluateVerificationAnswers,
  generateVerificationQuestions,
  matchItemsWithGemini,
} from './services/api';
import {
  ActiveTab,
  CaseStatus,
  HandoverPlan,
  ItemReport,
  MatchRecord,
  NotificationItem,
  NotificationKind,
  ToastMessage,
  ToastTone,
} from './types';

const STORAGE_KEY = 'lost_found_detective_state_v1';

interface PersistedState {
  reports: ItemReport[];
  matches: MatchRecord[];
  notifications: NotificationItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (
        Array.isArray(parsed.reports) &&
        Array.isArray(parsed.matches) &&
        Array.isArray(parsed.notifications) &&
        parsed.reports.length > 0
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage and re-seed demo data
  }
  return createInitialDemoData();
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [verifyingMatchId, setVerifyingMatchId] = useState<string | null>(null);
  const [reportPreset, setReportPreset] = useState<
    'lost-keys' | 'lost-phone' | 'found-umbrella' | null
  >(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      } else if (e.key === 'Escape') {
        if (notifDrawerOpen) setNotifDrawerOpen(false);
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [notifDrawerOpen, mobileMenuOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors for large images
    }
  }, [state]);

  function pushToast(tone: ToastTone, title: string, description?: string) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function makeNotification(
    kind: NotificationKind,
    title: string,
    message: string,
    relatedItemId?: string,
    relatedMatchId?: string
  ): NotificationItem {
    return {
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      relatedItemId,
      relatedMatchId,
    };
  }

  function navigateTo(tab: ActiveTab) {
    setSelectedCaseId(null);
    setVerifyingMatchId(null);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  function openCase(itemId: string) {
    setVerifyingMatchId(null);
    setSelectedCaseId(itemId);
    setNotifDrawerOpen(false);
  }

  function openVerification(match: MatchRecord) {
    setSelectedCaseId(null);
    setVerifyingMatchId(match.id);
    setNotifDrawerOpen(false);
  }

  function handleResetDemo() {
    setState(createInitialDemoData());
    setSelectedCaseId(null);
    setVerifyingMatchId(null);
    setGlobalSearch('');
    setActiveTab('dashboard');
    pushToast('info', 'Demo data restored', 'All 11 sample cases and matches have been reset.');
  }

  async function runMatchingForReport(
    target: ItemReport,
    currentReports: ItemReport[],
    currentMatches: MatchRecord[]
  ): Promise<{
    newMatches: MatchRecord[];
    updatedReports: ItemReport[];
    newNotifications: NotificationItem[];
  }> {
    const oppositeCandidates = currentReports.filter(
      (r) => r.type !== target.type && r.status !== 'Recovered'
    );
    if (oppositeCandidates.length === 0) {
      return { newMatches: [], updatedReports: currentReports, newNotifications: [] };
    }

    const rawMatches = await matchItemsWithGemini(target, oppositeCandidates);
    const now = new Date().toISOString();
    const createdMatches: MatchRecord[] = [];
    const createdNotifications: NotificationItem[] = [];
    let updatedReports = [...currentReports];

    for (const raw of rawMatches) {
      const candidate = oppositeCandidates.find((c) => c.id === raw.candidateId);
      if (!candidate) continue;

      const lostItem = target.type === 'lost' ? target : candidate;
      const foundItem = target.type === 'found' ? target : candidate;

      const alreadyExists = currentMatches.some(
        (m) => m.lostItemId === lostItem.id && m.foundItemId === foundItem.id && !m.dismissed
      );
      if (alreadyExists) continue;

      const matchId = `MCH-${Math.floor(500 + Math.random() * 490)}`;
      const elapsedMins = Math.max(
        1,
        Math.round(
          Math.abs(new Date(now).getTime() - new Date(candidate.reportedAt).getTime()) /
            60000
        )
      );

      const newMatch: MatchRecord = {
        id: matchId,
        lostItemId: lostItem.id,
        foundItemId: foundItem.id,
        overallConfidence: raw.overallConfidence,
        visualAttributeScore: raw.visualAttributeScore,
        descriptionScore: raw.descriptionScore,
        timeProximityScore: raw.timeProximityScore,
        locationProximityScore: raw.locationProximityScore,
        explanation: raw.explanation,
        sharedClues: raw.sharedClues ?? [],
        discrepancies: raw.discrepancies ?? [],
        createdAt: now,
        matchTimeMinutes: Math.min(elapsedMins, 60),
      };

      createdMatches.push(newMatch);

      if (raw.overallConfidence >= 65) {
        const promoteStatus = (current: CaseStatus): CaseStatus =>
          current === 'Reported' ? 'Matched' : current;

        updatedReports = updatedReports.map((r) => {
          if (r.id === lostItem.id || r.id === foundItem.id) {
            const other = r.id === lostItem.id ? foundItem : lostItem;
            return {
              ...r,
              status: promoteStatus(r.status),
              timeline: [
                ...r.timeline,
                {
                  id: `tl-${Date.now()}-${r.id}`,
                  stage: 'Matched',
                  title: `Matched with ${other.id} (${raw.overallConfidence}%)`,
                  detail: raw.explanation,
                  timestamp: now,
                },
              ],
            };
          }
          return r;
        });

        createdNotifications.push(
          makeNotification(
            'match',
            `Match Found (${raw.overallConfidence}% Confidence)`,
            `${lostItem.id} (${lostItem.title}) matched with ${foundItem.id} at ${foundItem.location}.`,
            target.id,
            matchId
          )
        );
      }
    }

    return {
      newMatches: createdMatches,
      updatedReports,
      newNotifications: createdNotifications,
    };
  }

  async function handleSubmitReport(draft: NewReportDraft) {
    const now = new Date().toISOString();
    const prefix = draft.type === 'lost' ? 'LOST' : 'FND';
    const nextNum = 300 + state.reports.length + Math.floor(Math.random() * 50);
    const id = `${prefix}-${nextNum}`;

    const newItem: ItemReport = {
      id,
      type: draft.type,
      title: draft.extractedAttributes.conciseTitle || `${draft.color} ${draft.category}`,
      category: draft.category,
      description: draft.description,
      color: draft.color,
      brandOrMarks: draft.brandOrMarks,
      privateDetails: draft.privateDetails,
      location: draft.location,
      timestamp: draft.timestamp,
      reportedAt: now,
      reporterName: draft.reporterName,
      reporterContact: draft.reporterContact,
      photoUrl: draft.photoUrl,
      status: 'Reported',
      extractedAttributes: draft.extractedAttributes,
      timeline: [
        {
          id: `tl-${Date.now()}-init`,
          stage: 'Reported',
          title: `${draft.type === 'lost' ? 'Lost' : 'Found'} report filed`,
          detail: `Submitted by ${draft.reporterName} for ${draft.location}.`,
          timestamp: now,
        },
      ],
    };

    const reportsWithNew = [newItem, ...state.reports];
    setState((prev) => ({ ...prev, reports: [newItem, ...prev.reports] }));
    pushToast('success', `Report ${newItem.id} submitted`, 'Running Gemini Smart Match Engine...');

    try {
      const { newMatches, updatedReports, newNotifications } = await runMatchingForReport(
        newItem,
        reportsWithNew,
        state.matches
      );

      setState((prev) => ({
        reports: updatedReports,
        matches: [...newMatches, ...prev.matches],
        notifications: [...newNotifications, ...prev.notifications],
      }));

      openCase(newItem.id);

      if (newMatches.length > 0) {
        pushToast(
          'success',
          `Match Found (${newMatches[0].overallConfidence}% confidence)`,
          `Linked ${newItem.id} with ${newMatches.length} opposite-type candidate${
            newMatches.length > 1 ? 's' : ''
          }.`
        );
      } else {
        pushToast(
          'info',
          'No matches above threshold yet',
          `Report ${newItem.id} is active and will match against future filings.`
        );
      }
    } catch (err) {
      openCase(newItem.id);
      pushToast(
        'error',
        'Match scan paused',
        err instanceof Error
          ? err.message
          : 'Report saved, but Gemini match scan failed. Retry from the case page.'
      );
    }
  }

  async function handleManualMatchScan(item: ItemReport) {
    const { newMatches, updatedReports, newNotifications } = await runMatchingForReport(
      item,
      state.reports,
      state.matches
    );

    if (newMatches.length === 0) {
      pushToast('info', 'Scan complete', `No new matches above 30% found for ${item.id}.`);
      return;
    }

    setState((prev) => ({
      reports: updatedReports,
      matches: [...newMatches, ...prev.matches],
      notifications: [...newNotifications, ...prev.notifications],
    }));

    pushToast(
      'success',
      `Found ${newMatches.length} new match${newMatches.length > 1 ? 'es' : ''}`,
      `Top confidence score: ${newMatches[0].overallConfidence}%.`
    );
  }

  function handleDismissMatch(matchId: string) {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId ? { ...m, dismissed: true } : m
      ),
    }));
    pushToast('info', `Match ${matchId} dismissed`, 'You can restore it anytime from the Dismissed tab.');
  }

  function handleRestoreMatch(matchId: string) {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId ? { ...m, dismissed: false } : m
      ),
    }));
    pushToast('success', `Match ${matchId} restored`, 'Returned to active match queue.');
  }

  async function handleGenerateVerification(match: MatchRecord) {
    const lostItem = state.reports.find((r) => r.id === match.lostItemId);
    const foundItem = state.reports.find((r) => r.id === match.foundItemId);
    if (!lostItem || !foundItem) return;

    const result = await generateVerificationQuestions(
      lostItem,
      foundItem,
      match.explanation
    );
    const now = new Date().toISOString();

    const notif = makeNotification(
      'verification',
      'Verification Questions Generated',
      `${result.questions.length} owner-only questions ready for ${match.id} (${lostItem.title}).`,
      lostItem.id,
      match.id
    );

    setState((prev) => ({
      reports: prev.reports.map((r) => {
        if (r.id === lostItem.id || r.id === foundItem.id) {
          return {
            ...r,
            status: 'Verification Pending',
            timeline: [
              ...r.timeline,
              {
                id: `tl-${Date.now()}-${r.id}`,
                stage: 'Verification Pending',
                title: 'Ownership verification questions generated',
                detail: `${result.questions.length} tailored prompts dispatched to claimant.`,
                timestamp: now,
              },
            ],
          };
        }
        return r;
      }),
      matches: prev.matches.map((m) =>
        m.id === match.id
          ? {
              ...m,
              verification: {
                questions: result.questions,
                evaluatorRubric: result.evaluatorRubric,
                answers: {},
                createdAt: now,
              },
            }
          : m
      ),
      notifications: [notif, ...prev.notifications],
    }));

    pushToast(
      'info',
      'Verification started',
      `${result.questions.length} tailored owner-only questions generated.`
    );
  }

  async function handleEvaluateVerification(
    match: MatchRecord,
    answers: Record<string, string>
  ) {
    if (!match.verification) return;
    const lostItem = state.reports.find((r) => r.id === match.lostItemId);
    const foundItem = state.reports.find((r) => r.id === match.foundItemId);
    if (!lostItem || !foundItem) return;

    const result = await evaluateVerificationAnswers({
      lostItem,
      foundItem,
      questions: match.verification.questions,
      answers,
      evaluatorRubric: match.verification.evaluatorRubric,
    });

    const now = new Date().toISOString();
    const isVerified = result.verdict === 'verified';
    const nextStatus: CaseStatus = isVerified ? 'Verified' : 'Verification Pending';

    const notif = isVerified
      ? makeNotification(
          'approval',
          'Claim Approved — Ownership Verified',
          `${lostItem.reporterName} verified ownership (${result.confidenceScore}% certainty) for ${foundItem.id}. Safe handover unlocked.`,
          lostItem.id,
          match.id
        )
      : makeNotification(
          'verification',
          result.verdict === 'needs_more_info'
            ? 'Verification Needs More Info'
            : 'Ownership Claim Rejected',
          `${match.id}: ${result.reasoning}`,
          lostItem.id,
          match.id
        );

    setState((prev) => ({
      reports: prev.reports.map((r) => {
        if (r.id === lostItem.id || r.id === foundItem.id) {
          return {
            ...r,
            status: nextStatus,
            timeline: [
              ...r.timeline,
              {
                id: `tl-${Date.now()}-${r.id}`,
                stage: nextStatus,
                title: isVerified
                  ? `Ownership verified (${result.confidenceScore}% certainty)`
                  : result.verdict === 'needs_more_info'
                  ? 'Additional details requested by AI'
                  : 'Ownership claim rejected by AI review',
                detail: result.reasoning,
                timestamp: now,
              },
            ],
          };
        }
        return r;
      }),
      matches: prev.matches.map((m) =>
        m.id === match.id && m.verification
          ? {
              ...m,
              verification: {
                ...m.verification,
                answers,
                evaluation: {
                  ...result,
                  evaluatedAt: now,
                },
              },
            }
          : m
      ),
      notifications: [notif, ...prev.notifications],
    }));

    if (isVerified) {
      pushToast(
        'success',
        'Claim approved!',
        'Ownership verified. You can now schedule a safe pickup zone.'
      );
    } else if (result.verdict === 'needs_more_info') {
      pushToast(
        'warning',
        'Needs more information',
        'Review the AI follow-up prompt and refine your answers.'
      );
    } else {
      pushToast(
        'error',
        'Claim rejected',
        'Answers did not align with the sealed custody record.'
      );
    }
  }

  function handleScheduleHandover(
    matchId: string,
    plan: Omit<HandoverPlan, 'scheduledAt'>
  ) {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;
    const now = new Date().toISOString();

    const notif = makeNotification(
      'approval',
      'Safe Handover Scheduled',
      `Pickup confirmed at ${plan.pickupLocation} for ${matchId}.`,
      match.lostItemId,
      matchId
    );

    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId ? { ...m, handover: { ...plan, scheduledAt: now } } : m
      ),
      notifications: [notif, ...prev.notifications],
    }));

    pushToast('success', 'Handover scheduled', `Pickup set at ${plan.pickupLocation}.`);
  }

  function handleMarkRecovered(matchId: string) {
    const match = state.matches.find((m) => m.id === matchId);
    if (!match) return;
    const lostItem = state.reports.find((r) => r.id === match.lostItemId);
    const now = new Date().toISOString();
    const locationUsed =
      match.handover?.pickupLocation || 'Verified Safe Exchange Desk';

    const notif = makeNotification(
      'recovery',
      'Case Closed — Item Recovered',
      `${match.lostItemId} / ${match.foundItemId} (${lostItem?.title || 'Item'}) safely returned at ${locationUsed}.`,
      match.lostItemId,
      matchId
    );

    setState((prev) => ({
      reports: prev.reports.map((r) => {
        if (r.id === match.lostItemId || r.id === match.foundItemId) {
          return {
            ...r,
            status: 'Recovered',
            timeline: [
              ...r.timeline,
              {
                id: `tl-${Date.now()}-${r.id}`,
                stage: 'Recovered',
                title: 'Item safely recovered & case closed',
                detail: `Completed safe handover at ${locationUsed}.`,
                timestamp: now,
              },
            ],
          };
        }
        return r;
      }),
      matches: prev.matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              handover: {
                pickupLocation: locationUsed,
                pickupTime: m.handover?.pickupTime || now,
                notes: m.handover?.notes || 'Confirmed in-person handover.',
                scheduledAt: m.handover?.scheduledAt || now,
                completedAt: now,
              },
            }
          : m
      ),
      notifications: [notif, ...prev.notifications],
    }));

    pushToast(
      'success',
      'Case marked Recovered',
      `${match.lostItemId} and ${match.foundItemId} have been closed.`
    );
  }

  function handleOpenNotification(n: NotificationItem) {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === n.id ? { ...item, read: true } : item
      ),
    }));
    if (n.relatedItemId) {
      openCase(n.relatedItemId);
    }
  }

  function handleMarkAllRead() {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const activeMatchCount = state.matches.filter(
    (m) => !m.dismissed && !m.handover?.completedAt
  ).length;

  const selectedCase = selectedCaseId
    ? state.reports.find((r) => r.id === selectedCaseId) ?? null
    : null;

  const verifyingMatch = verifyingMatchId
    ? state.matches.find((m) => m.id === verifyingMatchId) ?? null
    : null;
  const verifyingLost = verifyingMatch
    ? state.reports.find((r) => r.id === verifyingMatch.lostItemId) ?? null
    : null;
  const verifyingFound = verifyingMatch
    ? state.reports.find((r) => r.id === verifyingMatch.foundItemId) ?? null
    : null;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Home',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'report',
      label: 'Report Item',
      shortLabel: 'Report',
      icon: <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'matches',
      label: 'Matches',
      shortLabel: 'Matches',
      icon: <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
      badge: activeMatchCount,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      shortLabel: 'Alerts',
      icon: <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      id: 'cases',
      label: 'Cases',
      shortLabel: 'Cases',
      icon: <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />,
      badge: state.reports.length,
    },
  ];

  return (
    <div className="min-h-screen flex text-[#F7F4FB]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[#FFC107] focus:text-[#120916] focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#100A18]/95 backdrop-blur-md border-r border-white/[0.07] z-30">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-white/[0.07]">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_20px_-4px_rgba(255,94,126,0.55)]"
            style={{ background: 'var(--accent-gradient)' }}
            aria-hidden="true"
          >
            <Sparkles className="w-4 h-4 text-[#120916]" />
          </div>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="font-display-italic text-[15px] text-left leading-tight whitespace-nowrap"
          >
            Lost &amp; Found <span className="gradient-text">Detective</span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1.5">
          <p className="section-kicker px-3 pb-1.5 text-[10px]">Navigation</p>
          {navItems.map((item) => {
            const isActive =
              activeTab === item.id && !selectedCase && !verifyingMatch;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FF5E7E]/16 to-[#FFC107]/10 text-[#F7F4FB] border border-[#FF5E7E]/30 shadow-[0_0_20px_-10px_rgba(255,94,126,0.5)]'
                    : 'text-[#B8ADC7] hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-[#FFC107]' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-2 py-0.5 rounded-full ${
                      item.id === 'notifications' && unreadCount > 0
                        ? 'bg-[#FF5E7E]/25 text-[#FF8CA3] font-semibold'
                        : 'bg-white/[0.06] text-[#B8ADC7]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-xs font-medium text-[#B8ADC7] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      {/* Mobile Hamburger Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-nav-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] bg-[#100A18] border-r border-white/[0.1] flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
              <span id="mobile-nav-title" className="font-display-italic text-sm">
                Lost &amp; Found <span className="gradient-text">Detective</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8ADC7] hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Mobile drawer navigation" className="flex-1 p-3 space-y-1.5">
              {navItems.map((item) => {
                const isActive =
                  activeTab === item.id && !selectedCase && !verifyingMatch;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-[#FF5E7E]/15 text-white border border-[#FF5E7E]/30'
                        : 'text-[#B8ADC7] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span className="font-mono text-xs text-[#B8ADC7]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  handleResetDemo();
                  setMobileMenuOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] text-xs font-medium text-[#B8ADC7]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Bar: App Name (mobile) / Search Input / Notification Bell */}
        <header className="sticky top-0 z-30 h-16 bg-[#0B0710]/85 backdrop-blur-md border-b border-white/[0.07] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 rounded-xl text-[#C5BAD6] hover:text-white hover:bg-white/[0.06]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="lg:hidden font-display-italic text-sm whitespace-nowrap shrink-0"
            >
              Lost &amp; Found <span className="gradient-text">Detective</span>
            </button>
          </div>

          {/* Search Input + Command Palette Shortcut */}
          <div className="relative flex-1 max-w-md flex items-center">
            <Search
              className="w-4 h-4 text-[#A89CBD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (
                  e.target.value.trim() &&
                  activeTab !== 'dashboard' &&
                  activeTab !== 'cases'
                ) {
                  setSelectedCaseId(null);
                  setVerifyingMatchId(null);
                  setActiveTab('dashboard');
                }
              }}
              aria-label="Search reports and cases"
              placeholder="Search items, locations, IDs..."
              className="w-full pl-10 pr-20 py-2 rounded-xl bg-[#130E1C] border border-white/[0.09] text-xs sm:text-sm text-[#F7F4FB] placeholder:text-[#A89CBD] focus:border-[#FF5E7E]/50 transition-colors"
            />
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-[10px] font-mono text-[#C5BAD6] absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
            >
              <Command className="w-3 h-3" aria-hidden="true" />
              <span>K</span>
            </button>
          </div>

          {/* Notification Bell with Unread Badge */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Quick command palette"
              className="sm:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#130E1C] hover:bg-[#1C1429] border border-white/[0.09] text-[#E5DCF2] transition-colors"
            >
              <Command className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#130E1C] hover:bg-[#1C1429] border border-white/[0.09] text-[#E5DCF2] transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold text-[#120916] flex items-center justify-center"
                  style={{ background: 'var(--accent-gradient)' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Viewport with Smooth Animated Page Transitions */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-7 lg:py-9 pb-24 lg:pb-12 max-w-[1360px] w-full mx-auto focus:outline-none"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={
                verifyingMatch
                  ? `verify-${verifyingMatch.id}`
                  : selectedCase
                  ? `case-${selectedCase.id}`
                  : `tab-${activeTab}`
              }
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {verifyingMatch && verifyingLost && verifyingFound ? (
                <VerificationView
                  match={verifyingMatch}
                  lostItem={verifyingLost}
                  foundItem={verifyingFound}
                  onBack={() => setVerifyingMatchId(null)}
                  onGenerateQuestions={handleGenerateVerification}
                  onEvaluateAnswers={handleEvaluateVerification}
                  onProceedToHandover={(itemId) => openCase(itemId)}
                />
              ) : selectedCase ? (
                <CaseDetailView
                  item={selectedCase}
                  allReports={state.reports}
                  matches={state.matches}
                  onBack={() => setSelectedCaseId(null)}
                  onSelectCase={(id) => openCase(id)}
                  onOpenVerification={openVerification}
                  onRunMatchScan={handleManualMatchScan}
                  onDismissMatch={handleDismissMatch}
                  onScheduleHandover={handleScheduleHandover}
                  onMarkRecovered={handleMarkRecovered}
                />
              ) : activeTab === 'dashboard' ? (
                <DashboardView
                  reports={state.reports}
                  matches={state.matches}
                  notifications={state.notifications}
                  globalSearch={globalSearch}
                  onSelectCase={openCase}
                  onGoToReport={() => navigateTo('report')}
                  onGoToMatches={() => navigateTo('matches')}
                />
              ) : activeTab === 'report' ? (
                <ReportItemView
                  onSubmitReport={handleSubmitReport}
                  initialPreset={reportPreset}
                  onClearPreset={() => setReportPreset(null)}
                />
              ) : activeTab === 'matches' ? (
                <MatchesView
                  reports={state.reports}
                  matches={state.matches}
                  onVerifyMatch={openVerification}
                  onDismissMatch={handleDismissMatch}
                  onRestoreMatch={handleRestoreMatch}
                  onInspectCase={openCase}
                  onGoToReport={() => navigateTo('report')}
                />
              ) : activeTab === 'notifications' ? (
                <div className="space-y-7 max-w-4xl">
                  <div className="space-y-1.5">
                    <p className="section-kicker">Dispatch Feed</p>
                    <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
                      Notifications &amp; <span className="gradient-text">Alerts</span>
                    </h1>
                    <p className="text-sm text-[#B8ADC7]">
                      Real-time log of AI match alerts, ownership verification challenges, approvals, and completed handovers.
                    </p>
                  </div>
                  <NotificationFeed
                    notifications={state.notifications}
                    onMarkAllRead={handleMarkAllRead}
                    onOpenNotification={handleOpenNotification}
                  />
                </div>
              ) : (
                <CasesView
                  reports={state.reports}
                  matches={state.matches}
                  globalSearch={globalSearch}
                  onSelectCase={openCase}
                  onLaunchPreset={(preset) => {
                    setReportPreset(preset);
                    navigateTo('report');
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#100A18]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 px-1"
      >
        {navItems.map((item) => {
          const isActive =
            activeTab === item.id && !selectedCase && !verifyingMatch;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigateTo(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                isActive ? 'text-[#FFC107]' : 'text-[#A89CBD]'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="absolute top-2 right-4 w-2 h-2 rounded-full bg-[#FF5E7E]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Animated Slide-in Notification Panel */}
      <AnimatePresence>
        {notifDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notif-drawer-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/65 backdrop-blur-xs"
              onClick={() => setNotifDrawerOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md bg-[#100A18] border-l border-white/[0.1] h-full flex flex-col shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
                <div>
                  <p className="section-kicker text-[10px]">Live Feed</p>
                  <h2 id="notif-drawer-title" className="text-base font-bold text-[#F7F4FB]">
                    Notifications
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  aria-label="Close notifications panel"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8ADC7] hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                <NotificationFeed
                  compact
                  notifications={state.notifications}
                  onMarkAllRead={handleMarkAllRead}
                  onOpenNotification={handleOpenNotification}
                />
              </div>

              <div className="p-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setNotifDrawerOpen(false);
                    navigateTo('notifications');
                  }}
                  className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-semibold text-[#F7F4FB] transition-colors"
                >
                  Open Full Notifications Log
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Command & Search Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        reports={state.reports}
        matches={state.matches}
        onNavigate={navigateTo}
        onOpenCase={openCase}
        onLaunchPreset={(preset) => {
          setReportPreset(preset);
          navigateTo('report');
        }}
      />

      {/* Floating Toast Messages */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
