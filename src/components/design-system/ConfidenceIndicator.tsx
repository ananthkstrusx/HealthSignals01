import * as React from 'react';
import { cn } from '@/lib/utils';
import { Signal, SignalLow, SignalMedium, SignalHigh, Wifi, WifiOff } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type SignalQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'none';

export interface ConfidenceIndicatorProps {
  value: number; // 0-100 or 0-1
  showPercentage?: boolean;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ring' | 'bar' | 'signal';
  className?: string;
}

function getQuality(value: number): SignalQuality {
  // Normalize to 0-100
  const normalized = value <= 1 ? value * 100 : value;
  
  if (normalized >= 90) return 'excellent';
  if (normalized >= 70) return 'good';
  if (normalized >= 50) return 'fair';
  if (normalized > 0) return 'poor';
  return 'none';
}

const qualityColors: Record<SignalQuality, string> = {
  excellent: 'text-success',
  good: 'text-success',
  fair: 'text-warning',
  poor: 'text-destructive',
  none: 'text-muted-foreground',
};

const qualityBgColors: Record<SignalQuality, string> = {
  excellent: 'bg-success',
  good: 'bg-success',
  fair: 'bg-warning',
  poor: 'bg-destructive',
  none: 'bg-muted',
};

const qualityLabels: Record<SignalQuality, string> = {
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
  none: 'No Signal',
};

export function ConfidenceIndicator({
  value,
  showPercentage = true,
  showLabel = false,
  size = 'md',
  variant = 'ring',
  className,
}: ConfidenceIndicatorProps) {
  // Normalize to 0-100
  const normalized = value <= 1 ? value * 100 : value;
  const quality = getQuality(normalized);

  const sizes = {
    sm: { ring: 32, stroke: 3, text: 'text-[10px]', icon: 'h-3 w-3' },
    md: { ring: 48, stroke: 4, text: 'text-xs', icon: 'h-4 w-4' },
    lg: { ring: 64, stroke: 5, text: 'text-sm', icon: 'h-5 w-5' },
  };

  const config = sizes[size];

  // Ring variant
  if (variant === 'ring') {
    const radius = (config.ring - config.stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (normalized / 100) * circumference;

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn('relative inline-flex items-center justify-center', className)}>
            <svg
              width={config.ring}
              height={config.ring}
              className="-rotate-90"
            >
              {/* Background ring */}
              <circle
                cx={config.ring / 2}
                cy={config.ring / 2}
                r={radius}
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth={config.stroke}
              />
              {/* Progress ring */}
              <circle
                cx={config.ring / 2}
                cy={config.ring / 2}
                r={radius}
                fill="none"
                className={qualityColors[quality].replace('text-', 'stroke-')}
                strokeWidth={config.stroke}
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>
            {showPercentage && (
              <span
                className={cn(
                  'absolute font-semibold',
                  config.text,
                  qualityColors[quality]
                )}
              >
                {Math.round(normalized)}
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">
            Confidence: {Math.round(normalized)}% ({qualityLabels[quality]})
          </p>
        </TooltipContent>
      </Tooltip>
    );
  }

  // Bar variant
  if (variant === 'bar') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn('flex items-center gap-2', className)}>
            <div
              className={cn(
                'relative overflow-hidden rounded-full bg-muted',
                size === 'sm' && 'h-1.5 w-16',
                size === 'md' && 'h-2 w-24',
                size === 'lg' && 'h-2.5 w-32'
              )}
            >
              <div
                className={cn('h-full rounded-full transition-all duration-500', qualityBgColors[quality])}
                style={{ width: `${normalized}%` }}
              />
            </div>
            {showPercentage && (
              <span className={cn('font-medium', config.text, qualityColors[quality])}>
                {Math.round(normalized)}%
              </span>
            )}
            {showLabel && (
              <span className={cn('text-muted-foreground', config.text)}>
                {qualityLabels[quality]}
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">Signal confidence: {qualityLabels[quality]}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  // Signal variant
  const SignalIcon =
    quality === 'none' ? WifiOff :
    quality === 'poor' ? SignalLow :
    quality === 'fair' ? SignalMedium :
    quality === 'good' ? SignalHigh :
    Signal;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={cn('flex items-center gap-1.5', className)}>
          <SignalIcon className={cn(config.icon, qualityColors[quality])} />
          {showPercentage && (
            <span className={cn('font-medium', config.text, qualityColors[quality])}>
              {Math.round(normalized)}%
            </span>
          )}
          {showLabel && (
            <span className={cn('text-muted-foreground', config.text)}>
              {qualityLabels[quality]}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <p className="text-xs">
          Signal quality: {qualityLabels[quality]} ({Math.round(normalized)}%)
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
