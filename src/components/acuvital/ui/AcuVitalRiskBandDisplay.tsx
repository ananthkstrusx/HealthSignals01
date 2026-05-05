/**
 * AcuVital Risk Band Display Component
 * 
 * CRITICAL HOTFIX COMPONENT - Enhanced with Anchor Support
 * 
 * This component displays ONLY:
 * - Risk Band (Low / Moderate / Elevated / High / Indeterminate)
 * - Value Range (bounded interval, not a point)
 * - Confidence State (High / Medium / Low)
 * - Anchor Value + Source (when available)
 * 
 * NEVER displays single-point numbers or "exact" vitals
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, CheckCircle, AlertCircle, HelpCircle, Shield, Target, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  RiskBandLevel, 
  ConfidenceState, 
  RiskBandOutput,
  RISK_BAND_COLORS,
  CONFIDENCE_STATE_COLORS,
} from '@/config/acuvitalRiskBands.config';
import type { UnifiedAnchor } from '@/services/acuvital/unifiedAnchorReconciler';
import { formatSourceType, formatSourceDate } from '@/services/acuvital/unifiedAnchorReconciler';

interface AcuVitalRiskBandDisplayProps {
  /** The risk band output from the service */
  riskBandOutput: RiskBandOutput;
  /** Label for the metric (e.g., "Heart Rate", "Blood Pressure") */
  label: string;
  /** Optional icon to display */
  icon?: React.ReactNode;
  /** Whether to show the value range */
  showValueRange?: boolean;
  /** Whether to show confidence indicator */
  showConfidence?: boolean;
  /** Whether to show temporal stability indicator */
  showStabilityIndicator?: boolean;
  /** Whether to show clinical anchor indicator */
  showAnchorIndicator?: boolean;
  /** Unified anchor data (if available) */
  anchor?: UnifiedAnchor | null;
  /** Whether scan data is available */
  hasScanData?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Compact display mode */
  compact?: boolean;
}

/**
 * Get icon for risk band level
 */
function getRiskBandIcon(level: RiskBandLevel) {
  switch (level) {
    case 'Low':
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case 'Moderate':
      return <AlertCircle className="h-4 w-4 text-yellow-600" />;
    case 'Elevated':
      return <AlertTriangle className="h-4 w-4 text-orange-600" />;
    case 'High':
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    case 'Indeterminate':
      return <HelpCircle className="h-4 w-4 text-gray-500" />;
  }
}

/**
 * Main Risk Band Display Component with Anchor Support
 */
