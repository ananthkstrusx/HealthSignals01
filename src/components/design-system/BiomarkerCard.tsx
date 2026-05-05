import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { StatusChip, StatusType } from './StatusChip';
import { TrendingUp, TrendingDown, Minus, Sparkles, Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type TrendDirection = 'up' | 'down' | 'stable';

export interface BiomarkerRange {
  min: number;
  max: number;
  optimalMin?: number;
  optimalMax?: number;
}

export interface BiomarkerCardProps {
  name: string;
  value: number | string;
  unit: string;
  range?: BiomarkerRange;
  status?: StatusType;
  trend?: TrendDirection;
  aiDerived?: boolean;
  confidence?: number;
  explanation?: string;
  className?: string;
  compact?: boolean;
}

const trendIcons: Record<TrendDirection, React.ElementType> = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

export function BiomarkerCard({
  name,
  value,
  unit,
  range,
  status = 'normal',
  trend,
  aiDerived = false,
  confidence,
  explanation,
  className,
  compact = false,
}: BiomarkerCardProps) {
  const TrendIcon = trend ? trendIcons[trend] : null;
  const numericValue = typeof value === 'number' ? value : parseFloat(value);

  // Calculate position on range bar (0-100%)
  const rangePosition = React.useMemo(() => {
    if (!range || isNaN(numericValue)) return 50;
    const total = range.max - range.min;
    const position = ((numericValue - range.min) / total) * 100;
    return Math.max(0, Math.min(100, position));
  }, [numericValue, range]);

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-200',
        aiDerived && 'border-l-4 border-l-ai',
        compact ? 'p-3' : 'p-4',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className={cn('font-medium text-foreground', compact ? 'text-sm' : 'text-base')}>
            {name}
          </h4>
          
          {/* AI Derived Badge */}
          {aiDerived && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-1 rounded-full bg-ai-muted px-1.5 py-0.5 text-[10px] font-medium text-ai">
                  <Sparkles className="h-2.5 w-2.5" />
                  Derived
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">
                  This biomarker is AI-derived from optical analysis, not direct measurement.
                  Use as a screening indicator only.
                  {confidence && ` Confidence: ${Math.round(confidence * 100)}%`}
                </p>
              </TooltipContent>
            </Tooltip>
          )}

          {/* Explanation Tooltip */}
          {explanation && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">{explanation}</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Trend */}
        {trend && TrendIcon && (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              trend === 'up' && 'text-success',
              trend === 'down' && 'text-destructive',
              trend === 'stable' && 'text-muted-foreground'
            )}
          >
            <TrendIcon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Value */}
      <div className="flex items-baseline gap-1.5 mt-2">
        <span className={cn('font-bold', compact ? 'text-xl' : 'text-2xl')}>
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>

      {/* Range Bar */}
      {range && (
        <div className="mt-3">
          <div className="relative h-2 rounded-full bg-muted overflow-hidden">
            {/* Optimal range highlight */}
            {range.optimalMin !== undefined && range.optimalMax !== undefined && (
              <div
                className="absolute h-full bg-success/20"
                style={{
                  left: `${((range.optimalMin - range.min) / (range.max - range.min)) * 100}%`,
                  width: `${((range.optimalMax - range.optimalMin) / (range.max - range.min)) * 100}%`,
                }}
              />
            )}
            
            {/* Value indicator */}
            <div
              className={cn(
                'absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full border-2 border-background shadow-sm transition-all',
                status === 'normal' && 'bg-success',
                status === 'attention' && 'bg-warning',
                status === 'critical' && 'bg-destructive',
                !['normal', 'attention', 'critical'].includes(status) && 'bg-primary'
              )}
              style={{ left: `calc(${rangePosition}% - 6px)` }}
            />
          </div>

          {/* Range labels */}
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-muted-foreground">{range.min}</span>
            <span className="text-[10px] text-muted-foreground">{range.max}</span>
          </div>
        </div>
      )}

      {/* Status */}
      <div className="mt-2">
        <StatusChip status={status} size="sm" />
      </div>
    </Card>
  );
}
