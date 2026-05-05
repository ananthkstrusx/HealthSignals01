/**
 * Population Baseline Indicator
 * 
 * Visual indicator for metrics using population-baseline or early-calibration fallback
 * Shows inflated range with clear "approximate" messaging
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, Target, TrendingUp, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  CalibrationMode, 
  CalibrationState,
  PopulationBaselineOutput 
} from '@/services/acuvital/populationBaselineFallback';
import { RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';

// ============================================================================
// FALLBACK VALUE DISPLAY
// ============================================================================

interface FallbackValueDisplayProps {
  output: PopulationBaselineOutput;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

export function FallbackValueDisplay({ 
  output, 
  label, 
  icon,
  className 
}: FallbackValueDisplayProps) {
  const riskColors = RISK_BAND_COLORS[output.riskBand];
  
  return (
    <div className={cn("space-y-2", className)}>
      {/* Header with label and mode badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-medium">{label}</span>
        </div>
        <Badge 
          variant="outline" 
          className={cn(
            "text-[10px]",
            output.isPopulationBaseline 
              ? "bg-[hsl(199,89%,48%)]/20 text-[hsl(210,100%,13%)] border-[hsl(199,89%,48%)] dark:bg-[hsl(199,89%,48%)]/10 dark:text-[hsl(199,89%,70%)]"
              : "bg-[hsl(45,50%,52%)]/20 text-[hsl(210,100%,13%)] border-[hsl(45,50%,52%)] dark:bg-[hsl(45,50%,52%)]/10 dark:text-[hsl(45,50%,52%)]"
          )}
        >
          {output.isPopulationBaseline ? 'Pop. Baseline' : 'Calibrating'}
        </Badge>
      </div>
      
      {/* Risk band and value range */}
      <div className={cn(
        "p-3 rounded-lg border",
        riskColors.bg,
        riskColors.border
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge className={cn("text-xs", riskColors.bg, riskColors.text, riskColors.border)}>
              {output.riskBand}
            </Badge>
            <span className={cn("text-sm font-medium", riskColors.text)}>
              {output.valueRange}
            </span>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className={cn("h-4 w-4", riskColors.text)} />
              </TooltipTrigger>
              <TooltipContent 
                className="max-w-xs bg-[hsl(var(--united-navy))] text-white border-[hsl(var(--united-gold))]"
              >
                <p className="text-xs">{output.fallbackTooltip}</p>
                {output.scansUntilCalibrated > 0 && (
                  <p className="text-xs text-[hsl(var(--united-gold))] mt-1">
                    {output.scansUntilCalibrated} more scans until calibrated
                  </p>
                )}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        
        {/* Range inflation indicator */}
        {output.rangeInflationFactor > 1.1 && (
          <div className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
            <AlertCircle className="h-3 w-3" />
            <span>
              Range widened by {Math.round((output.rangeInflationFactor - 1) * 100)}% for safety
            </span>
          </div>
        )}
      </div>
      
      {/* Confidence cap notice */}
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Info className="h-3 w-3" />
        <span>Confidence capped at Medium until calibrated</span>
      </div>
    </div>
  );
}

// ============================================================================
// CALIBRATION PROGRESS CARD
// ============================================================================

interface CalibrationProgressCardProps {
  state: CalibrationState;
  metricLabel?: string;
  className?: string;
}

export function CalibrationProgressCard({ 
  state, 
  metricLabel = 'Parameter',
  className 
}: CalibrationProgressCardProps) {
  const progress = (state.stableScanCount / 10) * 100;
  const isCalibrated = state.mode === 'calibrated';
  
  return (
    <Card className={cn("border-[hsl(var(--united-gold))]/20", className)}>
      <CardContent className="py-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className={cn(
                "h-4 w-4",
                isCalibrated ? "text-green-600" : "text-[hsl(var(--united-gold))]"
              )} />
              <span className="text-sm font-medium">{metricLabel} Calibration</span>
            </div>
            <Badge variant={isCalibrated ? "default" : "secondary"} className="text-xs">
              {isCalibrated ? 'Complete' : `${state.stableScanCount}/10`}
            </Badge>
          </div>
          
          <Progress 
            value={Math.min(100, progress)} 
            className={cn(
              "h-2",
              isCalibrated 
                ? "[&>div]:bg-green-600" 
                : "[&>div]:bg-[hsl(var(--united-gold))]"
            )}
          />
          
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>
              {state.mode === 'population_baseline' && 'Population baseline'}
              {state.mode === 'early_calibration' && 'Building personal baseline'}
              {state.mode === 'calibrated' && 'Fully calibrated'}
            </span>
            <span>
              Convergence: {Math.round(state.convergenceScore * 100)}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// OVERALL CALIBRATION SUMMARY
// ============================================================================

interface OverallCalibrationSummaryProps {
  calibratedCount: number;
  totalMetrics: number;
  overallProgress: number;
  className?: string;
}

export function OverallCalibrationSummary({
  calibratedCount,
  totalMetrics,
  overallProgress,
  className
}: OverallCalibrationSummaryProps) {
  const isFullyCalibrated = calibratedCount === totalMetrics && totalMetrics > 0;
  
  return (
    <Card className={cn(
      "border-2",
      isFullyCalibrated 
        ? "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20"
        : "border-[hsl(var(--united-gold))]/30 bg-[hsl(var(--united-gold))]/5",
      className
    )}>
      <CardContent className="py-4">
        <div className="flex items-center gap-4">
          <div className={cn(
            "p-2 rounded-full",
            isFullyCalibrated 
              ? "bg-green-100 dark:bg-green-900/50" 
              : "bg-[hsl(var(--united-gold))]/20"
          )}>
            {isFullyCalibrated ? (
              <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
            ) : (
              <Target className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            )}
          </div>
          
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">
                {isFullyCalibrated ? 'Fully Calibrated' : 'Calibration Progress'}
              </span>
              <span className="text-sm text-muted-foreground">
                {calibratedCount}/{totalMetrics} metrics
              </span>
            </div>
            <Progress 
              value={overallProgress} 
              className={cn(
                "h-2",
                isFullyCalibrated 
                  ? "[&>div]:bg-green-600" 
                  : "[&>div]:bg-[hsl(var(--united-gold))]"
              )}
            />
            {!isFullyCalibrated && (
              <p className="text-[10px] text-muted-foreground mt-1">
                Some parameters using population baseline estimates with widened ranges
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default FallbackValueDisplay;
