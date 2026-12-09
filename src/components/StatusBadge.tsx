import React, { useState } from 'react';
import {
  Backpack,
  Headphones,
  KeyRound,
  Laptop,
  Package,
  Smartphone,
  Umbrella,
  Wallet,
  Watch,
} from 'lucide-react';
import { CaseStatus, ItemCategory, ReportType } from '../types';
import { isSafeImageUrl } from '../utils/security';

export type BadgeStatus = CaseStatus | 'Closed';

const STATUS_BADGE_MAP: Record<
  BadgeStatus,
  { container: string; dot: string; label: string }
> = {
  Reported: {
    container: 'bg-blue-500/14 text-blue-200 border-blue-400/30',
    dot: 'bg-blue-400',
    label: 'Reported',
  },
  Matched: {
    container: 'bg-purple-500/16 text-purple-200 border-purple-400/30',
    dot: 'bg-purple-400',
    label: 'Matched',
  },
  'Verification Pending': {
    container: 'bg-amber-500/14 text-amber-200 border-amber-400/30',
    dot: 'bg-amber-400',
    label: 'Verification Pending',
  },
  Verified: {
    container: 'bg-emerald-500/14 text-emerald-200 border-emerald-400/30',
    dot: 'bg-emerald-400',
    label: 'Verified',
  },
  Recovered: {
    container: 'bg-emerald-500/16 text-emerald-200 border-emerald-400/35',
    dot: 'bg-emerald-400',
    label: 'Recovered',
  },
  Closed: {
    container: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
    dot: 'bg-slate-400',
    label: 'Closed',
  },
};

export function StatusBadge({
  status,
  size = 'sm',
}: {
  status: BadgeStatus;
  size?: 'xs' | 'sm';
}) {
  const cfg = STATUS_BADGE_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        size === 'xs' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${cfg.container}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function ReportTypeBadge({ type }: { type: ReportType }) {
  const isLost = type === 'lost';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase border whitespace-nowrap ${
        isLost
          ? 'bg-[#FF5E7E]/14 text-[#FF8CA3] border-[#FF5E7E]/30'
          : 'bg-[#FFC107]/14 text-[#FFD65B] border-[#FFC107]/30'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isLost ? 'bg-[#FF5E7E]' : 'bg-[#FFC107]'}`}
        aria-hidden="true"
      />
      <span>{isLost ? 'Lost' : 'Found'}</span>
    </span>
  );
}

export function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: ItemCategory | string;
  className?: string;
}) {
  switch (category) {
    case 'Phone':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'Wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'Backpack':
      return <Backpack className={className} aria-hidden="true" />;
    case 'Keys':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'Laptop':
      return <Laptop className={className} aria-hidden="true" />;
    case 'Umbrella':
      return <Umbrella className={className} aria-hidden="true" />;
    case 'Earbuds':
      return <Headphones className={className} aria-hidden="true" />;
    case 'Accessories':
      return <Watch className={className} aria-hidden="true" />;
    default:
      return <Package className={className} aria-hidden="true" />;
  }
}

interface ItemMediaFrameProps {
  photoUrl?: string;
  title: string;
  category: ItemCategory | string;
  type: ReportType;
  aspectClass?: string;
  roundedClass?: string;
}

export function ItemMediaFrame({
  photoUrl,
  title,
  category,
  type,
  aspectClass = 'aspect-[4/3]',
  roundedClass = '',
}: ItemMediaFrameProps) {
  const [imgError, setImgError] = useState(false);
  const safePhoto = isSafeImageUrl(photoUrl);

  if (safePhoto && photoUrl && !imgError) {
    return (
      <div
        className={`relative w-full ${aspectClass} ${roundedClass} overflow-hidden bg-[#0F0A17]`}
      >
        <img
          src={photoUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0B0710]/85 to-transparent"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClass} ${roundedClass} overflow-hidden bg-[#110B1A] flex flex-col items-center justify-center p-4 text-center`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255,94,126,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(255,193,7,0.18), transparent 55%)',
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
            type === 'lost'
              ? 'border-[#FF5E7E]/30 bg-[#FF5E7E]/12 text-[#FF8CA3]'
              : 'border-[#FFC107]/30 bg-[#FFC107]/12 text-[#FFD65B]'
          }`}
        >
          <CategoryIcon category={category} className="w-5 h-5" />
        </div>
        <span className="text-xs font-medium text-[#C8BED8]">{category}</span>
      </div>
    </div>
  );
}
