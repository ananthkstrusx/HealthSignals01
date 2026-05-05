import React from 'react';
import { cn } from '@/lib/utils';
import type { ConfidenceLabel } from './types';

interface ConfidenceGaugeProps {
  score: number; // 0–1
  label: ConfidenceLabel;
  className?: string;
}

export const ConfidenceGauge: React.FC<ConfidenceGaugeProps> = ({ score, label, className }) => {
  const size = 140;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, score));
  const dashOffset = circumference * (1 - progress);

  const getColor = (s: number) => {
    if (s >= 0.85) return 'stroke-emerald-500';
    if (s >= 0.6) return 'stroke-amber-500';
    return 'stroke-red-500';
  };

  const getTextColor = (s: number) => {
    if (s >= 0.85) return 'text-emerald-600 dark:text-emerald-400';
    if (s >= 0.6) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="w-[120px] h-[120px] sm:w-[140px] sm:h-[140px]"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={stroke}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={cn(getColor(progress), 'transition-all duration-700 ease-out')}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        {/* Center text */}
        <text
          x="50%"
          y="48%"
          dominantBaseline="middle"
          textAnchor="middle"
          className={cn('fill-current font-bold', getTextColor(progress))}
          fontSize="28"
        >
          {Math.round(progress * 100)}%
        </text>
        <text
          x="50%"
          y="66%"
          dominantBaseline="middle"
          textAnchor="middle"
          className="fill-muted-foreground"
          fontSize="11"
        >
          Confidence
        </text>
      </svg>
      <span className={cn('text-xs font-semibold uppercase tracking-wider', getTextColor(progress))}>
        {label}
      </span>
    </div>
  );
};
