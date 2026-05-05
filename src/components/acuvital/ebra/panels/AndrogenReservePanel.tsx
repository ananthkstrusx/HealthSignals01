/**
 * Androgen Reserve Depletion Panel (EBRA Complementary)
 * 
 * Non-diagnostic assessment of age- and stress-related androgen reserve
 * depletion risk and neuro-endocrine imbalance.
 * Minimum 30-day rolling window. Strictly non-diagnostic.
 */

import React, { useState } from 'react';
import { Shield, Minus, TrendingDown, TrendingUp, Info, Calendar, BarChart3, ChevronDown, Eye, Activity, Moon as MoonIcon, Zap, Scan, Droplets, Heart } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { type VolatilityEvent } from '@/services/acuvital/ebra/volatilityDetection';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface AndrogenReservePanelProps {
  className?: string;
}

type TrajectoryType = 'Stable' | 'Early decline' | 'Accelerated decline' | 'Awaiting Data';
type ConfidenceType = 'Low' | 'Medium' | 'High';

const getAndrogenData = (): {
  trajectory: TrajectoryType;
  autonomicEndocrineImbalance: boolean;
  confidence: ConfidenceType;
  longitudinalVariabilityIndex: string;
  scansInWindow: number;
  windowDays: number;
  contextMessage: string;
  ebraContribution: string;
  volatilityEvent: VolatilityEvent | null;
} => ({
  trajectory: 'Awaiting Data',
  autonomicEndocrineImbalance: false,
  confidence: 'Low',
  longitudinalVariabilityIndex: 'Insufficient',
  scansInWindow: 5,
  windowDays: 12,
  contextMessage: 'Requires at least 30 days of longitudinal scanning for reserve depletion pattern awareness. Optimal assessment at 90+ days.',
  ebraContribution: 'Adds neuro-endocrine context to EBRA risk banding — declining reserves may amplify autonomic strain patterns.',
  volatilityEvent: null,
});

const TRAJECTORY_CONFIG: Record<TrajectoryType, { color: string; bgColor: string; borderColor: string; icon: React.ElementType }> = {
  'Stable': {
    color: 'text-teal-700 dark:text-teal-400',
    bgColor: 'bg-teal-50 dark:bg-teal-900/20',
    borderColor: 'border-teal-200 dark:border-teal-800',
    icon: Minus,
  },
  'Early decline': {
    color: 'text-blue-700 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
    icon: TrendingDown,
  },
  'Accelerated decline': {
    color: 'text-purple-700 dark:text-purple-400',
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    borderColor: 'border-purple-200 dark:border-purple-800',
    icon: TrendingDown,
  },
  'Awaiting Data': {
    color: 'text-gray-600 dark:text-gray-400',
    bgColor: 'bg-gray-50 dark:bg-gray-800/50',
    borderColor: 'border-gray-200 dark:border-gray-700',
    icon: Minus,
  },
};

const CONFIDENCE_CONFIG: Record<ConfidenceType, string> = {
  'Low': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  'Medium': 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
  'High': 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
};

const DETECTION_SIGNALS = [
  { icon: Scan, label: 'Jawline muscle tone trajectory', detail: 'Lower face structural changes observed over time' },
  { icon: Activity, label: 'Facial soft tissue laxity', detail: 'Connective tissue changes tracked longitudinally' },
  { icon: Droplets, label: 'Periorbital edema persistence', detail: 'Fluid retention patterns across sessions' },
  { icon: Scan, label: 'Facial adiposity redistribution', detail: 'Fat distribution shifts over weeks' },
  { icon: Eye, label: 'Facial affect flattening', detail: 'Emotional expression range changes over time' },
  { icon: MoonIcon, label: 'Sleep quality trajectory', detail: 'Restorative sleep consistency over rolling window' },
  { icon: Zap, label: 'Circadian alignment shifts', detail: 'Wake-sleep rhythm stability tracking' },
  { icon: Heart, label: 'Stress-load autonomic patterns', detail: 'HRV under load conditions across sessions' },
];

