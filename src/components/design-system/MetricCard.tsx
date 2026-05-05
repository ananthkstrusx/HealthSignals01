import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { StatusChip, StatusType } from './StatusChip';
import { TrendingUp, TrendingDown, Minus, LucideIcon, Sparkles } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type TrendDirection = 'up' | 'down' | 'stable';

export interface MetricCardProps {
  icon?: LucideIcon;
  value: string | number;
  unit?: string;
  label: string;
  status?: StatusType;
  trend?: TrendDirection;
  trendValue?: string;
  aiDerived?: boolean;
  confidence?: number;
  onClick?: () => void;
  className?: string;
  compact?: boolean;
  loading?: boolean;
}

const trendIcons: Record<TrendDirection, LucideIcon> = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

const trendColors: Record<TrendDirection, string> = {
  up: 'text-success',
  down: 'text-destructive',
  stable: 'text-muted-foreground',
};

export function MetricCard({
  icon: Icon,
  value,
  unit,
  label,
  status,
  trend,
  trendValue,
  aiDerived = false,
  confidence,
  onClick,
  className,
  compact = false,
  loading = false,
}: MetricCardProps) {
  const TrendIcon = trend ? trendIcons[trend] : null;

  const content = (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-200',
        onClick && 'cursor-pointer hover-elevate active:scale-[0.98]',
        aiDerived && 'border-l-4 border-l-ai',
        compact ? 'p-3' : 'p-4 sm:p-5',
        className
      )}
      onClick={onClick}
    >
      {/* AI Derived Badge */}
      {aiDerived && (
        <div className="absolute top-2 right-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1 rounded-full bg-ai-muted px-2 py-0.5 text-[10px] font-medium text-ai">
                <Sparkles className="h-3 w-3" />
                AI
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="text-xs">
                This value is derived by AI analysis and should be used as a screening indicator only.
                {confidence && ` Confidence: ${Math.round(confidence * 100)}%`}
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
      )}

      <div className="flex items-start gap-3">
        {/* Icon */}
        {Icon && (
          <div
            className={cn(
              'flex shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
              compact ? 'h-9 w-9' : 'h-10 w-10 sm:h-12 sm:w-12'
            )}
          >
            <Icon className={compact ? 'h-4 w-4' : 'h-5 w-5 sm:h-6 sm:w-6'} />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Label */}
          <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">
            {label}
          </p>

          {/* Value */}
          <div className="flex items-baseline gap-1.5 mt-0.5">
            {loading ? (
              <div className="h-7 w-16 animate-pulse rounded bg-muted" />
            ) : (
              <>
                <span
                  className={cn(
                    'font-bold tracking-tight',
                    compact ? 'text-xl' : 'text-2xl sm:text-3xl'
                  )}
                >
                  {value}
                </span>
                {unit && (
                  <span className="text-sm text-muted-foreground">{unit}</span>
                )}
              </>
            )}
          </div>

          {/* Footer: Status + Trend */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {status && <StatusChip status={status} size="sm" />}
            
            {trend && TrendIcon && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-xs font-medium',
                  trendColors[trend]
                )}
              >
                <TrendIcon className="h-3 w-3" />
                {trendValue && <span>{trendValue}</span>}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );

  return content;
}
