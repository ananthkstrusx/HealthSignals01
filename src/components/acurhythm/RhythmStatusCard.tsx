import React from 'react';
import { HeartPulse, Signal } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { RhythmState, SignalQuality } from './types';

interface RhythmStatusCardProps {
  rhythmState: RhythmState;
  signalQuality: SignalQuality;
  variabilityScore: number;
  timestamp: string;
}

const rhythmConfig: Record<RhythmState, { label: string; badgeClass: string; dotClass: string }> = {
  NORMAL: {
    label: 'Normal Sinus',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    dotClass: 'bg-emerald-500',
  },
  IRREGULAR: {
    label: 'Irregular',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
    dotClass: 'bg-amber-500',
  },
  AFIB_LIKELY: {
    label: 'AFib Likely',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30',
    dotClass: 'bg-red-500',
  },
};

const qualityConfig: Record<SignalQuality, { color: string; dotClass: string }> = {
  HIGH: { color: 'text-emerald-600 dark:text-emerald-400', dotClass: 'bg-emerald-500' },
  MEDIUM: { color: 'text-amber-600 dark:text-amber-400', dotClass: 'bg-amber-500' },
  LOW: { color: 'text-red-600 dark:text-red-400', dotClass: 'bg-red-500' },
};

export const RhythmStatusCard: React.FC<RhythmStatusCardProps> = ({
  rhythmState,
  signalQuality,
  variabilityScore,
  timestamp,
}) => {
  const rhythm = rhythmConfig[rhythmState];
  const quality = qualityConfig[signalQuality];

  return (
    <Card className="border-united-navy/20 dark:border-united-navy-lighter/30 overflow-hidden">
      {/* Header */}
      <div className="bg-united-navy-dark px-3 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2">
        <div className="bg-united-gold/20 rounded-lg p-1.5">
          <HeartPulse className="h-4 w-4 text-united-gold" />
        </div>
        <h3 className="text-sm sm:text-base font-semibold text-white">Rhythm Status</h3>
      </div>

      <CardContent className="p-3 sm:p-5 space-y-4">
        {/* Rhythm State */}
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm text-muted-foreground">Rhythm</span>
          <Badge variant="outline" className={cn('text-xs sm:text-sm min-h-[32px] px-3', rhythm.badgeClass)}>
            <span className={cn('h-2 w-2 rounded-full mr-1.5 animate-pulse', rhythm.dotClass)} />
            {rhythm.label}
          </Badge>
        </div>

        {/* Signal Quality */}
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
            <Signal className="h-3.5 w-3.5" />
            Signal Quality
          </span>
          <span className={cn('text-xs sm:text-sm font-medium flex items-center gap-1.5', quality.color)}>
            <span className={cn('h-2 w-2 rounded-full', quality.dotClass)} />
            {signalQuality}
          </span>
        </div>

        {/* Variability */}
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm text-muted-foreground">Variability</span>
          <span className="text-xs sm:text-sm font-medium text-foreground">
            {(variabilityScore * 100).toFixed(0)}%
          </span>
        </div>

        {/* Timestamp */}
        <div className="pt-2 border-t border-border">
          <span className="text-[10px] sm:text-xs text-muted-foreground">
            Last analyzed: {new Date(timestamp).toLocaleString()}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
