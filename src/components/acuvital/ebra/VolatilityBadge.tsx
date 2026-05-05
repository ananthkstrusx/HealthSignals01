/**
 * VolatilityBadge — Shared UI component for EBRA complementary tiles.
 * 
 * Displays a compact volatility indicator when a spike or dip is detected.
 * Renders nothing (null) when no event is present.
 * Informational only — never diagnostic.
 */

import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  type VolatilityEvent,
  getVolatilityBadgeConfig,
  getVolatilityNarrative,
} from '@/services/acuvital/ebra/volatilityDetection';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface VolatilityBadgeProps {
  event: VolatilityEvent | null | undefined;
  /** Domain name for narrative (e.g., "recovery patterns", "vascular reactivity") */
  domain: string;
  className?: string;
}

export function VolatilityBadge({ event, domain, className }: VolatilityBadgeProps) {
  if (!event) return null;

  const config = getVolatilityBadgeConfig(event);
  const narrative = getVolatilityNarrative(event, domain);
  const Icon = config.iconDirection === 'up' ? ArrowUp : ArrowDown;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn(
            'flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px]',
            config.bgColor,
            config.borderColor,
            config.color,
            className
          )}>
            <Icon className="h-3 w-3" />
            <span className="font-medium">{config.label}</span>
            <span className="opacity-70">•</span>
            <span className={cn(
              'text-[9px]',
              event.persisted ? 'font-semibold' : 'opacity-70'
            )}>
              {config.sublabel}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[260px] text-xs">
          <p>{narrative}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default VolatilityBadge;
