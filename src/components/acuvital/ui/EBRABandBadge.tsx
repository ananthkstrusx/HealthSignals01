/**
 * EBRA Band Badge Component
 * 
 * Visual indicator for EBRA risk band
 * Uses United Airlines themed colors
 * No numeric values - visual only
 */

import React from 'react';
import { 
  CheckCircle, 
  TrendingUp, 
  AlertCircle, 
  AlertTriangle, 
  XCircle, 
  HelpCircle,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EBRABand, EBRATrend, EBRAConfidence } from '@/services/acuvital/ebraService';

interface EBRABandBadgeProps {
  band: EBRABand;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

const BAND_CONFIG: Record<EBRABand, {
  icon: React.ElementType;
  label: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  description: string;
}> = {
  'Stable': {
    icon: CheckCircle,
    label: 'Stable',
    bgColor: 'bg-green-100 dark:bg-green-900/30',
    textColor: 'text-green-700 dark:text-green-400',
    borderColor: 'border-green-300 dark:border-green-700',
    description: 'Normal variability',
  },
  'Shallow Drift': {
    icon: TrendingUp,
    label: 'Shallow Drift',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
    textColor: 'text-yellow-700 dark:text-yellow-400',
    borderColor: 'border-yellow-300 dark:border-yellow-700',
    description: 'Mild, transient',
  },
  'Moderate': {
    icon: AlertCircle,
    label: 'Moderate',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    textColor: 'text-orange-700 dark:text-orange-400',
    borderColor: 'border-orange-300 dark:border-orange-700',
    description: 'Sustained deviation',
  },
  'Deep': {
    icon: AlertTriangle,
    label: 'Deep',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    textColor: 'text-red-600 dark:text-red-400',
    borderColor: 'border-red-300 dark:border-red-700',
    description: 'Multi-system stress',
  },
  'Critical': {
    icon: XCircle,
    label: 'Critical',
    bgColor: 'bg-red-200 dark:bg-red-900/50',
    textColor: 'text-red-700 dark:text-red-300',
    borderColor: 'border-red-400 dark:border-red-600',
    description: 'Severe, persistent',
  },
  'Indeterminate': {
    icon: HelpCircle,
    label: 'Indeterminate',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
    textColor: 'text-gray-500 dark:text-gray-400',
    borderColor: 'border-gray-300 dark:border-gray-600',
    description: 'Insufficient data',
  },
};

const SIZE_CLASSES = {
  sm: {
    container: 'px-2 py-1 text-xs gap-1',
    icon: 'h-3 w-3',
  },
  md: {
    container: 'px-3 py-1.5 text-sm gap-1.5',
    icon: 'h-4 w-4',
  },
  lg: {
    container: 'px-4 py-2 text-base gap-2',
    icon: 'h-5 w-5',
  },
};

export function EBRABandBadge({ band, size = 'md', showLabel = true, className }: EBRABandBadgeProps) {
  const config = BAND_CONFIG[band];
  const sizeClasses = SIZE_CLASSES[size];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full font-medium border',
        config.bgColor,
        config.textColor,
        config.borderColor,
        sizeClasses.container,
        className
      )}
    >
      <Icon className={sizeClasses.icon} />
      {showLabel && <span>{config.label}</span>}
    </div>
  );
}

interface EBRATrendArrowProps {
  trend: EBRATrend;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function EBRATrendArrow({ trend, size = 'md', className }: EBRATrendArrowProps) {
  if (!trend) return null;

  const sizeClasses = SIZE_CLASSES[size];
  
  const trendConfig = {
    improving: {
      icon: ArrowDown,
      color: 'text-green-600 dark:text-green-400',
      label: 'Improving',
    },
    stable: {
      icon: Minus,
      color: 'text-gray-500 dark:text-gray-400',
      label: 'Stable',
    },
    worsening: {
      icon: ArrowUp,
      color: 'text-red-600 dark:text-red-400',
      label: 'Worsening',
    },
  };

  const config = trendConfig[trend];
  const Icon = config.icon;

  return (
    <div className={cn('inline-flex items-center gap-1', config.color, className)}>
      <Icon className={sizeClasses.icon} />
      <span className="text-xs">{config.label}</span>
    </div>
  );
}

interface EBRAConfidenceBadgeProps {
  confidence: EBRAConfidence;
  className?: string;
}

export function EBRAConfidenceBadge({ confidence, className }: EBRAConfidenceBadgeProps) {
  const config: Record<EBRAConfidence, { bg: string; text: string }> = {
    'High': { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
    'Medium': { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
    'Low': { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
    'Insufficient': { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-500 dark:text-gray-400' },
  };

  const colors = config[confidence];

  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
      colors.bg,
      colors.text,
      className
    )}>
      {confidence} Confidence
    </span>
  );
}

interface ComponentIndicatorProps {
  label: string;
  active: boolean;
  className?: string;
}

export function ComponentIndicator({ label, active, className }: ComponentIndicatorProps) {
  return (
    <div className={cn(
      'flex flex-col items-center gap-1 p-2 rounded-lg border',
      active 
        ? 'bg-united-gold/10 border-united-gold text-united-navy' 
        : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-muted-foreground',
      className
    )}>
      <div className={cn(
        'w-2 h-2 rounded-full',
        active ? 'bg-united-gold' : 'bg-gray-300 dark:bg-gray-600'
      )} />
      <span className="text-[10px] font-medium">{label}</span>
    </div>
  );
}

export default EBRABandBadge;
