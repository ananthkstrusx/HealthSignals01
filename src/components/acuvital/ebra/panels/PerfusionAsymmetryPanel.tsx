/**
 * Perfusion Asymmetry Index (PAI) Panel - Asymmetry Watch
 * 
 * Displays physiological balance status without numeric values.
 * Detects persistent imbalance in facial blood perfusion.
 */

import React from 'react';
import { GitBranch, TrendingUp, TrendingDown, Minus, Info, AlertCircle } from 'lucide-react';
import { VolatilityBadge } from '@/components/acuvital/ebra/VolatilityBadge';
import { type VolatilityEvent } from '@/services/acuvital/ebra/volatilityDetection';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface PerfusionAsymmetryPanelProps {
  className?: string;
}

// Simulated data - in production would come from useAdvancedTechniques hook
const getPAIData = (): {
  status: StatusType;
  trend: 'improving' | 'stable' | 'declining';
  confidence: number;
  persistenceCount: number;
  persistenceWindow: number;
  leftDominant: boolean;
  contextMessage: string;
  ebraContribution: string;
  volatilityEvent: VolatilityEvent | null;
} => ({
  status: 'Symmetric',
  trend: 'stable',
  confidence: 0.78,
  persistenceCount: 0,
  persistenceWindow: 6,
  leftDominant: false,
  contextMessage: 'Balanced perfusion detected across facial regions • Normal physiological coordination',
  ebraContribution: 'Asymmetry combined with instability increases EBRA confidence in early risk detection',
  volatilityEvent: null,
});

type StatusType = 'Symmetric' | 'Minor Variation' | 'Shifting' | 'Persistent Imbalance' | 'Awaiting Data';

const STATUS_CONFIG: Record<StatusType, { color: string; bgColor: string; borderColor: string; icon?: React.ElementType }> = {
  'Symmetric': { 
    color: 'text-green-700 dark:text-green-400', 
    bgColor: 'bg-green-50 dark:bg-green-900/20', 
    borderColor: 'border-green-200 dark:border-green-800' 
  },
  'Minor Variation': { 
    color: 'text-blue-700 dark:text-blue-400', 
    bgColor: 'bg-blue-50 dark:bg-blue-900/20', 
    borderColor: 'border-blue-200 dark:border-blue-800' 
  },
  'Shifting': { 
    color: 'text-amber-700 dark:text-amber-400', 
    bgColor: 'bg-amber-50 dark:bg-amber-900/20', 
    borderColor: 'border-amber-200 dark:border-amber-800' 
  },
  'Persistent Imbalance': { 
    color: 'text-red-700 dark:text-red-400', 
    bgColor: 'bg-red-50 dark:bg-red-900/20', 
    borderColor: 'border-red-200 dark:border-red-800',
    icon: AlertCircle
  },
  'Awaiting Data': { 
    color: 'text-gray-600 dark:text-gray-400', 
    bgColor: 'bg-gray-50 dark:bg-gray-800/50', 
    borderColor: 'border-gray-200 dark:border-gray-700' 
  },
};

export function PerfusionAsymmetryPanel({ className }: PerfusionAsymmetryPanelProps) {
  const data = getPAIData();
  const config = STATUS_CONFIG[data.status];

  const TrendIcon = data.trend === 'improving' 
    ? TrendingUp 
    : data.trend === 'declining' 
      ? TrendingDown 
      : Minus;

  const trendLabel = data.trend === 'improving' 
    ? 'Improving' 
    : data.trend === 'declining' 
      ? 'Worsening' 
      : 'Stable';

  // Visual representation of left/right balance
  const balanceVisualization = () => {
    const isPersistent = data.status === 'Persistent Imbalance' || data.status === 'Shifting';
    
    return (
      <div className="flex items-center justify-center gap-4 py-2">
        <div className={cn(
          'flex flex-col items-center px-3 py-2 rounded-lg transition-all',
          isPersistent && data.leftDominant 
            ? 'bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700' 
            : 'bg-muted/30 dark:bg-gray-800/50'
        )}>
          <span className="text-[10px] text-muted-foreground dark:text-gray-400">Left</span>
          <div className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center',
            isPersistent && data.leftDominant 
              ? 'bg-amber-500/20 border-2 border-amber-500' 
              : 'bg-green-500/10 border border-green-500/30'
          )}>
            <span className="text-xs font-medium text-foreground dark:text-gray-200">L</span>
          </div>
        </div>
        
        <div className="flex flex-col items-center">
          <GitBranch className="h-6 w-6 text-muted-foreground dark:text-gray-500 rotate-90" />
        </div>
        
        <div className={cn(
          'flex flex-col items-center px-3 py-2 rounded-lg transition-all',
          isPersistent && !data.leftDominant 
            ? 'bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700' 
            : 'bg-muted/30 dark:bg-gray-800/50'
        )}>
          <span className="text-[10px] text-muted-foreground dark:text-gray-400">Right</span>
          <div className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center',
            isPersistent && !data.leftDominant 
              ? 'bg-amber-500/20 border-2 border-amber-500' 
              : 'bg-green-500/10 border border-green-500/30'
          )}>
            <span className="text-xs font-medium text-foreground dark:text-gray-200">R</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-base text-united-navy dark:text-white">
                Perfusion Asymmetry Index
              </CardTitle>
              <CardDescription className="text-[10px] text-muted-foreground dark:text-gray-400">
                Left-right facial perfusion balance monitoring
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
          'flex flex-col items-center justify-center py-4 rounded-lg border-2',
          config.bgColor,
          config.borderColor
        )}>
          <span className="text-xs text-muted-foreground dark:text-gray-400 mb-1">
            Physiological Balance
          </span>
          <span className={cn('text-2xl font-bold', config.color)}>
            {data.status}
          </span>
          
          {/* Trend Indicator */}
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

        {/* Volatility Badge */}
        <VolatilityBadge event={data.volatilityEvent} domain="perfusion asymmetry" />

        {/* Balance Visualization */}
        {balanceVisualization()}

        {/* Persistence Tracker */}
        <div className="flex items-center justify-between p-2 bg-muted/20 dark:bg-united-navy/20 rounded-lg border border-muted/30 dark:border-gray-700">
          <span className="text-[10px] text-muted-foreground dark:text-gray-400">
            Persistence Tracking
          </span>
          <span className="text-xs font-medium text-foreground dark:text-gray-200">
            {data.persistenceCount} of last {data.persistenceWindow} scans
          </span>
        </div>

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

        {/* Safety Note */}
        <div className="text-[10px] text-muted-foreground/80 dark:text-gray-500 pt-2 border-t border-muted/30 dark:border-gray-700">
          <span className="font-medium text-foreground dark:text-gray-300">Note:</span>{' '}
          Single-scan asymmetry is ignored. Only persistent patterns (≥4 of 6 scans) are flagged.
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

export default PerfusionAsymmetryPanel;
