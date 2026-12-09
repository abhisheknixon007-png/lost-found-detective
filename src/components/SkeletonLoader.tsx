import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function SkeletonLoader({
  statusMessage,
  lines = 3,
}: {
  statusMessage: string;
  lines?: number;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="detective-card p-5 space-y-4 border-[#FF5E7E]/25 bg-[#171024]"
    >
      <div className="flex items-center gap-3">
        <div
          className="w-2.5 h-2.5 rounded-full animate-pulse"
          style={{ background: 'var(--accent-gradient)' }}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold gradient-text tracking-wide">
          {statusMessage}
        </span>
      </div>
      <div className="space-y-2.5 animate-pulse">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-3 rounded-lg bg-white/[0.08]"
            style={{ width: idx === lines - 1 ? '62%' : idx === 0 ? '92%' : '80%' }}
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorRetryBanner({
  title = 'AI Request Interrupted',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-rose-100">{title}</p>
          <p className="text-xs text-rose-200/85 leading-relaxed">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-xs font-semibold text-rose-100 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="detective-card p-10 sm:p-12 text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/[0.09] text-[#B8ADC7] flex items-center justify-center mx-auto">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#F7F4FB]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#9C90AD] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAction}
            className="gradient-btn px-5 py-2.5 rounded-xl text-xs"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
