/**
 * Reserve Depletion Trajectory (RDT) Panel - EBRA++
 * 
 * Displays physiological reserve status without numeric values.
 * Tracks whether the body's adaptive buffer is shrinking over time.
 */

import React from 'react';
import { TrendingDown, TrendingUp, Minus, Info, Calendar, BarChart3 } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { type VolatilityEvent } from '@/services/acuvital/ebra/volatilityDetection';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ReserveDepletionPanelProps {
  className?: string;
}

// Simulated data - in production would come from useAdvancedTechniques hook
const getRDTData = (): {
  status: StatusType;
  trajectory: TrajectoryType;
  confidence: number;
  scansInWindow: number;
  windowDays: number;
  contextMessage: string;
  ebraContribution: string;
  volatilityEvent: VolatilityEvent | null;
} => ({
  status: 'Awaiting Data',
  trajectory: 'Stable',
  confidence: 0.42,
  scansInWindow: 3,
  windowDays: 2,
  contextMessage: 'Requires at least 5 scans over 3+ days for longitudinal assessment',
  ebraContribution: 'Moves EBRA from moment awareness to longitudinal foresight - amplifies early risk detection',
  volatilityEvent: null,
});

type StatusType = 'Full' | 'Adequate' | 'Declining' | 'Depleted' | 'Awaiting Data';
type TrajectoryType = 'Building' | 'Stable' | 'Eroding';

const STATUS_CONFIG: Record<StatusType, { color: string; bgColor: string; borderColor: string }> = {
  'Full': { 
    color: 'text-green-700 dark:text-green-400', 
    bgColor: 'bg-green-50 dark:bg-green-900/20', 
    borderColor: 'border-green-200 dark:border-green-800' 
  },
  'Adequate': { 
    color: 'text-blue-700 dark:text-blue-400', 
    bgColor: 'bg-blue-50 dark:bg-blue-900/20', 
    borderColor: 'border-blue-200 dark:border-blue-800' 
  },
  'Declining': { 
    color: 'text-amber-700 dark:text-amber-400', 
    bgColor: 'bg-amber-50 dark:bg-amber-900/20', 
    borderColor: 'border-amber-200 dark:border-amber-800' 
  },
  'Depleted': { 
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

const TRAJECTORY_CONFIG: Record<TrajectoryType, { icon: React.ElementType; color: string }> = {
  'Building': { icon: TrendingUp, color: 'text-green-600 dark:text-green-400' },
  'Stable': { icon: Minus, color: 'text-gray-500 dark:text-gray-400' },
  'Eroding': { icon: TrendingDown, color: 'text-red-600 dark:text-red-400' },
};

export function ReserveDepletionPanel({ className }: ReserveDepletionPanelProps) {
  const data = getRDTData();
  const statusConfig = STATUS_CONFIG[data.status];
  const trajectoryConfig = TRAJECTORY_CONFIG[data.trajectory];
  const TrajectoryIcon = trajectoryConfig.icon;

  // Progress bar for scan requirement
  const scanProgress = Math.min(100, (data.scansInWindow / 5) * 100);
  const dayProgress = Math.min(100, (data.windowDays / 3) * 100);

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Reserve Depletion Trajectory
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                EBRA++ • Longitudinal adaptive buffer tracking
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
          statusConfig.bgColor,
          statusConfig.borderColor
        )}>
          <span className="text-xs text-muted-foreground dark:text-gray-400 mb-1">
            Physiological Reserve
          </span>
          <span className={cn('text-2xl font-bold', statusConfig.color)}>
            {data.status}
          </span>
          
          {/* Trajectory Indicator */}
          {data.status !== 'Awaiting Data' && (
            <div className="flex items-center gap-1.5 mt-2">
              <TrajectoryIcon className={cn('h-4 w-4', trajectoryConfig.color)} />
              <span className="text-xs text-muted-foreground dark:text-gray-400">
                Trajectory: {data.trajectory}
              </span>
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
                <span>Scans: {data.scansInWindow}/5 required</span>
              </div>
              <span className="text-[10px] font-medium text-foreground dark:text-gray-200">{Math.round(scanProgress)}%</span>
            </div>
            <div className="h-1.5 bg-muted dark:bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-united-gold rounded-full transition-all"
                style={{ width: `${scanProgress}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground dark:text-gray-400">
                <Calendar className="h-3 w-3" />
                <span>Days: {data.windowDays}/3 required</span>
              </div>
              <span className="text-[10px] font-medium text-foreground dark:text-gray-200">{Math.round(dayProgress)}%</span>
            </div>
            <div className="h-1.5 bg-muted dark:bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-united-gold rounded-full transition-all"
                style={{ width: `${dayProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Volatility Badge */}
        <VolatilityBadge event={data.volatilityEvent} domain="physiological reserve" />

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
            Declining reserve may exist even with normal averages
          </span>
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

export default ReserveDepletionPanel;
