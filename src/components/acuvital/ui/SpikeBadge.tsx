/**
 * SpikeBadge — Compact inline spike indicator for AcuVital tiles.
 * 
 * Shows directional arrow with severity color when a value deviates
 * significantly from its anchor/baseline after a scan.
 * Renders nothing when no spike detected.
 * 
 * AI Estimate – Not for Diagnostics
 */

import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { SpikeResult } from '@/utils/acuvital/valueBandFormatter';

interface SpikeBadgeProps {
  spike: SpikeResult;
  className?: string;
}

export function SpikeBadge({ spike, className }: SpikeBadgeProps) {
  if (!spike.isSpike) return null;

  const isMild = spike.severity === 'mild';
  const Icon = spike.direction === 'up' ? ArrowUp : ArrowDown;

  const colorClasses = isMild
    ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700'
    : 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700';

  const label = isMild ? 'Shift' : 'Spike';
  const narrativeDirection = spike.direction === 'up' ? 'above' : 'below';
  const narrative = `${spike.deviationPct}% ${narrativeDirection} baseline — monitor and recheck`;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9px] font-medium',
              colorClasses,
              className
            )}
          >
            <Icon className="h-2.5 w-2.5" />
            {label}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[220px] text-xs">
          <p>{narrative}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default SpikeBadge;
