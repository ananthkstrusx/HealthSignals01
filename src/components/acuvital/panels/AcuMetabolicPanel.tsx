/**
 * AcuVital Metabolic Panel - ANCHOR-FIRST VERSION
 * 
 * Displays current metabolic biomarker values with color-coded risk bands
 * Shows approximate numeric values (not ranges) like the Electrolyte panel
 * 
 * Core 4: Hemoglobin, HbA1c, Blood Glucose, Total Cholesterol
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplets, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AcuVitalRiskBandBadge } from '../ui/AcuVitalRiskBandDisplay';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { RiskBandLevel, RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { useAcuVitalDatabaseFallback } from '@/hooks/acuvital/useAcuVitalDatabaseFallback';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { formatValueAsBand, detectSpike, resolveMetricType } from '@/utils/acuvital/valueBandFormatter';
import { SpikeBadge } from '../ui/SpikeBadge';

// ============================================================================
// METABOLIC METRICS CONFIG
// ============================================================================

interface MetabolicMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  defaultApprox: number;
  color: string;
}

const METABOLIC_METRICS: MetabolicMetric[] = [
  { id: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', normalRange: { min: 12, max: 16 }, defaultApprox: 14.2, color: '#dc2626' },
  { id: 'hba1c', label: 'HbA1c', unit: '%', normalRange: { min: 4.0, max: 5.6 }, defaultApprox: 5.4, color: '#ea580c' },
  { id: 'glucose', label: 'Blood Glucose', unit: 'mg/dL', normalRange: { min: 70, max: 100 }, defaultApprox: 92, color: '#ca8a04' },
  { id: 'cholesterol', label: 'Total Cholesterol', unit: 'mg/dL', normalRange: { min: 125, max: 200 }, defaultApprox: 185, color: '#65a30d' },
];

// Variation notes for each metabolic marker
const METABOLIC_VARIATION_NOTES: Record<string, string> = {
  hemoglobin: 'May vary ±0.5 g/dL between scans',
  hba1c: 'ML-weighted with anchor - may vary ±0.2%',
  glucose: 'Varies with meals, stress, activity',
  cholesterol: 'May vary ±5% between scans',
};

// Map pipeline metric IDs to anchor table IDs (for cholesterol mismatch)
const ANCHOR_KEY_MAP: Record<string, string> = {
  cholesterol: 'cholesterol_total',
};

// ============================================================================
// RISK BAND CALCULATION
// ============================================================================

function calculateMetabolicRiskBand(
  value: number | undefined,
  normalRange: { min: number; max: number }
): RiskBandLevel {
  if (value === undefined || value === null) {
    return 'Indeterminate';
  }

  const { min, max } = normalRange;
  const rangeWidth = max - min;

  // Low risk: within normal range
  if (value >= min && value <= max) {
    return 'Low';
  }

  // Calculate how far outside the range
  const deviation = value < min ? min - value : value - max;
  const deviationPercent = (deviation / rangeWidth) * 100;

  if (deviationPercent <= 10) {
    return 'Moderate';
  } else if (deviationPercent <= 25) {
    return 'Elevated';
  } else {
    return 'High';
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuMetabolicPanel() {
  const { 
    getAnchor, 
    isReconciling, 
    reconcile,
  } = useUnifiedAnchors();
  const { user } = useAuth();
  
  const { lastScanTimestamp, isSuppressed, hasValidResults, latestResults } = useAcuVitalScanResults();
  
  // PRIORITY 1: Zustand store data (aligned with TwinSphere)
  const storeBiomarkers = useAcuVitalDataStore((state) => state.latestScan?.biomarkers);
  const storeTimestamp = useAcuVitalDataStore((state) => state.latestScan?.timestamp);
  
  // PRIORITY 2: Database fallback (when store is empty, e.g., after page refresh)
  const { biomarkers: dbBiomarkers, timestamp: dbTimestamp, isLoading: dbLoading } = useAcuVitalDatabaseFallback(user?.id);

  // Use store timestamp if available, otherwise database fallback, then event-based timestamp
  const displayTimestamp = storeTimestamp || dbTimestamp || lastScanTimestamp;

  const metabolicData = useMemo(() => {
    return METABOLIC_METRICS.map(metric => {
      // Use anchor key mapping for cholesterol mismatch
      const anchorKey = ANCHOR_KEY_MAP[metric.id] || metric.id;
      const anchor = getAnchor(anchorKey);
      const isCalibrated = !!anchor;
      
      // PRIORITY: 1) Zustand store 2) Database fallback 3) Event-based results 4) Anchor 5) Default
      let value = metric.defaultApprox;
      let dataSource: 'scan' | 'anchor' | 'default' = 'default';
      
      // PRIORITY 1: Check Zustand store first (aligns with TwinSphere)
      if (storeBiomarkers) {
        const storeValue = storeBiomarkers[metric.id as keyof typeof storeBiomarkers];
        if (storeValue && storeValue > 0) {
          console.log(`📊 AcuMetabolicPanel: Using Zustand store for ${metric.id}:`, storeValue);
          value = storeValue;
          dataSource = 'scan';
        }
      }
      
      // PRIORITY 2: Database fallback (when store is empty, e.g., after page refresh)
      if (dataSource === 'default' && dbBiomarkers) {
        const dbValue = dbBiomarkers[metric.id as keyof typeof dbBiomarkers];
        if (dbValue && dbValue > 0) {
          console.log(`📊 AcuMetabolicPanel: Using database fallback for ${metric.id}:`, dbValue);
          value = dbValue;
          dataSource = 'scan';
        }
      }
      
      // PRIORITY 3: Event-based results (if store and DB fallback didn't have data)
      if (dataSource === 'default' && hasValidResults && latestResults?.estimation?.metabolic) {
        const scanMetric = latestResults.estimation.metabolic[metric.id as keyof typeof latestResults.estimation.metabolic];
        if (scanMetric && typeof scanMetric === 'object' && 'valueRange' in scanMetric && scanMetric.valueRange) {
          const vr = scanMetric.valueRange as { min: number; max: number };
          const midValue = (vr.min + vr.max) / 2;
          if (midValue > 1) {
            value = midValue;
            dataSource = 'scan';
          }
        }
      }
      
      // PRIORITY 4: Anchor fallback
      if (dataSource === 'default' && isCalibrated && anchor) {
        value = anchor.anchorValue;
        dataSource = 'anchor';
      }
      
      const riskBand = calculateMetabolicRiskBand(value, metric.normalRange);
      const variationNote = METABOLIC_VARIATION_NOTES[metric.id];

      return {
        ...metric,
        isCalibrated,
        riskBand,
        approxValue: value,
        dataSource,
        variationNote,
      };
    });
  }, [storeBiomarkers, dbBiomarkers, getAnchor, hasValidResults, latestResults, isSuppressed]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Droplets className="h-5 w-5 text-united-gold" />
            Metabolic Biomarkers
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {displayTimestamp && (
              <span className="text-xs text-muted-foreground">
                Updated: {format(displayTimestamp, 'MMM d, h:mm a')}
              </span>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => reconcile()}
              disabled={isReconciling}
              className="h-7 text-xs"
            >
              <RefreshCw className={cn("h-3 w-3 mr-1", isReconciling && "animate-spin")} />
              {isReconciling ? 'Syncing...' : 'Sync'}
            </Button>
          </div>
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {metabolicData.map((metric) => {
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
                  const band = formatValueAsBand(metric.approxValue, mType);
                  const anchorKey = ANCHOR_KEY_MAP[metric.id] || metric.id;
                  const anchorObj = getAnchor(anchorKey);
                  const spike = detectSpike(metric.approxValue, anchorObj?.anchorValue, mType);
                  return (
                    <AcuVitalAIEstimateTooltip category="metabolic" showIndicator>
                      <span className="text-xl font-bold text-united-navy dark:text-foreground">
                        {band.display}
                      </span>
                      <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
                      <SpikeBadge spike={spike} className="ml-1" />
                    </AcuVitalAIEstimateTooltip>
                  );
                })()}

                {/* ML Active indicator */}
                {metric.isCalibrated && (
                  <Badge variant="outline" className="text-[9px] w-fit bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400">
                    ML Active
                  </Badge>
                )}

                {/* Variation Note */}
                {metric.variationNote && (
                  <span className="text-[8px] text-muted-foreground">
                    ℹ️ {metric.variationNote}
                  </span>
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

export default AcuMetabolicPanel;
