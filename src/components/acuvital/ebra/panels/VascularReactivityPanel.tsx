/**
 * Vascular Reactivity Score (VRS) Panel
 * 
 * Displays vascular reactivity status without numeric values.
 * Measures how flexibly facial microvasculature responds to normal stimuli.
 */

import React from 'react';
import { Heart, TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { type VolatilityEvent } from '@/services/acuvital/ebra/volatilityDetection';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface VascularReactivityPanelProps {
  className?: string;
}

// Simulated data - in production would come from useAdvancedTechniques hook
const getVRSData = (): {
  status: StatusType;
  trend: 'improving' | 'stable' | 'declining';
  confidence: number;
  contextMessage: string;
  ebraContribution: string;
  volatilityEvent: VolatilityEvent | null;
} => ({
  status: 'Normal',
  trend: 'stable',
  confidence: 0.68,
  contextMessage: 'Vascular responsiveness within expected range • Adequate adaptability',
  ebraContribution: 'Contextualizes BP variability for EBRA - separates functional variability from structural changes',
  volatilityEvent: null,
});

type StatusType = 'Flexible' | 'Normal' | 'Reduced' | 'Hyper-reactive' | 'Awaiting Data';

const STATUS_CONFIG: Record<StatusType, { color: string; bgColor: string; borderColor: string }> = {
  'Flexible': { 
    color: 'text-green-700 dark:text-green-400', 
    bgColor: 'bg-green-50 dark:bg-green-900/20', 
    borderColor: 'border-green-200 dark:border-green-800' 
  },
  'Normal': { 
    color: 'text-blue-700 dark:text-blue-400', 
    bgColor: 'bg-blue-50 dark:bg-blue-900/20', 
    borderColor: 'border-blue-200 dark:border-blue-800' 
  },
  'Reduced': { 
    color: 'text-amber-700 dark:text-amber-400', 
    bgColor: 'bg-amber-50 dark:bg-amber-900/20', 
    borderColor: 'border-amber-200 dark:border-amber-800' 
  },
  'Hyper-reactive': { 
    color: 'text-orange-700 dark:text-orange-400', 
    bgColor: 'bg-orange-50 dark:bg-orange-900/20', 
    borderColor: 'border-orange-200 dark:border-orange-800' 
  },
  'Awaiting Data': { 
    color: 'text-gray-600 dark:text-gray-400', 
    bgColor: 'bg-gray-50 dark:bg-gray-800/50', 
    borderColor: 'border-gray-200 dark:border-gray-700' 
  },
};

export function VascularReactivityPanel({ className }: VascularReactivityPanelProps) {
  const data = getVRSData();
  const config = STATUS_CONFIG[data.status];

  const TrendIcon = data.trend === 'improving' 
    ? TrendingUp 
    : data.trend === 'declining' 
      ? TrendingDown 
      : Minus;

  const trendLabel = data.trend === 'improving' 
    ? 'Improving' 
    : data.trend === 'declining' 
      ? 'Declining' 
      : 'Stable';

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Vascular Reactivity Score
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                Facial microvasculature flexibility assessment
              </CardDescription>
            </div>
          </div>
          <Badge 
            variant="outline" 
            className={cn(
              'text-[10px]',
              data.confidence >= 0.7 
                ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800' 
                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'
            )}
          >
            {Math.round(data.confidence * 100)}% Confidence
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Status Display */}
        <div className={cn(
          'flex flex-col items-center justify-center py-6 rounded-lg border-2',
          config.bgColor,
          config.borderColor
        )}>
          <span className="text-xs text-muted-foreground dark:text-gray-400 mb-1">
            Vascular Reactivity
          </span>
          <span className={cn('text-2xl font-bold', config.color)}>
            {data.status}
          </span>
          
          {/* Trend Indicator */}
          <div className="flex items-center gap-1.5 mt-2">
            <TrendIcon className={cn(
              'h-4 w-4',
              data.trend === 'improving' ? 'text-green-600 dark:text-green-400' :
              data.trend === 'declining' ? 'text-red-600 dark:text-red-400' :
              'text-gray-500 dark:text-gray-400'
            )} />
            <span className="text-xs text-muted-foreground dark:text-gray-400">
              Trend: {trendLabel}
            </span>
          </div>
        </div>

        {/* Volatility Badge */}
        <VolatilityBadge event={data.volatilityEvent} domain="vascular reactivity" />

        {/* Context Message */}
        <div className="bg-muted/30 dark:bg-united-navy/30 rounded-lg p-3 border border-muted/50 dark:border-gray-700">
          <p className="text-xs text-foreground dark:text-gray-200 leading-relaxed">
            {data.contextMessage}
          </p>
        </div>

        {/* EBRA Contribution */}
        <div className="flex items-start gap-2 text-[10px] text-muted-foreground dark:text-gray-400">
          <Info className="h-3.5 w-3.5 mt-0.5 text-united-gold flex-shrink-0" />
          <span>
            <strong className="text-foreground dark:text-gray-200">EBRA Contribution:</strong>{' '}
            {data.ebraContribution}
          </span>
        </div>

        {/* Adaptability Note */}
        <div className="text-[10px] text-muted-foreground/80 dark:text-gray-500 pt-2 border-t border-muted/30 dark:border-gray-700">
          <span className="font-medium text-foreground dark:text-gray-300">Note:</span>{' '}
          Reactivity describes adaptability, not damage. Normal variation is expected.
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end">
          <Badge variant="outline" className="text-[8px] bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800">
            Inferred
          </Badge>
        </div>

        {/* Disclaimer */}
        <p className="text-[9px] text-center text-muted-foreground/70 dark:text-gray-500 italic">
          AI Estimate (Formula-based) – Not for Diagnostics
        </p>
      </CardContent>
    </Card>
  );
}

export default VascularReactivityPanel;
