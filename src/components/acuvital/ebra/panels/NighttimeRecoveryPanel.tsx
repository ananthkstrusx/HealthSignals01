/**
 * Nighttime Recovery Intelligence (NRI) Panel
 * 
 * Displays nighttime recovery status without numeric values.
 * Assesses whether physiology resets overnight.
 */

import React from 'react';
import { Moon, Sun, TrendingUp, TrendingDown, Minus, Info, Clock } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { type VolatilityEvent } from '@/services/acuvital/ebra/volatilityDetection';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface NighttimeRecoveryPanelProps {
  className?: string;
}

// Simulated data - in production would come from useAdvancedTechniques hook
const getNRIData = (): {
  status: StatusType;
  trend: 'improving' | 'stable' | 'declining';
  confidence: number;
  dataGate: 'sufficient' | 'awaiting_pm' | 'awaiting_am' | 'insufficient';
  contextMessage: string;
  ebraContribution: string;
  lastMorningScan: string | null;
  lastEveningScan: string | null;
  volatilityEvent: VolatilityEvent | null;
} => ({
  status: 'Awaiting Data',
  trend: 'stable',
  confidence: 0.45,
  dataGate: 'awaiting_pm',
  contextMessage: 'Evening scan needed to assess overnight recovery patterns',
  ebraContribution: 'Nighttime recovery failure increases EBRA risk weighting for early awareness',
  lastMorningScan: '08:32 AM',
  lastEveningScan: null,
  volatilityEvent: null,
});

type StatusType = 'Complete' | 'Partial' | 'Incomplete' | 'Non-dipping' | 'Awaiting Data';

const STATUS_CONFIG: Record<StatusType, { color: string; bgColor: string; borderColor: string }> = {
  'Complete': { 
    color: 'text-green-700 dark:text-green-400', 
    bgColor: 'bg-green-50 dark:bg-green-900/20', 
    borderColor: 'border-green-200 dark:border-green-800' 
  },
  'Partial': { 
    color: 'text-blue-700 dark:text-blue-400', 
    bgColor: 'bg-blue-50 dark:bg-blue-900/20', 
    borderColor: 'border-blue-200 dark:border-blue-800' 
  },
  'Incomplete': { 
    color: 'text-amber-700 dark:text-amber-400', 
    bgColor: 'bg-amber-50 dark:bg-amber-900/20', 
    borderColor: 'border-amber-200 dark:border-amber-800' 
  },
  'Non-dipping': { 
    color: 'text-red-700 dark:text-red-400', 
    bgColor: 'bg-red-50 dark:bg-red-900/20', 
    borderColor: 'border-red-200 dark:border-red-800' 
  },
  'Awaiting Data': { 
    color: 'text-gray-600 dark:text-gray-400', 
    bgColor: 'bg-gray-50 dark:bg-gray-800/50', 
    borderColor: 'border-gray-200 dark:border-gray-700' 
  },
};

export function NighttimeRecoveryPanel({ className }: NighttimeRecoveryPanelProps) {
  const data = getNRIData();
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
            <Moon className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Nighttime Recovery Intelligence
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                Overnight physiological reset assessment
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
            Nighttime Recovery
          </span>
          <span className={cn('text-2xl font-bold', config.color)}>
            {data.status}
          </span>
          
          {/* Trend Indicator (only show if data sufficient) */}
          {data.status !== 'Awaiting Data' && (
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
          )}
        </div>

        {/* AM/PM Scan Status */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-2 bg-muted/20 dark:bg-united-navy/20 rounded-lg border border-muted/30 dark:border-gray-700">
            <Sun className="h-4 w-4 text-amber-500" />
            <div>
              <span className="text-[10px] text-muted-foreground dark:text-gray-400 block">Morning Scan</span>
              <span className="text-xs font-medium text-foreground dark:text-gray-200">
                {data.lastMorningScan || 'Not detected'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 bg-muted/20 dark:bg-united-navy/20 rounded-lg border border-muted/30 dark:border-gray-700">
            <Moon className="h-4 w-4 text-indigo-500" />
            <div>
              <span className="text-[10px] text-muted-foreground dark:text-gray-400 block">Evening Scan</span>
              <span className={cn(
                'text-xs font-medium',
                data.lastEveningScan ? 'text-foreground dark:text-gray-200' : 'text-amber-600 dark:text-amber-400'
              )}>
                {data.lastEveningScan || 'Needed'}
              </span>
            </div>
          </div>
        </div>

        {/* Volatility Badge */}
        <VolatilityBadge event={data.volatilityEvent} domain="overnight recovery" />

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

        {/* Requirement Note */}
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/80 dark:text-gray-500 pt-2 border-t border-muted/30 dark:border-gray-700">
          <Clock className="h-3.5 w-3.5" />
          <span>Requires both AM and PM scans within 24h for complete assessment</span>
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

export default NighttimeRecoveryPanel;
