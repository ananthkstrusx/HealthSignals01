/**
 * Calibration Mode Badge
 * 
 * Displays the current calibration mode for AcuVital One metrics
 * Shows Population Baseline, Early Calibration, or Calibrated status
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, AlertCircle, Target, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CalibrationMode,
  CalibrationState,
  getCalibrationModeLabel,
  getCalibrationModeBadgeClass,
} from '@/services/acuvital/populationBaselineFallback';

interface CalibrationModeBadgeProps {
  mode: CalibrationMode;
  state?: CalibrationState;
  showProgress?: boolean;
  className?: string;
}

export function CalibrationModeBadge({ 
  mode, 
  state,
  showProgress = true,
  className 
}: CalibrationModeBadgeProps) {
  const label = getCalibrationModeLabel(mode);
  const badgeClass = getCalibrationModeBadgeClass(mode);
  
  const Icon = mode === 'calibrated' 
    ? CheckCircle2 
    : mode === 'early_calibration' 
      ? Target 
      : AlertCircle;
  
  const scansRemaining = state 
    ? Math.max(0, 10 - state.stableScanCount) 
    : null;
  
  const tooltipContent = mode === 'population_baseline'
    ? 'Using population-based estimates. Personal calibration data not yet available.'
    : mode === 'early_calibration'
      ? `Building your personal baseline. ${scansRemaining} more stable scans needed.`
      : 'Fully calibrated with your personal baseline data.';
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline" 
            className={cn(
              "gap-1 text-xs font-medium cursor-help",
              badgeClass,
              className
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
            {showProgress && mode !== 'calibrated' && state && (
              <span className="text-[10px] opacity-70">
                ({state.stableScanCount}/10)
              </span>
            )}
          </Badge>
        </TooltipTrigger>
        <TooltipContent 
          side="bottom" 
          className="max-w-xs bg-[hsl(var(--united-navy))] text-white border-[hsl(var(--united-gold))]"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium">{label}</p>
            <p className="text-xs text-white/80">{tooltipContent}</p>
            {mode !== 'calibrated' && (
              <p className="text-xs text-[hsl(var(--united-gold))]">
                Ranges are approximate and widened for safety.
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Compact inline indicator for calibration mode
 */
interface CalibrationModeIndicatorProps {
  mode: CalibrationMode;
  className?: string;
}

export function CalibrationModeIndicator({ mode, className }: CalibrationModeIndicatorProps) {
  const isCalibrated = mode === 'calibrated';
  const isEarly = mode === 'early_calibration';
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span 
            className={cn(
              "inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded",
              isCalibrated 
                ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400"
                : isEarly
                  ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30 dark:text-yellow-400"
                  : "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
              className
            )}
          >
            {isCalibrated ? (
              <>
                <CheckCircle2 className="h-2.5 w-2.5" />
                <span>Calibrated</span>
              </>
            ) : isEarly ? (
              <>
                <Target className="h-2.5 w-2.5" />
                <span>Calibrating</span>
              </>
            ) : (
              <>
                <Info className="h-2.5 w-2.5" />
                <span>Est.</span>
              </>
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent 
          side="top"
          className="bg-[hsl(var(--united-navy))] text-white text-xs"
        >
          {mode === 'population_baseline' && 'Population baseline estimate'}
          {mode === 'early_calibration' && 'Building your personal baseline'}
          {mode === 'calibrated' && 'Calibrated with your data'}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default CalibrationModeBadge;
