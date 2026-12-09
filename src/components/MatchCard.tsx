import React from 'react';
import { ArrowRight, MapPin, ShieldCheck, X } from 'lucide-react';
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
  const isCompleted = lostItem.status === 'Recovered';
  const isVerified = lostItem.status === 'Verified';
  const isPending = lostItem.status === 'Verification Pending';

  return (
    <article className="detective-card detective-card-interactive p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono tabular-nums text-xs font-semibold text-[#F7F4FB]">
            {match.id}
          </span>
          <StatusBadge status={lostItem.status} size="xs" />
          <span className="text-xs font-mono tabular-nums text-[#847896]">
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
            onClick={() => (isCompleted || isVerified ? onInspectCase(lostItem.id) : onVerify(match))}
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
          className="group text-left flex items-start gap-4 p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] hover:border-[#FF5E7E]/30 transition-colors"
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
              <span className="font-mono tabular-nums text-[11px] text-[#847896]">
                {lostItem.id}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FF8CA3] transition-colors line-clamp-1">
              {lostItem.title}
            </h3>
            <p className="flex items-center gap-1 text-xs text-[#9C90AD] truncate">
              <MapPin className="w-3 h-3 shrink-0 text-[#847896]" aria-hidden="true" />
              <span className="truncate">{lostItem.location}</span>
            </p>
            <p className="text-[11px] text-[#847896]">
              Owner: {lostItem.reporterName}
            </p>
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
          className="group text-left flex items-start gap-4 p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06] hover:border-[#FFC107]/30 transition-colors"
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
              <span className="font-mono tabular-nums text-[11px] text-[#847896]">
                {foundItem.id}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#F7F4FB] group-hover:text-[#FFD65B] transition-colors line-clamp-1">
              {foundItem.title}
            </h3>
            <p className="flex items-center gap-1 text-xs text-[#9C90AD] truncate">
              <MapPin className="w-3 h-3 shrink-0 text-[#847896]" aria-hidden="true" />
              <span className="truncate">{foundItem.location}</span>
            </p>
            <p className="text-[11px] text-[#847896]">
              Finder: {foundItem.reporterName}
            </p>
          </div>
        </button>
      </div>

      {/* Why They Match Explanation + 4-Axis Mini Scores */}
      <div className="pt-4 border-t border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="section-kicker text-[10px]">Why They Match</p>
          <p className="text-xs sm:text-sm text-[#C8BED8] leading-relaxed">
            {match.explanation}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          {[
            { label: 'Visual', val: match.visualAttributeScore },
            { label: 'Text', val: match.descriptionScore },
            { label: 'Time', val: match.timeProximityScore },
            { label: 'Location', val: match.locationProximityScore },
          ].map((m) => (
            <div
              key={m.label}
              className="px-3 py-2 rounded-xl bg-[#0F0A17] border border-white/[0.06] text-center"
            >
              <span className="block text-[10px] uppercase tracking-wider text-[#847896]">
                {m.label}
              </span>
              <span className="block font-mono tabular-nums text-xs font-semibold text-[#F7F4FB] mt-0.5">
                {m.val}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
