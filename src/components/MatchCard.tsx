import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ItemReport, MatchRecord } from '../types';
import { formatRelativeTime } from '../utils/format';
import { ConfidenceRing } from './ConfidenceRing';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from './StatusBadge';

interface MatchCardProps {
  match: MatchRecord;
  lostItem: ItemReport;
  foundItem: ItemReport;
  onVerify: (match: MatchRecord) => void;
  onDismiss?: (matchId: string) => void;
  onInspectCase: (itemId: string) => void;
}

export function MatchCard({
  match,
  lostItem,
  foundItem,
  onVerify,
  onDismiss,
  onInspectCase,
}: MatchCardProps) {
  const [expanded, setExpanded] = useState(false);

  const isCompleted = lostItem.status === 'Recovered';
  const isVerified = lostItem.status === 'Verified';
  const isPending = lostItem.status === 'Verification Pending';

  const dimensions = [
    { label: 'Visual & Attributes', val: match.visualAttributeScore },
    { label: 'Description Overlap', val: match.descriptionScore },
    { label: 'Time Proximity', val: match.timeProximityScore },
    { label: 'Location Proximity', val: match.locationProximityScore },
  ];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="detective-card detective-card-interactive p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono tabular-nums text-xs font-semibold text-[#F7F4FB]">
            {match.id}
          </span>
          <StatusBadge status={lostItem.status} size="xs" />
          <span className="text-xs font-mono tabular-nums text-[#A89CBD]">
            Matched {formatRelativeTime(match.createdAt)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onDismiss && !isCompleted && !isVerified && (
            <button
              type="button"
              onClick={() => onDismiss(match.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-[#B8ADC7] hover:text-white transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dismiss</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              isCompleted || isVerified ? onInspectCase(lostItem.id) : onVerify(match)
            }
            className="gradient-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs whitespace-nowrap"
          >
            {isCompleted ? (
              <>
                <span>View Case</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            ) : isVerified ? (
              <>
                <span>Schedule Handover</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isPending ? 'Continue Verify' : 'Verify Ownership'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Side-by-side Lost vs Found + Center Confidence Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-5 items-center">
        {/* Lost Item Side */}
        <button
          type="button"
          onClick={() => onInspectCase(lostItem.id)}
          className="group text-left flex items-start gap-4 p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] hover:border-[#FF5E7E]/35 transition-all hover:-translate-y-0.5"
        >
          <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/[0.06]">
            <ItemMediaFrame
              photoUrl={lostItem.photoUrl}
              title={lostItem.title}
              category={lostItem.category}
              type="lost"
              aspectClass="w-full h-full"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <ReportTypeBadge type="lost" />
              <span className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                {lostItem.id}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FF8CA3] transition-colors line-clamp-1">
              {lostItem.title}
            </h3>
            <p className="flex items-center gap-1 text-xs text-[#9C90AD] truncate">
              <MapPin className="w-3 h-3 shrink-0 text-[#A89CBD]" aria-hidden="true" />
              <span className="truncate">{lostItem.location}</span>
            </p>
            <p className="text-[11px] text-[#A89CBD]">Owner: {lostItem.reporterName}</p>
          </div>
        </button>

        {/* Circular Confidence Score Ring */}
        <div className="flex flex-col items-center justify-center py-1">
          <ConfidenceRing score={match.overallConfidence} size={88} />
        </div>

        {/* Found Item Side */}
        <button
          type="button"
          onClick={() => onInspectCase(foundItem.id)}
          className="group text-left flex items-start gap-4 p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] hover:border-[#FFC107]/35 transition-all hover:-translate-y-0.5"
        >
          <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/[0.06]">
            <ItemMediaFrame
              photoUrl={foundItem.photoUrl}
              title={foundItem.title}
              category={foundItem.category}
              type="found"
              aspectClass="w-full h-full"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <ReportTypeBadge type="found" />
              <span className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                {foundItem.id}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FFD65B] transition-colors line-clamp-1">
              {foundItem.title}
            </h3>
            <p className="flex items-center gap-1 text-xs text-[#9C90AD] truncate">
              <MapPin className="w-3 h-3 shrink-0 text-[#A89CBD]" aria-hidden="true" />
              <span className="truncate">{foundItem.location}</span>
            </p>
            <p className="text-[11px] text-[#A89CBD]">Finder: {foundItem.reporterName}</p>
          </div>
        </button>
      </div>

      {/* Why They Match + Expandable Score & Clue Comparison */}
      <div className="pt-4 border-t border-white/[0.07] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <p className="section-kicker text-[10px] flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#FFC107]" aria-hidden="true" />
              <span>Why They Match</span>
            </p>
            <p className="text-xs sm:text-sm text-[#C8BED8] leading-relaxed">
              {match.explanation}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-semibold text-[#E5DCF2] transition-colors whitespace-nowrap self-start sm:self-center shrink-0"
          >
            <span>{expanded ? 'Hide Breakdown' : 'Inspect Clues & Scores'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180 text-[#FFC107]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="pt-3 space-y-4">
                {/* Animated 4-axis breakdown bars */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-xl bg-[#0F0A17] border border-white/[0.06]">
                  {dimensions.map((d) => (
                    <div key={d.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#9C90AD]">{d.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#F7F4FB]">
                          {d.val}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, Math.max(0, d.val))}%` }}
                          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full"
                          style={{ background: 'var(--accent-gradient)' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Shared Clues & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] space-y-2">
                    <p className="section-kicker text-[10px] text-emerald-300">
                      Matching Clues
                    </p>
                    <ul className="space-y-1 text-[#D6CCE4]">
                      {match.sharedClues.map((clue, idx) => (
                        <li key={idx}>• {clue}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] space-y-2">
                    <p className="section-kicker text-[10px] text-[#9C90AD]">
                      Notes &amp; Differences
                    </p>
                    {match.discrepancies.length > 0 ? (
                      <ul className="space-y-1 text-[#B8ADC7]">
                        {match.discrepancies.map((d, idx) => (
                          <li key={idx}>• {d}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[#A89CBD]">No conflicting attributes detected.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}