export function AndrogenReservePanel({ className }: AndrogenReservePanelProps) {
  const data = getAndrogenData();
  const trajConfig = TRAJECTORY_CONFIG[data.trajectory];
  const TrajIcon = trajConfig.icon;
  const [detectionOpen, setDetectionOpen] = useState(false);

  const scanProgress = Math.min(100, (data.scansInWindow / 12) * 100);
  const dayProgress = Math.min(100, (data.windowDays / 30) * 100);

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Androgen Reserve Depletion
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                Longitudinal reserve depletion awareness
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className={cn('text-[10px]', CONFIDENCE_CONFIG[data.confidence])}>
            {data.confidence} Confidence
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Trajectory Display */}
        <div className={cn(
          'flex flex-col items-center justify-center py-6 rounded-lg border-2',
          trajConfig.bgColor,
          trajConfig.borderColor
        )}>
          <span className="text-xs text-muted-foreground dark:text-gray-400 mb-1">
            Depletion Trajectory
          </span>
          <span className={cn('text-2xl font-bold', trajConfig.color)}>
            {data.trajectory}
          </span>

          {data.trajectory !== 'Awaiting Data' && (
            <div className="flex items-center gap-1.5 mt-2">
              <TrajIcon className={cn('h-4 w-4', trajConfig.color)} />
              <span className="text-xs text-muted-foreground dark:text-gray-400">
                Trajectory class
              </span>
            </div>
          )}

          {data.trajectory !== 'Awaiting Data' && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="text-[9px] bg-muted/50 dark:bg-gray-800">
                Variability: {data.longitudinalVariabilityIndex}
              </Badge>
              {data.autonomicEndocrineImbalance && (
                <Badge variant="outline" className="text-[9px] bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800">
                  Imbalance Pattern Noted
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Data Collection Progress */}
        <div className="space-y-3 p-3 bg-muted/20 dark:bg-united-navy/20 rounded-lg border border-muted/30 dark:border-gray-700">
          <div className="text-[10px] font-medium text-foreground dark:text-gray-200 mb-2">
            Data Collection Progress
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground dark:text-gray-400">
                <BarChart3 className="h-3 w-3" />
                <span>Scans: {data.scansInWindow}/12 recommended</span>
              </div>
              <span className="text-[10px] font-medium text-foreground dark:text-gray-200">{Math.round(scanProgress)}%</span>
            </div>
            <div className="h-1.5 bg-muted dark:bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-united-gold rounded-full transition-all" style={{ width: `${scanProgress}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground dark:text-gray-400">
                <Calendar className="h-3 w-3" />
                <span>Days: {data.windowDays}/30 minimum window</span>
              </div>
              <span className="text-[10px] font-medium text-foreground dark:text-gray-200">{Math.round(dayProgress)}%</span>
            </div>
            <div className="h-1.5 bg-muted dark:bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-united-gold rounded-full transition-all" style={{ width: `${dayProgress}%` }} />
            </div>
          </div>
        </div>

        {/* Volatility Badge */}
        <VolatilityBadge event={data.volatilityEvent} domain="androgen reserve patterns" />

        {/* How It's Detected - Collapsible */}
        <Collapsible open={detectionOpen} onOpenChange={setDetectionOpen}>
          <CollapsibleTrigger asChild>
            <button className={cn(
              'w-full flex items-center justify-between p-3 rounded-lg border transition-all text-left',
              'bg-united-navy/5 dark:bg-united-navy/30 border-united-gold/20 hover:border-united-gold/40',
            )}>
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-united-gold" />
                <span className="text-xs font-semibold text-united-navy dark:text-white">How It's Detected</span>
              </div>
              <ChevronDown className={cn(
                'h-4 w-4 text-muted-foreground transition-transform',
                detectionOpen && 'rotate-180'
              )} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-2 space-y-2 p-3 bg-muted/20 dark:bg-united-navy/20 rounded-lg border border-muted/30 dark:border-gray-700">
              {DETECTION_SIGNALS.map((signal, i) => {
                const SigIcon = signal.icon;
                return (
                  <div key={i} className="flex items-start gap-2">
                    <SigIcon className="h-3.5 w-3.5 mt-0.5 text-united-gold flex-shrink-0" />
                    <div>
                      <span className="text-[11px] font-medium text-foreground dark:text-gray-200">{signal.label}</span>
                      <p className="text-[9px] text-muted-foreground dark:text-gray-400">{signal.detail}</p>
                    </div>
                  </div>
                );
              })}
              <p className="text-[9px] text-muted-foreground dark:text-gray-500 italic mt-2">
                All signals are fused longitudinally — no single session produces an inference.
              </p>
            </div>
          </CollapsibleContent>
        </Collapsible>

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

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-muted/30 dark:border-gray-700">
          <span className="text-[10px] text-muted-foreground/80 dark:text-gray-500">
            Reserve awareness improves with 90+ days of data
          </span>
          <Badge variant="outline" className="text-[8px] bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800">
            Inferred
          </Badge>
        </div>

        {/* Disclaimer */}
        <p className="text-[9px] text-center text-muted-foreground/70 dark:text-gray-500 italic">
          This insight reflects functional reserve patterns over time. It does not diagnose testosterone deficiency or replace laboratory testing.
        </p>
      </CardContent>
    </Card>
  );
}

export default AndrogenReservePanel;
