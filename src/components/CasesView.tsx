import React, { useMemo, useState } from 'react';
import { ArrowRight, FolderOpen, MapPin, Play } from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/demoData';
import { CaseStatus, ItemReport, MatchRecord, ReportType } from '../types';
import { formatRelativeTime } from '../utils/format';
import { EmptyState } from './SkeletonLoader';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from './StatusBadge';

const ALL_STATUSES: CaseStatus[] = [
  'Reported',
  'Matched',
  'Verification Pending',
  'Verified',
  'Recovered',
];

interface CasesViewProps {
  reports: ItemReport[];
  matches: MatchRecord[];
  globalSearch: string;
  onSelectCase: (itemId: string) => void;
  onLaunchPreset: (preset: 'lost-keys' | 'lost-phone' | 'found-umbrella') => void;
}

export function CasesView({
  reports,
  matches,
  globalSearch,
  onSelectCase,
  onLaunchPreset,
}: CasesViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const topConfidenceByItem = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of matches.filter((x) => !x.dismissed)) {
      if (m.overallConfidence > (map.get(m.lostItemId) ?? 0)) {
        map.set(m.lostItemId, m.overallConfidence);
      }
      if (m.overallConfidence > (map.get(m.foundItemId) ?? 0)) {
        map.set(m.foundItemId, m.overallConfidence);
      }
    }
    return map;
  }, [matches]);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        const hay = `${r.id} ${r.title} ${r.description} ${r.location} ${r.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, typeFilter, statusFilter, categoryFilter, globalSearch]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="section-kicker">Evidence Archive</p>
          <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
            Active &amp; Closed <span className="gradient-text">Cases</span>
          </h1>
          <p className="text-sm text-[#B8ADC7]">
            Inspect visual attributes, recovery timelines, verification status, and handover plans for every case.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter cases by report type"
            className="inline-flex p-1 rounded-xl bg-[#130E1C] border border-white/[0.08]"
          >
            {(['all', 'lost', 'found'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={typeFilter === t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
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
            aria-label="Filter cases by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#130E1C] border border-white/[0.08] text-xs text-[#E5DCF2]"
          >
            <option value="all">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter cases by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#130E1C] border border-white/[0.08] text-xs text-[#E5DCF2]"
          >
            <option value="all">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Case Card Gallery */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="w-5 h-5" />}
          title="No cases match your filters"
          description="Clear your active filters or file a new lost or found report to start a fresh investigation."
          actionLabel="Try Lost Keys Demo"
          onAction={() => onLaunchPreset('lost-keys')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const topConfidence = topConfidenceByItem.get(item.id);
            return (
              <article
                key={item.id}
                className="group detective-card detective-card-interactive overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectCase(item.id)}
                  aria-label={`Open case ${item.id}: ${item.title}`}
                  className="w-full h-full text-left flex flex-col cursor-pointer"
                >
                  <ItemMediaFrame
                    photoUrl={item.photoUrl}
                    title={item.title}
                    category={item.category}
                    type={item.type}
                  />

                  <div className="p-5 flex-1 flex flex-col gap-3 w-full">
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

                    <h3 className="text-base font-bold text-[#F7F4FB] group-hover:text-[#FFC107] transition-colors leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-[#B8ADC7] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    <p className="flex items-center gap-1.5 text-xs text-[#A89CBD] mt-auto pt-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.location}</span>
                    </p>

                    <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-2 w-full">
                      <StatusBadge status={item.status} size="xs" />
                      <div className="flex items-center gap-2 text-xs">
                        {typeof topConfidence === 'number' && (
                          <span className="font-mono tabular-nums font-bold gradient-text">
                            {topConfidence}%
                          </span>
                        )}
                        <ArrowRight
                          className="w-4 h-4 text-[#A89CBD] group-hover:text-[#FFC107] group-hover:translate-x-0.5 transition-all"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Demo Presets Strip */}
      <section className="detective-card p-5 sm:p-6 space-y-4">
        <div>
          <p className="section-kicker">Interactive Walkthrough</p>
          <h2 className="text-base font-bold text-[#F7F4FB] mt-0.5">
            One-Click Demo Scenarios
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              id: 'lost-keys' as const,
              title: 'Report Lost Subaru Keys',
              hint: 'Matches FND-211 at Northside Park (clues: Subaru fob, "Biscuit" tag, locker #412).',
            },
            {
              id: 'lost-phone' as const,
              title: 'Report Lost Sage Phone',
              hint: 'Matches FND-212 at Bistro Terrazzo (clues: golden retriever kayak lockscreen, missed calls from Mom).',
            },
            {
              id: 'found-umbrella' as const,
              title: 'Report Found Cedar Umbrella',
              hint: 'Matches LOST-107 at Riverfront Ferry Pier 3 with sealed canopy tag notes.',
            },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onLaunchPreset(preset.id)}
              className="text-left p-4 rounded-xl bg-[#0F0A17] border border-white/[0.07] hover:border-[#FF5E7E]/35 transition-colors space-y-1.5 group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FFC107] transition-colors">
                  {preset.title}
                </span>
                <Play className="w-3.5 h-3.5 text-[#FF5E7E] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-xs text-[#9C90AD] leading-relaxed">{preset.hint}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
