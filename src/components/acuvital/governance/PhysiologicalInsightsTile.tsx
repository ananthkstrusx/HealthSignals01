/**
 * PhysiologicalInsightsTile
 * COA-aware primary tile for AcuVital One dashboard.
 * Reflects governance status visually before any user interaction.
 */

import React from 'react';
import { Activity, ShieldCheck, ShieldAlert, Loader2, ShieldOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { COAStatus } from '@/services/clinical-oversight/governance/coaTypes';

interface PhysiologicalInsightsTileProps {
  coaStatus: COAStatus;
  validationTimestamp?: string;
  isSelected: boolean;
  onClick: () => void;
}

const STATUS_CONFIG: Record<COAStatus, {
  badge: string;
  badgeClass: string;
  icon: React.ElementType;
  subtitle: string;
  clickable: boolean;
}> = {
  APPROVED: {
    badge: 'Validated',
    badgeClass: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    icon: ShieldCheck,
    subtitle: 'All insights governed and cleared',
    clickable: true,
  },
  CONDITIONAL: {
    badge: 'Partial',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    icon: ShieldAlert,
    subtitle: 'Some insights still stabilizing',
    clickable: true,
  },
  DEFERRED: {
    badge: 'Validating',
    badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    icon: Loader2,
    subtitle: 'Validating your physiological insights…',
    clickable: true,
  },
  REJECTED: {
    badge: 'Unavailable',
    badgeClass: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    icon: ShieldOff,
    subtitle: 'Insights currently unavailable',
    clickable: false,
  },
};

export function PhysiologicalInsightsTile({
  coaStatus,
  validationTimestamp,
  isSelected,
  onClick,
}: PhysiologicalInsightsTileProps) {
  const config = STATUS_CONFIG[coaStatus];
  const StatusIcon = config.icon;

  const formattedTime = validationTimestamp
    ? new Date(validationTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <button
      onClick={config.clickable ? onClick : undefined}
      disabled={!config.clickable}
      className={cn(
        'flex flex-col items-center justify-center p-4 sm:p-6 rounded-lg border-2 transition-all duration-200',
        'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-united-gold/50',
        'min-h-[88px] touch-manipulation col-span-2',
        isSelected
          ? 'bg-united-navy text-white border-united-gold shadow-lg'
          : 'bg-white dark:bg-card border-united-blue-light hover:border-united-gold',
        !config.clickable && 'opacity-60 cursor-not-allowed'
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <Activity className={cn('h-6 w-6', isSelected ? 'text-united-gold' : 'text-united-navy dark:text-white')} />
        <span className={cn('font-bold text-sm sm:text-base', isSelected ? 'text-white' : 'text-united-navy dark:text-white')}>
          Physiological Insights
        </span>
      </div>

      {/* Oversight badge */}
      <Badge className={cn('text-[10px] px-2 py-0 mt-1', config.badgeClass)}>
        <StatusIcon className={cn('h-3 w-3 mr-1', coaStatus === 'DEFERRED' && 'animate-spin')} />
        {config.badge}
        {formattedTime && coaStatus === 'APPROVED' && ` • ${formattedTime}`}
      </Badge>

      <span className={cn('text-xs mt-1 text-center', isSelected ? 'text-white/70' : 'text-muted-foreground')}>
        {config.subtitle}
      </span>
    </button>
  );
}
