/**
 * AcuVital Renal Panel
 * 
 * Standardized tile format:
 * - Parameter Name
 * - Risk Band
 * - Value Range with Unit (AI Estimate tooltip)
 * - Calibration Status
 * - "AI Estimate" label
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplet } from 'lucide-react';
import { AcuVitalRiskBandBadge } from '../ui/AcuVitalRiskBandDisplay';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { RiskBandLevel, RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ============================================================================
// RENAL METRICS CONFIG
// ============================================================================

interface RenalMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  /** If true, higher is better (like eGFR) */
  higherIsBetter?: boolean;
}

const RENAL_METRICS: RenalMetric[] = [
  { id: 'creatinine', label: 'Creatinine', unit: 'mg/dL', normalRange: { min: 0.6, max: 1.2 } },
  { id: 'bun', label: 'BUN', unit: 'mg/dL', normalRange: { min: 7, max: 20 } },
  { id: 'egfr', label: 'eGFR', unit: 'mL/min', normalRange: { min: 60, max: 120 }, higherIsBetter: true },
];

// ============================================================================
// RISK BAND CALCULATION
// ============================================================================

function calculateRenalRiskBand(
  value: number | undefined,
  normalRange: { min: number; max: number },
  higherIsBetter?: boolean
): { riskBand: RiskBandLevel; valueRange: string } {
  if (value === undefined || value === null) {
    return { riskBand: 'Indeterminate', valueRange: 'Awaiting data' };
  }

  const { min, max } = normalRange;

  // For eGFR, format as >60
  if (higherIsBetter) {
    if (value >= min) {
      return { riskBand: 'Low', valueRange: `>${min}` };
    } else if (value >= min * 0.75) {
      return { riskBand: 'Moderate', valueRange: `${Math.round(min * 0.75)}-${min}` };
    } else if (value >= min * 0.5) {
      return { riskBand: 'Elevated', valueRange: `${Math.round(min * 0.5)}-${Math.round(min * 0.75)}` };
    } else {
      return { riskBand: 'High', valueRange: `<${Math.round(min * 0.5)}` };
    }
  }

  // Standard range logic
  if (value >= min && value <= max) {
    return { riskBand: 'Low', valueRange: `${min}-${max}` };
  }

  const rangeWidth = max - min;
  const deviation = value < min ? min - value : value - max;
  const deviationPercent = (deviation / rangeWidth) * 100;

  if (deviationPercent <= 15) {
    return { riskBand: 'Moderate', valueRange: `${min}-${max}` };
  } else if (deviationPercent <= 30) {
    return { riskBand: 'Elevated', valueRange: `${min}-${max}` };
  } else {
    return { riskBand: 'High', valueRange: `${min}-${max}` };
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuRenalPanel() {
  const { getAnchor } = useUnifiedAnchors();
  const { lastScanTimestamp, isSuppressed, hasValidResults } = useAcuVitalScanResults();

  const renalData = useMemo(() => {
    return RENAL_METRICS.map(metric => {
      const anchor = getAnchor(metric.id);
      const isCalibrated = !!anchor;
      
      // Use anchor value (renal metrics come from calibration anchors)
      const value = anchor?.anchorValue;
      const { riskBand, valueRange } = calculateRenalRiskBand(value, metric.normalRange, metric.higherIsBetter);

      return {
        ...metric,
        isCalibrated,
        riskBand,
        displayValueRange: `${valueRange} ${metric.unit}`,
        approxValue: value,
      };
    });
  }, [getAnchor, hasValidResults, isSuppressed]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Droplet className="h-5 w-5 text-united-gold" />
            Renal (Research)
          </CardTitle>
          {lastScanTimestamp && (
            <span className="text-xs text-muted-foreground">
              Updated: {format(lastScanTimestamp, 'MMM d, h:mm a')}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {renalData.map((metric) => {
            const colors = RISK_BAND_COLORS[metric.riskBand];
            
            return (
              <div
                key={metric.id}
                className={cn(
                  "rounded-lg border p-3 flex flex-col gap-2",
                  colors.border,
                  colors.bg,
                )}
              >
                {/* Parameter Name */}
                <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                  {metric.label}
                </span>

                {/* Risk Band Badge */}
                <AcuVitalRiskBandBadge
                  riskBand={metric.riskBand}
                  confidence="Medium"
                  showConfidence={false}
                />

                {/* Value Range with AI Estimate Tooltip */}
                <AcuVitalAIEstimateTooltip category="renal" showIndicator>
                  <span className="text-sm font-semibold text-united-navy dark:text-foreground">
                    {metric.displayValueRange}
                  </span>
                </AcuVitalAIEstimateTooltip>

                {/* Calibration Status with ML Active indicator */}
                <div className="flex flex-wrap items-center gap-1">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] w-fit",
                      metric.isCalibrated
                        ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {metric.isCalibrated ? 'Calibrated' : 'Not Calibrated'}
                  </Badge>
                  {metric.isCalibrated && (
                    <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-800 border-blue-300">
                      ML Active
                    </Badge>
                  )}
                </div>

                {/* AI Estimate Label */}
                <span className="text-[10px] text-muted-foreground italic">AI Estimate – Not for Diagnostics</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default AcuRenalPanel;
