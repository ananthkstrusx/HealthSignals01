/**
 * AcuVital Electrolyte Panel
 * 
 * Displays current calibrated electrolyte values.
 * Trend charts are in a separate ElectrolyteTrendsPanel component.
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { AcuVitalRiskBandBadge } from '../ui/AcuVitalRiskBandDisplay';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { RiskBandLevel, RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { formatValueAsBand, detectSpike, resolveMetricType } from '@/utils/acuvital/valueBandFormatter';
import { SpikeBadge } from '../ui/SpikeBadge';

// ============================================================================
// ELECTROLYTE METRICS CONFIG
// ============================================================================

interface ElectrolyteMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  color: string;
}

const ELECTROLYTE_METRICS: ElectrolyteMetric[] = [
  { id: 'sodium', label: 'Sodium', unit: 'mEq/L', normalRange: { min: 136, max: 145 }, color: '#06b6d4' },
  { id: 'potassium', label: 'Potassium', unit: 'mEq/L', normalRange: { min: 3.5, max: 5.0 }, color: '#a855f7' },
  { id: 'chloride', label: 'Chloride', unit: 'mEq/L', normalRange: { min: 98, max: 106 }, color: '#3b82f6' },
  { id: 'calcium', label: 'Calcium', unit: 'mg/dL', normalRange: { min: 8.5, max: 10.5 }, color: '#22c55e' },
  { id: 'magnesium', label: 'Magnesium', unit: 'mg/dL', normalRange: { min: 1.7, max: 2.2 }, color: '#fb923c' },
];

// ============================================================================
// RISK BAND CALCULATION
// ============================================================================

function calculateElectrolyteRiskBand(
  value: number | undefined,
  normalRange: { min: number; max: number },
  unit: string
): { riskBand: RiskBandLevel; valueRange: string } {
  // No unit when no data - just show "Awaiting data"
  if (value === undefined || value === null) {
    return { riskBand: 'Indeterminate', valueRange: 'Awaiting data' };
  }

  const { min, max } = normalRange;
  const rangeWidth = max - min;
  const rangeWithUnit = `${min}-${max} ${unit}`;

  // Low risk: within normal range
  if (value >= min && value <= max) {
    return { riskBand: 'Low', valueRange: rangeWithUnit };
  }

  // Calculate how far outside the range
  const deviation = value < min ? min - value : value - max;
  const deviationPercent = (deviation / rangeWidth) * 100;

  if (deviationPercent <= 10) {
    return { riskBand: 'Moderate', valueRange: rangeWithUnit };
  } else if (deviationPercent <= 25) {
    return { riskBand: 'Elevated', valueRange: rangeWithUnit };
  } else {
    return { riskBand: 'High', valueRange: rangeWithUnit };
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuElectrolytePanel() {
  const { getAnchor } = useUnifiedAnchors();
  const { lastScanTimestamp, isSuppressed, hasValidResults } = useAcuVitalScanResults();

  const electrolyteData = useMemo(() => {
    return ELECTROLYTE_METRICS.map(metric => {
      const anchor = getAnchor(metric.id);
      const isCalibrated = !!anchor;
      
      // Priority: 1) Anchor data (always use for electrolytes since not in live scan), 2) Undefined
      const value = anchor?.anchorValue;
      const { riskBand, valueRange } = calculateElectrolyteRiskBand(
        value, 
        metric.normalRange, 
        metric.unit
      );

      return {
        ...metric,
        isCalibrated,
        riskBand,
        displayValueRange: valueRange,
        approxValue: value,
      };
    });
  }, [getAnchor, hasValidResults, isSuppressed]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Zap className="h-5 w-5 text-united-gold" />
            Electrolytes (Research)
          </CardTitle>
          {lastScanTimestamp && (
            <span className="text-xs text-muted-foreground">
              Updated: {format(lastScanTimestamp, 'MMM d, h:mm a')}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Calibrated Mode Banner */}
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
              <span className="text-green-600 dark:text-green-400 text-xs">✓</span>
            </div>
            <div>
              <p className="text-sm font-medium text-united-navy dark:text-foreground">Calibrated Mode</p>
              <p className="text-xs text-muted-foreground">
                Using your clinical calibration data. Complete a scan for real-time risk assessment.
              </p>
            </div>
          </div>
        </div>

        {/* Metric Tiles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {electrolyteData.map((metric) => {
            const colors = RISK_BAND_COLORS[metric.riskBand];
            
            return (
              <div
                key={metric.id}
                className={cn(
                  "rounded-lg border p-3 flex flex-col gap-2",
                  colors.border,
                  colors.bg
                )}
              >
                {/* Parameter Name with Calibration Badge */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                    {metric.label}
                  </span>
                  {metric.isCalibrated && (
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400">
                      Calibrated
                    </Badge>
                  )}
                </div>

                {/* Risk Band Badge */}
                <AcuVitalRiskBandBadge
                  riskBand={metric.riskBand}
                  confidence="Medium"
                  showConfidence={false}
                />

                {/* Value Band (bounded interval) */}
                {(() => {
                  const mType = resolveMetricType(metric.id);
                  const band = metric.approxValue != null
                    ? formatValueAsBand(metric.approxValue, mType)
                    : { bandMin: 0, bandMax: 0, display: metric.displayValueRange };
                  const spike = detectSpike(metric.approxValue, metric.approxValue, mType);
                  return (
                    <AcuVitalAIEstimateTooltip category="electrolytes" showIndicator>
                      <span className="text-lg font-semibold text-united-navy dark:text-foreground">
                        {band.display}
                      </span>
                      <SpikeBadge spike={spike} className="ml-1" />
                    </AcuVitalAIEstimateTooltip>
                  );
                })()}

                {/* ML Active indicator for calibrated */}
                {metric.isCalibrated && (
                  <Badge variant="outline" className="text-[9px] w-fit bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400">
                    ML Active
                  </Badge>
                )}

                {/* AI Estimate Label */}
                <span className="text-[9px] text-muted-foreground italic">
                  AI Estimate – Not for Diagnostics
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default AcuElectrolytePanel;
