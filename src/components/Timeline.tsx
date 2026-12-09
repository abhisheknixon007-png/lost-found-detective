import React from 'react';
import { Check } from 'lucide-react';
import { CaseStatus, TimelineEvent } from '../types';
import { formatDateTime } from '../utils/format';

const STAGES: { status: CaseStatus; short: string }[] = [
  { status: 'Reported', short: 'Reported' },
  { status: 'Matched', short: 'Matched' },
  { status: 'Verification Pending', short: 'Verification' },
  { status: 'Verified', short: 'Verified' },
  { status: 'Recovered', short: 'Recovered' },
];

interface TimelineProps {
  currentStatus: CaseStatus;
  events: TimelineEvent[];
}

export function Timeline({ currentStatus, events }: TimelineProps) {
  const activeIndex = STAGES.findIndex((s) => s.status === currentStatus);

  return (
    <div className="space-y-6">
      {/* Responsive Status Pipeline: vertical on mobile, horizontal on md+ */}
      <ol className="flex flex-col md:grid md:grid-cols-5 gap-4 md:gap-2">
        {STAGES.map((stage, idx) => {
          const isCompleted =
            idx < activeIndex || (stage.status === 'Recovered' && currentStatus === 'Recovered');
          const isCurrent = idx === activeIndex && currentStatus !== 'Recovered';

          return (
            <li
              key={stage.status}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative flex md:flex-col items-start md:items-stretch gap-3 md:gap-2.5"
            >
              <div className="flex md:items-center flex-col md:flex-row items-center shrink-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono tabular-nums font-bold transition-all duration-300 ${
                    isCompleted
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                      : isCurrent
                      ? 'text-[#120916] shadow-[0_0_20px_rgba(255,94,126,0.45)]'
                      : 'bg-[#0F0A17] border border-white/[0.1] text-[#A89CBD]'
                  }`}
                  style={
                    isCurrent
                      ? { background: 'var(--accent-gradient)' }
                      : undefined
                  }
                >
                  {isCompleted ? <Check className="w-4 h-4" aria-hidden="true" /> : idx + 1}
                </div>

                {idx < STAGES.length - 1 && (
                  <div
                    className={`hidden md:block h-0.5 flex-1 ml-2 rounded-full ${
                      idx < activeIndex
                        ? 'bg-emerald-400/50'
                        : isCurrent
                        ? 'bg-gradient-to-r from-[#FF5E7E]/60 to-white/[0.08]'
                        : 'bg-white/[0.08]'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="pt-1 md:pt-0">
                <p
                  className={`text-xs font-semibold leading-snug ${
                    isCurrent
                      ? 'gradient-text'
                      : isCompleted
                      ? 'text-emerald-300'
                      : 'text-[#A89CBD]'
                  }`}
                >
                  {stage.status}
                </p>
                {isCurrent && (
                  <span className="block text-[10px] uppercase tracking-wider text-[#FFC107] mt-0.5">
                    Current Step
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Chronological Activity Log */}
      {events.length > 0 && (
        <div className="pt-5 border-t border-white/[0.08]">
          <p className="section-kicker mb-4">Case Event History</p>
          <ol className="space-y-3.5">
            {[...events].reverse().map((ev) => (
              <li
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 p-3.5 rounded-xl bg-[#0F0A17] border border-white/[0.06]"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium text-[#F7F4FB]">{ev.title}</p>
                  <p className="text-xs text-[#B8ADC7] leading-relaxed">{ev.detail}</p>
                </div>
                <time className="font-mono tabular-nums text-[11px] text-[#A89CBD] whitespace-nowrap shrink-0">
                  {formatDateTime(ev.timestamp)}
                </time>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
