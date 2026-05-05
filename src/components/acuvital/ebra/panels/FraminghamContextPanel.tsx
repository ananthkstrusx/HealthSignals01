/**
 * Framingham-Informed Cardiovascular Risk Context (F-CRC) Panel
 * 
 * Displays population-relative cardiovascular context without diagnostic claims.
 * "We use Framingham logic as context, not as a score."
 */

import React from 'react';
import { HeartPulse, TrendingUp, TrendingDown, Minus, Info, ShieldAlert } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  type FCRCContextBand,
  type FCRCDirection,
  type FCRCResult,
  getContextBandLabel,
  getContextBandConfig,
} from '@/services/acuvital/framinghamContextService';

interface FraminghamContextPanelProps {
  className?: string;
}

// Simulated data — in production would come from computeFCRCContext via hook
const getSimulatedFCRC = (): FCRCResult => ({
  contextBand: 'AT_BASELINE',
  direction: 'Stable',
  confidence: 0.68,
  ebraVigilanceModifier: 0,
  narrative: 'This pattern appears stable compared to population norms.',
  gatingPassed: true,
});

export function FraminghamContextPanel({ className }: FraminghamContextPanelProps) {
  const data = getSimulatedFCRC();
  const bandConfig = getContextBandConfig(data.contextBand);
  const bandLabel = getContextBandLabel(data.contextBand);

  const TrendIcon = data.direction === 'Improving'
    ? TrendingUp
    : data.direction === 'Worsening'
      ? TrendingDown
      : Minus;

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Cardiovascular Risk Context
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                Framingham-informed population-relative context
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
            {data.gatingPassed ? `${Math.round(data.confidence * 100)}% Confidence` : 'Awaiting Data'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Gating Failed State */}
        {!data.gatingPassed && (
          <div className="flex flex-col items-center justify-center py-6 rounded-lg border-2 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700">
            <ShieldAlert className="h-8 w-8 text-gray-400 mb-2" />
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Insufficient Data
            </span>
            <span className="text-xs text-muted-foreground dark:text-gray-500 mt-1 text-center px-4">
              {data.gatingReason || 'Requires ≥5 scans over ≥3 days with SQI-passed signals'}
            </span>
          </div>
        )}

        {/* Context Band Display */}
        {data.gatingPassed && (
          <>
            <div className={cn(
              'flex flex-col items-center justify-center py-6 rounded-lg border-2',
              bandConfig.bgColor,
              bandConfig.borderColor
            )}>
              <span className="text-xs text-muted-foreground dark:text-gray-400 mb-1">
                Population-Relative Context
              </span>
              <span className={cn('text-2xl font-bold', bandConfig.color)}>
                {bandLabel}
              </span>

              {/* Direction Indicator */}
              <div className="flex items-center gap-1.5 mt-2">
                <TrendIcon className={cn(
                  'h-4 w-4',
                  data.direction === 'Improving' ? 'text-green-600 dark:text-green-400' :
                  data.direction === 'Worsening' ? 'text-red-600 dark:text-red-400' :
                  'text-gray-500 dark:text-gray-400'
                )} />
                <span className="text-xs text-muted-foreground dark:text-gray-400">
                  Trend: {data.direction}
                </span>
              </div>
            </div>

            {/* Volatility Badge */}
            <VolatilityBadge event={data.volatilityEvent} domain="SBP trajectory" />

            {/* Narrative */}
            <div className="bg-muted/30 dark:bg-united-navy/30 rounded-lg p-3 border border-muted/50 dark:border-gray-700">
              <p className="text-xs text-foreground dark:text-gray-200 leading-relaxed">
                {data.narrative}
              </p>
            </div>

            {/* EBRA Contribution */}
            {data.ebraVigilanceModifier > 0 && (
              <div className="flex items-start gap-2 text-[10px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2 border border-amber-200 dark:border-amber-800">
                <ShieldAlert className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                <span>
                  EBRA vigilance increased — cardiovascular context is amplifying risk awareness
                </span>
              </div>
            )}

            {/* EBRA Integration Note */}
            <div className="flex items-start gap-2 text-[10px] text-muted-foreground dark:text-gray-400">
              <Info className="h-3.5 w-3.5 mt-0.5 text-united-gold flex-shrink-0" />
              <span>
                <strong className="text-foreground dark:text-gray-200">EBRA Integration:</strong>{' '}
                Provides population-relative cardiovascular perspective — context influences EBRA vigilance but never escalates risk independently
              </span>
            </div>
          </>
        )}

        {/* Non-diagnostic badge */}
        <div className="flex items-center justify-between text-[10px] text-muted-foreground dark:text-gray-400 pt-2 border-t border-muted/30 dark:border-gray-700">
          <span>Context-only • Non-diagnostic</span>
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

export default FraminghamContextPanel;
