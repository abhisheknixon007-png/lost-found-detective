import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Eye,
  FolderSearch,
  Link2,
  MapPin,
  PackageOpen,
  SearchX,
  Sparkles,
  X,
} from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/demoData';
import {
  CaseStatus,
  ItemReport,
  MatchRecord,
  NotificationItem,
  ReportType,
} from '../types';
import { formatDateTime, formatRelativeTime } from '../utils/format';
import { EmptyState } from './SkeletonLoader';
import { StatCard } from './StatCard';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from './StatusBadge';

const ALL_STATUSES: CaseStatus[] = [
  'Reported',
  'Matched',
  'Verification Pending',
  'Verified',
  'Recovered',
];

const PIPELINE_COLORS: Record<CaseStatus, { bar: string; ring: string; text: string }> = {
  Reported: {
    bar: 'bg-blue-400',
    ring: 'border-blue-400/50 bg-blue-500/12',
    text: 'text-blue-300',
  },
  Matched: {
    bar: 'bg-purple-400',
    ring: 'border-purple-400/50 bg-purple-500/12',
    text: 'text-purple-300',
  },
  'Verification Pending': {
    bar: 'bg-amber-400',
    ring: 'border-amber-400/50 bg-amber-500/12',
    text: 'text-amber-300',
  },
  Verified: {
    bar: 'bg-emerald-400',
    ring: 'border-emerald-400/50 bg-emerald-500/12',
    text: 'text-emerald-300',
  },
  Recovered: {
    bar: 'bg-gradient-to-r from-[#FF5E7E] to-[#FFC107]',
    ring: 'border-[#FF5E7E]/50 bg-[#FF5E7E]/12',
    text: 'text-[#FFD65B]',
  },
};

interface DashboardViewProps {
  reports: ItemReport[];
  matches: MatchRecord[];
  notifications: NotificationItem[];
  globalSearch: string;
  onSelectCase: (itemId: string) => void;
  onGoToReport: () => void;
  onGoToMatches: () => void;
}

