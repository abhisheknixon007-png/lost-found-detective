import React, { useState } from 'react';
import {
  Archive,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Link2,
  ShieldQuestion,
} from 'lucide-react';
import { NotificationItem, NotificationKind } from '../types';
import { formatDateTime } from '../utils/format';

interface NotificationFeedProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenNotification: (notification: NotificationItem) => void;
  compact?: boolean;
}

function NotificationTypeIcon({ kind }: { kind: NotificationKind }) {
  switch (kind) {
    case 'match':
      return (
        <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-400/25 text-purple-300 flex items-center justify-center shrink-0">
          <Link2 className="w-4 h-4" aria-hidden="true" />
        </div>
      );
    case 'verification':
      return (
        <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-300 flex items-center justify-center shrink-0">
          <ShieldQuestion className="w-4 h-4" aria-hidden="true" />
        </div>
      );
    case 'approval':
      return (
        <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        </div>
      );
    case 'recovery':
      return (
        <div className="w-8 h-8 rounded-xl bg-[#FF5E7E]/15 border border-[#FF5E7E]/25 text-[#FF8CA3] flex items-center justify-center shrink-0">
          <Archive className="w-4 h-4" aria-hidden="true" />
        </div>
      );
    default:
      return (
        <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.1] text-[#B8ADC7] flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4" aria-hidden="true" />
        </div>
      );
  }
}

export function NotificationFeed({
  notifications,
  onMarkAllRead,
  onOpenNotification,
  compact = false,
}: NotificationFeedProps) {
  const [filter, setFilter] = useState<'all' | NotificationKind>('all');
  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered =
    filter === 'all'
      ? notifications
      : notifications.filter((n) => n.kind === filter);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!compact && (
          <div
            role="group"
            aria-label="Filter notifications by type"
            className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#130E1C] border border-white/[0.08]"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'match', label: 'Matches' },
                { id: 'verification', label: 'Verification' },
                { id: 'approval', label: 'Approved' },
                { id: 'recovery', label: 'Recovered' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white/[0.1] text-[#F7F4FB]'
                    : 'text-[#B8ADC7] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-[#E5DCF2] transition-colors whitespace-nowrap ml-auto"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#FFC107]" aria-hidden="true" />
            <span>Mark all read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Items */}
      {filtered.length === 0 ? (
        <div className="detective-card p-10 text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#A89CBD] flex items-center justify-center mx-auto">
            <Bell className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#F7F4FB]">No notifications yet</p>
          <p className="text-xs text-[#B8ADC7]">
            Alerts appear here when matches are found, verification is requested, or claims are approved.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 transition-all duration-200 flex items-start justify-between gap-3.5 ${
                n.read
                  ? 'bg-[#130E1C] border-white/[0.07]'
                  : 'bg-[#1B1328] border-[#FF5E7E]/25 shadow-[0_0_20px_-10px_rgba(255,94,126,0.3)]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <NotificationTypeIcon kind={n.kind} />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-[#F7F4FB] leading-snug">
                      {n.title}
                    </h4>
                    {!n.read && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FF5E7E]/20 text-[#FF8CA3]">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#C5BAD6] leading-relaxed">{n.message}</p>
                  <p className="font-mono tabular-nums text-[11px] text-[#A89CBD]">
                    {formatDateTime(n.timestamp)}
                    {n.relatedItemId ? ` · ${n.relatedItemId}` : ''}
                    {n.relatedMatchId ? ` · ${n.relatedMatchId}` : ''}
                  </p>
                </div>
              </div>

              {n.relatedItemId && (
                <button
                  type="button"
                  onClick={() => onOpenNotification(n)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFC107] hover:text-[#FFD65B] whitespace-nowrap shrink-0 mt-0.5"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
