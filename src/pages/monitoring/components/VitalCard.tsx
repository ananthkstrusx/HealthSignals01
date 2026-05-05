/**
 * VitalCard – Bedside vital sign display
 * PRD §2: Large numeric, trend arrow, timestamp, stale greying, abnormal border flash
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Minus, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export type TrendDirection = 'up' | 'down' | 'stable';
export type VitalStatus = 'normal' | 'warning' | 'critical';

export interface VitalCardProps {
  label: string;
  value: number | string | null;
  unit: string;
  trend?: TrendDirection;
  timestamp?: string;
  status?: VitalStatus;
  isStale?: boolean;
  className?: string;
}

const trendIcons: Record<TrendDirection, React.ElementType> = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

const statusBorder: Record<VitalStatus, string> = {
  normal: 'border-border',
  warning: 'border-warning animate-pulse',
  critical: 'border-destructive animate-pulse',
};

export function VitalCard({
  label,
  value,
  unit,
  trend = 'stable',
  timestamp,
  status = 'normal',
  isStale = false,
  className,
}: VitalCardProps) {
  const TrendIcon = trendIcons[trend];
  const timeAgo = timestamp ? formatDistanceToNow(new Date(timestamp), { addSuffix: true }) : null;

  return (
    <Card
      className={cn(
        'p-4 border-2 transition-all duration-300 min-h-[100px]',
        statusBorder[status],
        isStale && 'opacity-50',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
        <TrendIcon
          className={cn(
            'h-4 w-4',
            trend === 'up' && 'text-destructive',
            trend === 'down' && 'text-blue-500',
            trend === 'stable' && 'text-muted-foreground'
          )}
        />
      </div>

      <div className="mt-2 flex items-baseline gap-1">
        <span className={cn(
          'text-3xl font-bold tabular-nums text-foreground',
          isStale && 'line-through'
        )}>
          {value ?? '—'}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>

      {timeAgo && (
        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {isStale ? 'STALE – ' : ''}{timeAgo}
        </div>
      )}
    </Card>
  );
}

export default VitalCard;