export function DashboardView({
  reports,
  matches,
  notifications,
  globalSearch,
  onSelectCase,
  onGoToReport,
  onGoToMatches,
}: DashboardViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'confidence'>('recent');
  const [peekItemId, setPeekItemId] = useState<string | null>(null);

  useEffect(() => {
    if (!peekItemId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPeekItemId(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [peekItemId]);

  const activeMatchesList = useMemo(
    () => matches.filter((m) => !m.dismissed),
    [matches]
  );

  const locations = useMemo(() => {
    const unique = new Set<string>();
    for (const r of reports) {
      const area = r.location.split('—')[0].split(',')[0].trim();
      if (area) unique.add(area);
    }
    return Array.from(unique).sort();
  }, [reports]);

  const stats = useMemo(() => {
    const totalLost = reports.filter((r) => r.type === 'lost').length;
    const totalFound = reports.filter((r) => r.type === 'found').length;
    const activeMatches = activeMatchesList.filter((m) => !m.handover?.completedAt).length;
    const recoveredCount = reports.filter((r) => r.status === 'Recovered').length;
    const avgMinutes =
      activeMatchesList.length > 0
        ? Math.round(
            activeMatchesList.reduce((acc, m) => acc + m.matchTimeMinutes, 0) /
              activeMatchesList.length
          )
        : 0;
    return { totalLost, totalFound, activeMatches, recoveredCount, avgMinutes };
  }, [reports, activeMatchesList]);

  const statusCounts = useMemo(() => {
    const counts: Record<CaseStatus, number> = {
      Reported: 0,
      Matched: 0,
      'Verification Pending': 0,
      Verified: 0,
      Recovered: 0,
    };
    for (const r of reports) {
      counts[r.status] = (counts[r.status] ?? 0) + 1;
    }
    return counts;
  }, [reports]);

  const topConfidenceByItem = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of activeMatchesList) {
      const prevLost = map.get(m.lostItemId) ?? 0;
      if (m.overallConfidence > prevLost) map.set(m.lostItemId, m.overallConfidence);
      const prevFound = map.get(m.foundItemId) ?? 0;
      if (m.overallConfidence > prevFound) map.set(m.foundItemId, m.overallConfidence);
    }
    return map;
  }, [activeMatchesList]);

  const recentActivity = useMemo(() => {
    return [...notifications]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
  }, [notifications]);

  const filteredReports = useMemo(() => {
    const list = reports.filter((r) => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (
        locationFilter !== 'all' &&
        !r.location.toLowerCase().includes(locationFilter.toLowerCase())
      ) {
        return false;
      }
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        const hay = `${r.id} ${r.title} ${r.description} ${r.location} ${r.color} ${r.brandOrMarks} ${r.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'confidence') {
      return [...list].sort(
        (a, b) =>
          (topConfidenceByItem.get(b.id) ?? -1) - (topConfidenceByItem.get(a.id) ?? -1)
      );
    }
    return [...list].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [
    reports,
    typeFilter,
    categoryFilter,
    statusFilter,
    locationFilter,
    globalSearch,
    sortBy,
    topConfidenceByItem,
  ]);

  const hasFilters =
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    locationFilter !== 'all' ||
    globalSearch.trim().length > 0;

  const peekItem = peekItemId ? reports.find((r) => r.id === peekItemId) ?? null : null;

  return (
    <div className="space-y-8">
      {/* Hero Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="section-kicker">Detective Overview</p>
          <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
            Recovery <span className="gradient-text">Command Center</span>
          </h1>
          <p className="text-sm text-[#B8ADC7] max-w-2xl">
            Click any stat card or pipeline stage to filter cases live, preview items with Quick Peek, or launch AI matching.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoToMatches}
            className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-xs font-semibold text-[#F7F4FB] transition-colors whitespace-nowrap"
          >
            Review Matches ({stats.activeMatches})
          </button>
          <button
            type="button"
            onClick={onGoToReport}
            className="gradient-btn px-4 py-2.5 rounded-xl text-xs whitespace-nowrap"
          >
            + Report Item
          </button>
        </div>
      </div>

      {/* Interactive Stat Cards Row */}
      <section
        aria-label="Platform statistics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
      >
        <StatCard
          label="Total Lost"
          value={stats.totalLost}
          sublabel="Click to filter lost"
          icon={<FolderSearch className="w-4 h-4" />}
          accent="coral"
          active={typeFilter === 'lost'}
          onClick={() => setTypeFilter((cur) => (cur === 'lost' ? 'all' : 'lost'))}
        />
        <StatCard
          label="Total Found"
          value={stats.totalFound}
          sublabel="Click to filter found"
          icon={<PackageOpen className="w-4 h-4" />}
          accent="blue"
          active={typeFilter === 'found'}
          onClick={() => setTypeFilter((cur) => (cur === 'found' ? 'all' : 'found'))}
        />
        <StatCard
          label="Active Matches"
          value={stats.activeMatches}
          sublabel="Open match queue"
          icon={<Link2 className="w-4 h-4" />}
          accent="purple"
          onClick={onGoToMatches}
        />
        <StatCard
          label="Recovered"
          value={stats.recoveredCount}
          sublabel="Click to filter closed"
          icon={<CheckCircle2 className="w-4 h-4" />}
          accent="emerald"
          active={statusFilter === 'Recovered'}
          onClick={() =>
            setStatusFilter((cur) => (cur === 'Recovered' ? 'all' : 'Recovered'))
          }
        />
        <StatCard
          label="Avg. Match Time"
          value={`${stats.avgMinutes}m`}
          sublabel="Report to AI link"
          icon={<Clock className="w-4 h-4" />}
          accent="amber"
        />
      </section>

      {/* Interactive Pipeline Breakdown + Recent Activity Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Interactive Status Funnel (7 cols) */}
        <section
          aria-label="Interactive recovery pipeline"
          className="xl:col-span-7 detective-card p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="section-kicker">Interactive Pipeline</p>
              <h2 className="text-base font-bold text-[#F7F4FB] mt-0.5">
                Filter by Recovery Stage
              </h2>
            </div>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="text-xs font-semibold text-[#FFC107] hover:text-[#FFD65B]"
              >
                Show all stages
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {ALL_STATUSES.map((stage) => {
              const count = statusCounts[stage];
              const pct = reports.length ? Math.round((count / reports.length) * 100) : 0;
              const isSelected = statusFilter === stage;
              const style = PIPELINE_COLORS[stage];

              return (
                <button
                  key={stage}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter((cur) => (cur === stage ? 'all' : stage))}
                  className={`text-left p-3.5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 space-y-2.5 ${
                    isSelected
                      ? style.ring
                      : 'bg-[#0F0A17] border-white/[0.07] hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono tabular-nums text-xl font-bold text-[#F7F4FB]">
                      {count}
                    </span>
                    <span className="font-mono tabular-nums text-[10px] text-[#A89CBD]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, count > 0 ? 12 : 0)}%` }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${style.bar}`}
                    />
                  </div>
                  <p className={`text-[11px] font-semibold leading-tight ${style.text}`}>
                    {stage === 'Verification Pending' ? 'Verifying' : stage}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Activity Feed (5 cols) */}
        <section
          aria-label="Recent activity"
          className="xl:col-span-5 detective-card p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="section-kicker">Recent Activity</p>
              <h2 className="text-base font-bold text-[#F7F4FB] mt-0.5">
                Live Detective Log
              </h2>
            </div>
            <Activity className="w-4 h-4 text-[#FF8CA3]" aria-hidden="true" />
          </div>

          {recentActivity.length === 0 ? (
            <p className="text-xs text-[#9C90AD] py-4">No activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentActivity.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => item.relatedItemId && onSelectCase(item.relatedItemId)}
                  className="w-full text-left py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3 group hover:opacity-100"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[#F7F4FB] group-hover:text-[#FFC107] transition-colors truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#9C90AD] line-clamp-1">{item.message}</p>
                  </div>
                  <time className="font-mono tabular-nums text-[10px] text-[#A89CBD] whitespace-nowrap shrink-0 pt-0.5">
                    {formatRelativeTime(item.timestamp)}
                  </time>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Filterable Reports Table (Desktop) / Stacked Card List (Mobile) */}
      <section aria-label="Reports directory" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="section-kicker">Case Registry</p>
            <h2 className="text-lg font-bold text-[#F7F4FB] mt-0.5">
              All Lost &amp; Found Reports{' '}
              <span className="font-mono text-sm font-normal text-[#A89CBD]">
                ({filteredReports.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Type Filter */}
            <div
              role="group"
              aria-label="Filter by report type"
              className="inline-flex p-1 rounded-xl bg-[#130E1C] border border-white/[0.08]"
            >
              {(['all', 'lost', 'found'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={typeFilter === t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white/[0.12] text-[#F7F4FB]'
                      : 'text-[#B8ADC7] hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'lost' ? 'Lost' : 'Found'}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#130E1C] border border-white/[0.08] text-xs text-[#E5DCF2] focus:border-[#FF5E7E]/60"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#130E1C] border border-white/[0.08] text-xs text-[#E5DCF2] focus:border-[#FF5E7E]/60"
            >
              <option value="all">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#130E1C] border border-white/[0.08] text-xs text-[#E5DCF2] focus:border-[#FF5E7E]/60"
            >
              <option value="all">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setSortBy((s) => (s === 'recent' ? 'confidence' : 'recent'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#130E1C] hover:bg-[#1B1328] border border-white/[0.08] text-xs font-medium text-[#E5DCF2] transition-colors whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#FFC107]" aria-hidden="true" />
              <span>Sort: {sortBy === 'recent' ? 'Newest' : 'Match %'}</span>
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setCategoryFilter('all');
                  setStatusFilter('all');
                  setLocationFilter('all');
                }}
                className="text-xs font-semibold text-[#FF8CA3] hover:text-[#FFC107] px-2 py-1.5"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <EmptyState
            icon={<SearchX className="w-5 h-5" />}
            title={reports.length === 0 ? 'No reports yet' : 'No matching reports'}
            description={
              reports.length === 0
                ? 'Report your first lost or found item to activate the Gemini matching engine.'
                : 'Try adjusting your search query or clearing active category, status, or location filters.'
            }
            actionLabel="Report an Item"
            onAction={onGoToReport}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block detective-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-white/[0.02]">
                      <th className="py-3.5 px-5 section-kicker">Item</th>
                      <th className="py-3.5 px-4 section-kicker">Type</th>
                      <th className="py-3.5 px-4 section-kicker">Category</th>
                      <th className="py-3.5 px-4 section-kicker">Location</th>
                      <th className="py-3.5 px-4 section-kicker">Status</th>
                      <th className="py-3.5 px-4 section-kicker text-right">Match</th>
                      <th className="py-3.5 px-5 section-kicker text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredReports.map((item) => {
                      const topScore = topConfidenceByItem.get(item.id);
                      return (
                        <tr
                          key={item.id}
                          className="group hover:bg-white/[0.035] transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3.5 min-w-[220px]">
                              <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/[0.08]">
                                <ItemMediaFrame
                                  photoUrl={item.photoUrl}
                                  title={item.title}
                                  category={item.category}
                                  type={item.type}
                                  aspectClass="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectCase(item.id)}
                                  className="text-left text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FFC107] hover:underline transition-colors truncate max-w-[250px] block"
                                >
                                  {item.title}
                                </button>
                                <p className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                                  {item.id} · {formatRelativeTime(item.timestamp)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <ReportTypeBadge type={item.type} />
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#C8BED8]">
                            {item.category}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#C5BAD6] max-w-[180px] truncate">
                            {item.location}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={item.status} size="xs" />
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                            {typeof topScore === 'number' ? (
                              <span className="font-bold gradient-text">{topScore}%</span>
                            ) : (
                              <span className="text-[#A89CBD]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPeekItemId(item.id)}
                                aria-label={`Quick peek ${item.title}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-semibold text-[#D6CCE4] hover:text-white transition-colors"
                              >
                                <Eye className="w-3 h-3 text-[#FF8CA3]" aria-hidden="true" />
                                <span>Peek</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectCase(item.id)}
                                aria-label={`Open full case ${item.id}`}
                                className="p-2 rounded-lg text-[#B8ADC7] hover:text-[#FFC107] hover:bg-white/[0.06] transition-colors"
                              >
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden space-y-3">
              {filteredReports.map((item) => {
                const topScore = topConfidenceByItem.get(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCase(item.id)}
                    className="w-full text-left detective-card detective-card-interactive p-4 flex items-start gap-3.5"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white/[0.08]">
                      <ItemMediaFrame
                        photoUrl={item.photoUrl}
                        title={item.title}
                        category={item.category}
                        type={item.type}
                        aspectClass="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ReportTypeBadge type={item.type} />
                          <span className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                            {item.id}
                          </span>
                        </div>
                        <time className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                          {formatRelativeTime(item.timestamp)}
                        </time>
                      </div>
                      <h3 className="text-sm font-semibold text-[#F7F4FB] line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="flex items-center gap-1 text-xs text-[#9C90AD] truncate">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.location}</span>
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <StatusBadge status={item.status} size="xs" />
                        {typeof topScore === 'number' && (
                          <span className="font-mono tabular-nums text-xs font-bold gradient-text">
                            {topScore}% match
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Quick-Peek Slide-Over Preview Drawer */}
      <AnimatePresence>
        {peekItem && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="peek-drawer-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/65 backdrop-blur-xs"
              onClick={() => setPeekItemId(null)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md bg-[#120C1B] border-l border-white/[0.1] h-full flex flex-col shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ReportTypeBadge type={peekItem.type} />
                  <span className="font-mono text-xs text-[#B8ADC7]">{peekItem.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPeekItemId(null)}
                  aria-label="Close preview"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B8ADC7] hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <ItemMediaFrame
                  photoUrl={peekItem.photoUrl}
                  title={peekItem.title}
                  category={peekItem.category}
                  type={peekItem.type}
                  aspectClass="aspect-[16/10]"
                />

                <div className="p-6 space-y-5">
                  <div className="space-y-2">
                    <StatusBadge status={peekItem.status} size="xs" />
                    <h3
                      id="peek-drawer-title"
                      className="text-xl font-bold text-[#F7F4FB] leading-snug"
                    >
                      {peekItem.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#C8BED8] leading-relaxed">
                      {peekItem.description}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-3.5 pt-4 border-t border-white/[0.08] text-xs">
                    <div>
                      <dt className="text-[#A89CBD]">Location</dt>
                      <dd className="text-[#F7F4FB] font-medium mt-0.5">{peekItem.location}</dd>
                    </div>
                    <div>
                      <dt className="text-[#A89CBD]">Timestamp</dt>
                      <dd className="font-mono text-[#F7F4FB] mt-0.5">
                        {formatDateTime(peekItem.timestamp)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#A89CBD]">Color</dt>
                      <dd className="text-[#F7F4FB] mt-0.5">{peekItem.color}</dd>
                    </div>
                    <div>
                      <dt className="text-[#A89CBD]">Material</dt>
                      <dd className="text-[#F7F4FB] mt-0.5">
                        {peekItem.extractedAttributes.material}
                      </dd>
                    </div>
                  </dl>

                  {peekItem.extractedAttributes.distinguishingFeatures.length > 0 && (
                    <div className="pt-4 border-t border-white/[0.08] space-y-2">
                      <p className="section-kicker text-[10px] flex items-center gap-1.5 text-[#FFC107]">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>Gemini Key Traits</span>
                      </p>
                      <ul className="space-y-1 text-xs text-[#D6CCE4]">
                        {peekItem.extractedAttributes.distinguishingFeatures.map((f, i) => (
                          <li key={i}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-white/[0.08] bg-[#0F0A17] flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const id = peekItem.id;
                    setPeekItemId(null);
                    onSelectCase(id);
                  }}
                  className="gradient-btn flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs"
                >
                  <span>Open Full Investigation</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