export function AcuVitalRiskBandDisplay({
  riskBandOutput,
  label,
  icon,
  showValueRange = true,
  showConfidence = true,
  showStabilityIndicator = false,
  showAnchorIndicator = false,
  anchor,
  hasScanData = false,
  className,
  compact = false,
}: AcuVitalRiskBandDisplayProps) {
  const colors = RISK_BAND_COLORS[riskBandOutput.riskBand];
  const confidenceColors = CONFIDENCE_STATE_COLORS[riskBandOutput.confidence];

  // Determine if we're showing anchor-based or scan-based data
  const isAnchorBased = anchor && !hasScanData;
  const displayRiskBand = isAnchorBased ? anchor.riskBand : riskBandOutput.riskBand;
  const displayValueRange = isAnchorBased ? anchor.valueRange : riskBandOutput.valueRange;
  const displayColors = isAnchorBased ? RISK_BAND_COLORS[anchor.riskBand] : colors;

  return (
    <TooltipProvider delayDuration={200}>
      <div 
        className={cn(
          "rounded-lg border p-3",
          displayColors.border,
          displayColors.bg,
          className
        )}
      >
        {/* Header with label and icon */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {icon}
            <span className={cn(
              "font-medium",
              compact ? "text-xs" : "text-sm",
              "text-muted-foreground"
            )}>
              {label}
            </span>
          </div>
          
          {/* Stability & Anchor Indicators */}
          <div className="flex items-center gap-1">
            {showStabilityIndicator && !riskBandOutput.temporalStabilityPassed && !isAnchorBased && (
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className="text-[10px] px-1 py-0 bg-yellow-100 border-yellow-300">
                    ⏳
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Temporal stability not yet achieved</p>
                </TooltipContent>
              </Tooltip>
            )}
            
            {isAnchorBased && (
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className="text-[10px] px-1 py-0 bg-blue-100 border-blue-300">
                    <Target className="h-2.5 w-2.5" />
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Based on calibration anchor</p>
                </TooltipContent>
              </Tooltip>
            )}
            
            {showAnchorIndicator && riskBandOutput.clinicalAnchorApplied && (
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className="text-[10px] px-1 py-0 bg-blue-100 border-blue-300">
                    <Shield className="h-2.5 w-2.5" />
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Clinical anchor applied</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Risk Band Badge */}
        <div className="flex items-center gap-2 mb-2">
          {getRiskBandIcon(displayRiskBand)}
          <Badge 
            variant="outline"
            className={cn(
              "font-semibold",
              compact ? "text-sm" : "text-base",
              displayColors.text,
              displayColors.border
            )}
          >
            {displayRiskBand}
          </Badge>
        </div>

        {/* Value Range (bounded interval, NEVER a point) */}
        {showValueRange && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={cn(
                "font-bold cursor-help border-b border-dotted border-united-gold/50",
                compact ? "text-lg" : "text-xl",
                "text-united-navy dark:text-united-gold"
              )}>
                {displayValueRange}
              </div>
            </TooltipTrigger>
            <TooltipContent 
              side="bottom" 
              className="max-w-xs bg-united-navy text-white border-united-gold"
            >
              <div className="text-xs space-y-1">
                <p className="font-medium">
                  {isAnchorBased ? 'Calibration-Based Range' : 'AI Estimate Range'}
                </p>
                <p className="text-gray-300">
                  This is a bounded range, not an exact value. 
                  For screening purposes only.
                </p>
                {riskBandOutput.tooltip && (
                  <p className="text-united-gold">{riskBandOutput.tooltip}</p>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        )}


        {/* Scan Status (when anchor exists but scan isn't ready) */}
        {anchor && !hasScanData && (
          <div className="mt-2 text-[10px] text-muted-foreground flex items-center gap-1">
            <span>📊</span>
            <span>Scan: Awaiting stable signal</span>
          </div>
        )}

        {/* Confidence State */}
        {showConfidence && (
          <div className="mt-2 flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={cn(
                "text-[10px]",
                isAnchorBased ? 'bg-blue-100 text-blue-800' : confidenceColors.bg,
                isAnchorBased ? '' : confidenceColors.text
              )}
            >
              {isAnchorBased ? 'Anchor-Based' : `Confidence: ${riskBandOutput.confidence}`}
            </Badge>
          </div>
        )}

        {/* Calibration Warning */}
        {riskBandOutput.calibrationWarning && (
          <div className="mt-2 flex items-center gap-1 text-[10px] text-orange-600">
            <AlertTriangle className="h-3 w-3" />
            <span>{riskBandOutput.calibrationWarning}</span>
          </div>
        )}

        {/* AI Estimate Disclaimer */}
        <p className="text-[9px] text-muted-foreground mt-2 opacity-70">
          {isAnchorBased 
            ? 'Based on calibration data. For screening only.' 
            : 'AI estimate for screening only. Not for diagnosis.'}
        </p>
      </div>
    </TooltipProvider>
  );
}

/**
 * Compact Risk Band Badge (for grids and summaries)
 */
export function AcuVitalRiskBandBadge({
  riskBand,
  confidence,
  showConfidence = false,
  isAnchorBased = false,
}: {
  riskBand: RiskBandLevel;
  confidence: ConfidenceState;
  showConfidence?: boolean;
  isAnchorBased?: boolean;
}) {
  const colors = RISK_BAND_COLORS[riskBand];

  return (
    <div className="flex items-center gap-1">
      {getRiskBandIcon(riskBand)}
      <Badge 
        variant="outline"
        className={cn(
          "text-xs font-medium",
          colors.text,
          colors.border,
          colors.bg
        )}
      >
        {riskBand}
      </Badge>
      {showConfidence && !isAnchorBased && (
        <Badge variant="outline" className="text-[10px] ml-1">
          {confidence}
        </Badge>
      )}
    </div>
  );
}

/**
 * Risk Band Legend Component
 */
export function AcuVitalRiskBandLegend() {
  const levels: RiskBandLevel[] = ['Low', 'Moderate', 'Elevated', 'High', 'Indeterminate'];

  return (
    <div className="flex flex-wrap gap-2 p-2 bg-muted/30 rounded-lg">
      <span className="text-xs text-muted-foreground mr-2">Risk Bands:</span>
      {levels.map((level) => (
        <AcuVitalRiskBandBadge key={level} riskBand={level} confidence="High" />
      ))}
    </div>
  );
}

/**
 * Awaiting Calibration Placeholder
 */
export function AcuVitalAwaitingCalibration({
  label,
  icon,
  className,
}: {
  label: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(
      "rounded-lg border p-3 border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800",
      className
    )}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </div>
      
      <div className="flex items-center gap-2 mb-2">
        <HelpCircle className="h-4 w-4 text-amber-600" />
        <Badge variant="outline" className="text-amber-800 border-amber-300 bg-amber-100">
          Awaiting Calibration
        </Badge>
      </div>
      
      <p className="text-sm text-amber-700 dark:text-amber-300">
        Complete health prescreening or enter calibration data to enable risk assessment.
      </p>
      
    </div>
  );
}

export default AcuVitalRiskBandDisplay;
