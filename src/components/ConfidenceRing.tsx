import React, { useId } from 'react';
import { motion } from 'motion/react';

interface ConfidenceRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ConfidenceRing({
  score,
  size = 84,
  strokeWidth = 7,
  label = 'Match',
}: ConfidenceRingProps) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% match confidence`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF5E7E" />
            <stop offset="55%" stopColor="#FF8F53" />
            <stop offset="100%" stopColor="#FFC107" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono tabular-nums text-lg font-bold text-[#F7F4FB] leading-none">
          {clamped}%
        </span>
        {label && (
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-widest text-[#9C90AD]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
