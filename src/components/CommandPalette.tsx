import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Command,
  LayoutDashboard,
  Link2,
  Play,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import { ActiveTab, ItemReport, MatchRecord } from '../types';
import { ReportTypeBadge, StatusBadge } from './StatusBadge';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  reports: ItemReport[];
  matches: MatchRecord[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenCase: (itemId: string) => void;
  onLaunchPreset: (preset: 'lost-keys' | 'lost-phone' | 'found-umbrella') => void;
}

export function CommandPalette({
  open,
  onClose,
  reports,
  matches,
  onNavigate,
  onOpenCase,
  onLaunchPreset,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const quickActions = [
      {
        id: 'nav-dashboard',
        group: 'Navigate',
        label: 'Go to Dashboard',
        hint: 'Stats, funnel & registry',
        icon: <LayoutDashboard className="w-4 h-4 text-[#FF8CA3]" />,
        action: () => onNavigate('dashboard'),
      },
      {
        id: 'nav-report',
        group: 'Navigate',
        label: 'Report Lost or Found Item',
        hint: 'Open 2-step intake wizard',
        icon: <PlusCircle className="w-4 h-4 text-[#FFC107]" />,
        action: () => onNavigate('report'),
      },
      {
        id: 'nav-matches',
        group: 'Navigate',
        label: `Review AI Matches (${matches.filter((m) => !m.dismissed).length})`,
        hint: 'Side-by-side confidence rings',
        icon: <Link2 className="w-4 h-4 text-purple-300" />,
        action: () => onNavigate('matches'),
      },
      {
        id: 'nav-cases',
        group: 'Navigate',
        label: 'Browse All Cases',
        hint: 'Photo archive & timelines',
        icon: <Briefcase className="w-4 h-4 text-blue-300" />,
        action: () => onNavigate('cases'),
      },
      {
        id: 'nav-notifications',
        group: 'Navigate',
        label: 'Open Notifications Log',
        hint: 'Matches, verifications & recoveries',
        icon: <Bell className="w-4 h-4 text-emerald-300" />,
        action: () => onNavigate('notifications'),
      },
      {
        id: 'preset-keys',
        group: 'Demo Scenarios',
        label: 'Run Demo: Lost Subaru Keys (Northside Park)',
        hint: 'Triggers live Gemini extraction & match with FND-211',
        icon: <Play className="w-4 h-4 text-[#FFC107]" />,
        action: () => onLaunchPreset('lost-keys'),
      },
      {
        id: 'preset-phone',
        group: 'Demo Scenarios',
        label: 'Run Demo: Lost Sage Phone (Bistro Terrazzo)',
        hint: 'Triggers live Gemini match with FND-212',
        icon: <Play className="w-4 h-4 text-[#FF5E7E]" />,
        action: () => onLaunchPreset('lost-phone'),
      },
    ];

    const matchingReports = reports
      .filter((r) => {
        if (!q) return true;
        return `${r.id} ${r.title} ${r.location} ${r.category} ${r.color} ${r.status}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, q ? 8 : 4)
      .map((r) => ({
        id: `case-${r.id}`,
        group: 'Cases',
        label: r.title,
        hint: `${r.id} · ${r.location}`,
        report: r,
        icon: null,
        action: () => onOpenCase(r.id),
      }));

    const filteredActions = q
      ? quickActions.filter((a) =>
          `${a.label} ${a.hint} ${a.group}`.toLowerCase().includes(q)
        )
      : quickActions;

    return [...matchingReports, ...filteredActions];
  }, [query, reports, matches, onNavigate, onOpenCase, onLaunchPreset]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) =>
          items.length ? (i - 1 + items.length) % items.length : 0
        );
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl rounded-2xl bg-[#130E1C] border border-white/[0.14] shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85),0_0_40px_-12px_rgba(255,94,126,0.3)] overflow-hidden"
          >
            {/* Search header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
              <Search className="w-4 h-4 text-[#FF8CA3] shrink-0" aria-hidden="true" />
              <input
                autoFocus
                type="text"
                aria-label="Search cases and commands"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a case, launch a demo, or navigate..."
                className="flex-1 bg-transparent text-sm text-[#F7F4FB] placeholder:text-[#A89CBD] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="p-2 rounded-lg text-[#A89CBD] hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {items.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#9C90AD]">
                  No cases or commands match &ldquo;{query}&rdquo;
                </div>
              ) : (
                items.map((item, idx) => {
                  const active = idx === selectedIndex;
                  const report = 'report' in item ? item.report : undefined;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-gradient-to-r from-[#FF5E7E]/18 to-[#FFC107]/10 text-[#F7F4FB]'
                          : 'text-[#C8BED8] hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {report ? (
                          <ReportTypeBadge type={report.type} />
                        ) : (
                          <span className="shrink-0">{item.icon}</span>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#A89CBD] truncate">{item.hint}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {report && <StatusBadge status={report.status} size="xs" />}
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-transform ${
                            active ? 'text-[#FFC107] translate-x-0.5' : 'text-[#A89CBD]'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer hints */}
            <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#0F0A17] flex items-center justify-between text-[11px] text-[#A89CBD]">
              <span className="inline-flex items-center gap-1.5">
                <Command className="w-3 h-3" aria-hidden="true" />
                <span>Use ↑↓ arrows and Enter to jump</span>
              </span>
              <span className="font-mono">ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
