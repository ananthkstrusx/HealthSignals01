/**
 * AcuVital Scan Mode Toggle
 * 
 * Allows users to select between:
 * - Calibrated Mode: Uses personal clinical anchors + ML personalization
 * - Uncalibrated Mode: Uses population/demographic baselines, learns over 7-10 scans
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Target, Globe, HelpCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CalibrationState } from '@/services/acuvital/populationBaselineFallback';

export type ScanMode = 'calibrated' | 'uncalibrated';

interface ScanModeToggleProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
  calibrationState?: CalibrationState;
  hasCalibrationData?: boolean;
  className?: string;
}

export function ScanModeToggle({
  mode,
  onModeChange,
  calibrationState,
  hasCalibrationData = false,
  className,
}: ScanModeToggleProps) {
  const isCalibrated = mode === 'calibrated';
  
  // Calculate progress for uncalibrated mode
  const stableScanCount = calibrationState?.stableScanCount ?? 0;
  const scansUntilCalibrated = Math.max(0, 10 - stableScanCount);
  const progressPercentage = Math.min(100, (stableScanCount / 10) * 100);

  const handleToggle = (checked: boolean) => {
    onModeChange(checked ? 'calibrated' : 'uncalibrated');
  };

  return (
    <TooltipProvider>
      <div className={cn("flex flex-col gap-3 p-4 rounded-xl border", className)}>
        {/* Header Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isCalibrated ? (
              <Target className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            ) : (
              <Globe className="h-5 w-5 text-[hsl(var(--united-blue))]" />
            )}
            <Label 
              htmlFor="scan-mode-toggle" 
              className="text-sm font-semibold text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))]"
            >
              Scan Mode
            </Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p className="text-xs">
                  <strong>Calibrated:</strong> Uses your clinical lab values for personalized AI/ML guidance.
                  <br />
                  <strong>Uncalibrated:</strong> Uses population baselines; builds your profile over 7-10 scans.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          
          <div className="flex items-center gap-2">
            <Switch
              id="scan-mode-toggle"
              checked={isCalibrated}
              onCheckedChange={handleToggle}
              disabled={!hasCalibrationData && mode === 'uncalibrated'}
              className="data-[state=checked]:bg-[hsl(var(--united-gold))]"
            />
          </div>
        </div>

        {/* Mode Indicator */}
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "text-xs px-2 py-1",
              isCalibrated
                ? "bg-[hsl(var(--united-gold))]/20 text-[hsl(var(--united-navy))] border-[hsl(var(--united-gold))]"
                : "bg-[hsl(199,89%,48%)]/20 text-[hsl(var(--united-navy))] border-[hsl(199,89%,48%)]"
            )}
          >
            {isCalibrated ? (
              <>
                <Target className="h-3 w-3 mr-1" />
                Calibrated Mode
              </>
            ) : (
              <>
                <Globe className="h-3 w-3 mr-1" />
                Uncalibrated Mode
              </>
            )}
          </Badge>

          {/* Status Indicator */}
          {isCalibrated && hasCalibrationData && (
            <Badge variant="outline" className="text-[10px] bg-green-100 text-green-800 border-green-300">
              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
              Personal Anchors Active
            </Badge>
          )}
          {isCalibrated && !hasCalibrationData && (
            <Badge variant="outline" className="text-[10px] bg-yellow-100 text-yellow-800 border-yellow-300">
              No Calibration Data
            </Badge>
          )}
        </div>

        {/* Description */}
        <p className="text-[11px] text-muted-foreground">
          {isCalibrated ? (
            <>
              Using your <strong>clinical lab values</strong> for personalized risk bands and AI/ML guidance.
              Results are calibrated to your unique physiology.
            </>
          ) : (
            <>
              Using <strong>population/demographic baselines</strong>. 
              The system will learn your profile over about 10 scans.
            </>
          )}
        </p>

        {/* Progress Indicator for Uncalibrated Mode */}
        {!isCalibrated && stableScanCount > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Building baseline:</span>
              <span className="font-medium text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))]">
                {stableScanCount}/10 scans
              </span>
            </div>
            <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(var(--united-gold))] rounded-full transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            {scansUntilCalibrated > 0 && (
              <p className="text-[10px] text-muted-foreground italic">
                {scansUntilCalibrated} more stable scans until personalized mode is available
              </p>
            )}
          </div>
        )}

        {/* AI Estimate Disclaimer */}
        <span className="text-[10px] text-muted-foreground italic">
          AI Estimate – Not for Diagnostics
        </span>
      </div>
    </TooltipProvider>
  );
}

export default ScanModeToggle;
