import React, { useState } from 'react';
import { Link2, RotateCcw } from 'lucide-react';
import { ItemReport, MatchRecord } from '../types';
import { MatchCard } from './MatchCard';
import { EmptyState } from './SkeletonLoader';

interface MatchesViewProps {
  reports: ItemReport[];
  matches: MatchRecord[];
  onVerifyMatch: (match: MatchRecord) => void;
  onDismissMatch: (matchId: string) => void;
  onRestoreMatch: (matchId: string) => void;
  onInspectCase: (itemId: string) => void;
  onGoToReport: () => void;
}

export function MatchesView({
  reports,
  matches,
  onVerifyMatch,
  onDismissMatch,
  onRestoreMatch,
  onInspectCase,
  onGoToReport,
}: MatchesViewProps) {
  const [filter, setFilter] = useState<'active' | 'all' | 'dismissed'>('active');

  const visibleMatches = [...matches]
    .filter((m) => {
      if (filter === 'active') return !m.dismissed;
      if (filter === 'dismissed') return Boolean(m.dismissed);
      return true;
    })
    .sort((a, b) => b.overallConfidence - a.overallConfidence);

  const dismissedCount = matches.filter((m) => m.dismissed).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="section-kicker">Smart Matching Engine</p>
          <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
            AI Candidate <span className="gradient-text">Matches</span>
          </h1>
          <p className="text-sm text-[#B8ADC7] max-w-2xl">
            Every pairing is scored across visual traits, description overlap, timing, and location proximity. Launch ownership verification or dismiss false positives.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#130E1C] border border-white/[0.08] self-start shrink-0">
          {(
            [
              { id: 'active', label: `Active (${matches.length - dismissedCount})` },
              { id: 'all', label: `All (${matches.length})` },
              { id: 'dismissed', label: `Dismissed (${dismissedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white/[0.12] text-[#F7F4FB]'
                  : 'text-[#9C90AD] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Match List */}
      {visibleMatches.length === 0 ? (
        <EmptyState
          icon={<Link2 className="w-5 h-5" />}
          title={
            filter === 'dismissed'
              ? 'No dismissed matches'
              : 'No active matches right now'
          }
          description={
            filter === 'dismissed'
              ? 'Matches you dismiss will appear here in case you need to restore them.'
              : 'Report a lost or found item and Gemini will automatically compare it against every opposite-type report.'
          }
          actionLabel={filter === 'dismissed' ? undefined : 'Report an Item'}
          onAction={filter === 'dismissed' ? undefined : onGoToReport}
        />
      ) : (
        <div className="space-y-5">
          {visibleMatches.map((match) => {
            const lost = reports.find((r) => r.id === match.lostItemId);
            const found = reports.find((r) => r.id === match.foundItemId);
            if (!lost || !found) return null;

            if (match.dismissed) {
              return (
                <div
                  key={match.id}
                  className="detective-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 opacity-75"
                >
                  <div className="space-y-1">
                    <span className="font-mono text-xs text-[#847896]">
                      {match.id} · Dismissed ({match.overallConfidence}%)
                    </span>
                    <p className="text-sm font-semibold text-[#F7F4FB]">
                      {lost.title} ↔ {found.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreMatch(match.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-[#F7F4FB] whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore Match</span>
                  </button>
                </div>
              );
            }

            return (
              <MatchCard
                key={match.id}
                match={match}
                lostItem={lost}
                foundItem={found}
                onVerify={onVerifyMatch}
                onDismiss={onDismissMatch}
                onInspectCase={onInspectCase}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
