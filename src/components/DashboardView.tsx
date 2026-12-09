import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderSearch,
  Link2,
  MapPin,
  PackageOpen,
  SearchX,
} from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/demoData';
import {
  CaseStatus,
  ItemReport,
  MatchRecord,
  NotificationItem,
  ReportType,
} from '../types';
import { formatRelativeTime } from '../utils/format';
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
    return reports.filter((r) => {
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
  }, [reports, typeFilter, categoryFilter, statusFilter, locationFilter, globalSearch]);

  const hasFilters =
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    locationFilter !== 'all' ||
    globalSearch.trim().length > 0;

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
            Monitor incoming lost and found reports, track AI-matched pairings, and guide verified items to safe recovery.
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

      {/* Stat Cards Row */}
      <section aria-label="Platform statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Lost"
          value={stats.totalLost}
          sublabel="Filed owner reports"
          icon={<FolderSearch className="w-4 h-4" />}
          accent="coral"
        />
        <StatCard
          label="Total Found"
          value={stats.totalFound}
          sublabel="Items in custody"
          icon={<PackageOpen className="w-4 h-4" />}
          accent="blue"
        />
        <StatCard
          label="Active Matches"
          value={stats.activeMatches}
          sublabel="Pending verification"
          icon={<Link2 className="w-4 h-4" />}
          accent="purple"
        />
        <StatCard
          label="Recovered"
          value={stats.recoveredCount}
          sublabel="Returned & closed"
          icon={<CheckCircle2 className="w-4 h-4" />}
          accent="emerald"
        />
        <StatCard
          label="Avg. Match Time"
          value={`${stats.avgMinutes}m`}
          sublabel="Report to AI link"
          icon={<Clock className="w-4 h-4" />}
          accent="amber"
        />
      </section>

      {/* Recent Activity Feed */}
      <section aria-label="Recent activity" className="detective-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="section-kicker">Recent Activity</p>
            <h2 className="text-base font-bold text-[#F7F4FB] mt-0.5">
              Latest Autonomous Actions
            </h2>
          </div>
          <Activity className="w-4 h-4 text-[#FF8CA3]" aria-hidden="true" />
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-xs text-[#9C90AD] py-4">No activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {recentActivity.map((item) => (
              <div
                key={item.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#F7F4FB] truncate">
                      {item.title}
                    </span>
                    {!item.read && (
                      <span className="w-2 h-2 rounded-full bg-[#FF5E7E] shrink-0" aria-label="Unread" />
                    )}
                  </div>
                  <p className="text-xs text-[#9C90AD] line-clamp-1">{item.message}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <time className="font-mono tabular-nums text-[11px] text-[#847896]">
                    {formatRelativeTime(item.timestamp)}
                  </time>
                  {item.relatedItemId && (
                    <button
                      type="button"
                      onClick={() => onSelectCase(item.relatedItemId!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFC107] hover:text-[#FFD65B] whitespace-nowrap"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filterable Reports Table (Desktop) / Stacked Card List (Mobile) */}
      <section aria-label="Reports directory" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="section-kicker">Case Registry</p>
            <h2 className="text-lg font-bold text-[#F7F4FB] mt-0.5">
              All Lost &amp; Found Reports
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Type Filter */}
            <div className="inline-flex p-1 rounded-xl bg-[#130E1C] border border-white/[0.08]">
              {(['all', 'lost', 'found'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white/[0.12] text-[#F7F4FB]'
                      : 'text-[#9C90AD] hover:text-white'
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
                Clear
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
                      <th className="py-3.5 px-5 section-kicker text-right">Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredReports.map((item) => {
                      const topScore = topConfidenceByItem.get(item.id);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => onSelectCase(item.id)}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectCase(item.id);
                            }
                          }}
                          className="group cursor-pointer hover:bg-white/[0.03] transition-colors"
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
                                <p className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FFC107] transition-colors truncate max-w-[260px]">
                                  {item.title}
                                </p>
                                <p className="font-mono tabular-nums text-[11px] text-[#847896]">
                                  {item.id} · {item.reporterName}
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
                          <td className="py-3.5 px-4 text-xs text-[#B8ADC7] max-w-[190px] truncate">
                            {item.location}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={item.status} size="xs" />
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                            {typeof topScore === 'number' ? (
                              <span className="font-bold gradient-text">{topScore}%</span>
                            ) : (
                              <span className="text-[#847896]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs text-[#847896] whitespace-nowrap">
                            {formatRelativeTime(item.timestamp)}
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
                          <span className="font-mono tabular-nums text-[11px] text-[#847896]">
                            {item.id}
                          </span>
                        </div>
                        <time className="font-mono tabular-nums text-[11px] text-[#847896]">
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
    </div>
  );
}
