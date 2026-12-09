import React from 'react';
import { motion } from 'motion/react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel: string;
  icon: React.ReactNode;
  accent?: 'coral' | 'blue' | 'purple' | 'emerald' | 'amber';
  active?: boolean;
  onClick?: () => void;
}

const ACCENT_STYLES: Record<NonNullable<StatCardProps['accent']>, string> = {
  coral: 'bg-[#FF5E7E]/12 text-[#FF7B95] border-[#FF5E7E]/25',
  blue: 'bg-blue-500/12 text-blue-300 border-blue-400/25',
  purple: 'bg-purple-500/12 text-purple-300 border-purple-400/25',
  emerald: 'bg-emerald-500/12 text-emerald-300 border-emerald-400/25',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-400/25',
};

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  accent = 'coral',
  active = false,
  onClick,
}: StatCardProps) {
  const Tag = onClick ? motion.button : motion.div;

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      aria-pressed={onClick ? active : undefined}
      onClick={onClick}
      whileHover={onClick ? { y: -2 } : undefined}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full text-left detective-card detective-card-interactive p-5 flex flex-col justify-between gap-4 ${
        onClick ? 'cursor-pointer' : ''
      } ${
        active
          ? 'border-[#FF5E7E]/60 bg-[#1B1228] shadow-[0_0_28px_-8px_rgba(255,94,126,0.45)]'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="section-kicker leading-tight">{label}</span>
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${ACCENT_STYLES[accent]}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      <div>
        <p className="text-3xl font-bold font-mono tabular-nums text-[#F7F4FB] tracking-tight">
          {value}
        </p>
        <p className="mt-1 text-xs text-[#9C90AD] flex items-center justify-between gap-2">
          <span>{sublabel}</span>
          {active && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FFC107]">
              Filtered
            </span>
          )}
        </p>
      </div>
    </Tag>
  );
}
