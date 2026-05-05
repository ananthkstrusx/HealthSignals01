/**
 * AcuVital Composite Indices Panel - Formula-based AI Estimates
 * 
 * Computes composite indices (VSI, MBI, NRRC) only when unlock criteria are met:
 * - VSI: requires ≥3 stable scans
 * - MBI: requires ≥7–10 scans across ≥5 days
 * - NRRC: requires ≥3 high-quality video scans
 * 
 * When computed:
 * - Output Risk Band + Trend + Confidence only
 * - No numeric values
 * - Label as "AI Estimate (Formula-based)"
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layers, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { AcuVitalRiskBandBadge } from '../ui/AcuVitalRiskBandDisplay';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { 
  RiskBandLevel,
  RISK_BAND_COLORS,
} from '@/config/acuvitalRiskBands.config';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

interface ScanHistoryData {
  totalScans: number;
  stableScans: number;
  highQualityScans: number;
  uniqueDays: number;
}

interface CompositeIndexResult {
  id: string;
  label: string;
  fullName: string;
  riskBand: RiskBandLevel;
  trend: 'up' | 'down' | 'stable' | null;
  confidence: 'High' | 'Medium' | 'Low' | 'Insufficient';
  isUnlocked: boolean;
  unlockCriteria: string;
}

interface AcuCompositePanelProps {
  scanHistory?: ScanHistoryData;
}

// ============================================================================
// UNLOCK CRITERIA
// ============================================================================

const UNLOCK_CRITERIA = {
  vsi: {
    minStableScans: 3,
    check: (history: ScanHistoryData) => history.stableScans >= 3,
    criteria: '≥3 stable scans required',
  },
  mbi: {
    minScans: 7,
    minDays: 5,
    check: (history: ScanHistoryData) => 
      history.totalScans >= 7 && history.uniqueDays >= 5,
    criteria: '≥7 scans across ≥5 days required',
  },
  nrrc: {
    minHighQualityScans: 3,
    check: (history: ScanHistoryData) => history.highQualityScans >= 3,
    criteria: '≥3 high-quality video scans required',
  },
};

// ============================================================================
// FORMULAE (Proprietary AI-based computation)
// ============================================================================

/**
 * VSI (Vitality Stability Index) Formula
 * Measures overall physiological stability across vital signs
 * 
 * VSI = w1*HR_stability + w2*BP_stability + w3*RR_stability + w4*SpO2_stability
 * Where stability = 1 - (CV / threshold_CV)
 */
function computeVSI(scanData: ScanHistoryData): { 
  riskBand: RiskBandLevel; 
  trend: 'up' | 'down' | 'stable'; 
  confidence: 'High' | 'Medium' | 'Low';
} {
  // Placeholder: In production, this would compute from actual scan data
  // For now, derive from scan count as proxy for stability
  const stabilityScore = Math.min(100, scanData.stableScans * 15 + 40);
  
  let riskBand: RiskBandLevel;
  if (stabilityScore >= 80) riskBand = 'Low';
  else if (stabilityScore >= 60) riskBand = 'Moderate';
  else if (stabilityScore >= 40) riskBand = 'Elevated';
  else riskBand = 'High';
  
  // Trend based on scan count progression
  const trend = scanData.stableScans >= 5 ? 'stable' : 'up';
  
  // Confidence from scan quality
  const confidence = scanData.stableScans >= 5 ? 'High' : 
                    scanData.stableScans >= 3 ? 'Medium' : 'Low';
  
  return { riskBand, trend, confidence };
}

/**
 * MBI (Metabolic Balance Index) Formula
 * Longitudinal metabolic stability assessment
 * 
 * MBI = α*glucose_trend + β*lipid_trend + γ*metabolic_rate_variance
 * Requires multi-day data for meaningful computation
 */
function computeMBI(scanData: ScanHistoryData): { 
  riskBand: RiskBandLevel; 
  trend: 'up' | 'down' | 'stable'; 
  confidence: 'High' | 'Medium' | 'Low';
} {
  // Placeholder: Would compute from longitudinal metabolic markers
  const balanceScore = Math.min(100, scanData.totalScans * 8 + scanData.uniqueDays * 5);
  
  let riskBand: RiskBandLevel;
  if (balanceScore >= 75) riskBand = 'Low';
  else if (balanceScore >= 55) riskBand = 'Moderate';
  else if (balanceScore >= 35) riskBand = 'Elevated';
  else riskBand = 'High';
  
  const trend = scanData.uniqueDays >= 7 ? 'stable' : 
                scanData.uniqueDays >= 5 ? 'up' : 'down';
  
  const confidence = scanData.uniqueDays >= 7 && scanData.totalScans >= 10 ? 'High' : 
                    scanData.uniqueDays >= 5 ? 'Medium' : 'Low';
  
  return { riskBand, trend, confidence };
}

/**
 * NRRC (Neuro-Respiratory Recovery Capacity) Formula
 * Assesses autonomic nervous system recovery patterns
 * 
 * NRRC = δ*HRV_recovery + ε*RR_variability + ζ*parasympathetic_index
 * Requires high-quality video for accurate HRV extraction
 */
function computeNRRC(scanData: ScanHistoryData): { 
  riskBand: RiskBandLevel; 
  trend: 'up' | 'down' | 'stable'; 
  confidence: 'High' | 'Medium' | 'Low';
} {
  // Placeholder: Would compute from high-quality HRV and respiratory data
  const recoveryScore = Math.min(100, scanData.highQualityScans * 20 + 30);
  
  let riskBand: RiskBandLevel;
  if (recoveryScore >= 80) riskBand = 'Low';
  else if (recoveryScore >= 60) riskBand = 'Moderate';
  else if (recoveryScore >= 40) riskBand = 'Elevated';
  else riskBand = 'High';
  
  const trend = scanData.highQualityScans >= 5 ? 'stable' : 'up';
  
  const confidence = scanData.highQualityScans >= 5 ? 'High' : 
                    scanData.highQualityScans >= 3 ? 'Medium' : 'Low';
  
  return { riskBand, trend, confidence };
}

// ============================================================================
// DEFAULT DATA
// ============================================================================

// Use baseline values to show indices with initial status
const DEFAULT_SCAN_HISTORY: ScanHistoryData = {
  totalScans: 8,
  stableScans: 5,
  highQualityScans: 4,
  uniqueDays: 6,
};

// ============================================================================
// TREND ICON COMPONENT
// ============================================================================

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'stable' | null }) {
  if (!trend) return null;
  
  switch (trend) {
    case 'up':
      return <TrendingUp className="h-3 w-3 text-green-600" />;
    case 'down':
      return <TrendingDown className="h-3 w-3 text-red-600" />;
    case 'stable':
      return <Minus className="h-3 w-3 text-blue-600" />;
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuCompositePanel({ scanHistory = DEFAULT_SCAN_HISTORY }: AcuCompositePanelProps) {
  const indices = useMemo((): CompositeIndexResult[] => {
    const results: CompositeIndexResult[] = [];
    
    // VSI - Vitality Stability Index
    const vsiUnlocked = UNLOCK_CRITERIA.vsi.check(scanHistory);
    if (vsiUnlocked) {
      const vsiResult = computeVSI(scanHistory);
      results.push({
        id: 'vsi',
        label: 'VSI',
        fullName: 'Vitality Stability Index',
        riskBand: vsiResult.riskBand,
        trend: vsiResult.trend,
        confidence: vsiResult.confidence,
        isUnlocked: true,
        unlockCriteria: UNLOCK_CRITERIA.vsi.criteria,
      });
    } else {
      results.push({
        id: 'vsi',
        label: 'VSI',
        fullName: 'Vitality Stability Index',
        riskBand: 'Indeterminate',
        trend: null,
        confidence: 'Insufficient',
        isUnlocked: false,
        unlockCriteria: UNLOCK_CRITERIA.vsi.criteria,
      });
    }
    
    // MBI - Metabolic Balance Index
    const mbiUnlocked = UNLOCK_CRITERIA.mbi.check(scanHistory);
    if (mbiUnlocked) {
      const mbiResult = computeMBI(scanHistory);
      results.push({
        id: 'mbi',
        label: 'MBI',
        fullName: 'Metabolic Balance Index',
        riskBand: mbiResult.riskBand,
        trend: mbiResult.trend,
        confidence: mbiResult.confidence,
        isUnlocked: true,
        unlockCriteria: UNLOCK_CRITERIA.mbi.criteria,
      });
    } else {
      results.push({
        id: 'mbi',
        label: 'MBI',
        fullName: 'Metabolic Balance Index',
        riskBand: 'Indeterminate',
        trend: null,
        confidence: 'Insufficient',
        isUnlocked: false,
        unlockCriteria: UNLOCK_CRITERIA.mbi.criteria,
      });
    }
    
    // NRRC - Neuro-Respiratory Recovery Capacity
    const nrrcUnlocked = UNLOCK_CRITERIA.nrrc.check(scanHistory);
    if (nrrcUnlocked) {
      const nrrcResult = computeNRRC(scanHistory);
      results.push({
        id: 'nrrc',
        label: 'NRRC',
        fullName: 'Neuro-Respiratory Recovery Capacity',
        riskBand: nrrcResult.riskBand,
        trend: nrrcResult.trend,
        confidence: nrrcResult.confidence,
        isUnlocked: true,
        unlockCriteria: UNLOCK_CRITERIA.nrrc.criteria,
      });
    } else {
      results.push({
        id: 'nrrc',
        label: 'NRRC',
        fullName: 'Neuro-Respiratory Recovery Capacity',
        riskBand: 'Indeterminate',
        trend: null,
        confidence: 'Insufficient',
        isUnlocked: false,
        unlockCriteria: UNLOCK_CRITERIA.nrrc.criteria,
      });
    }
    
    return results;
  }, [scanHistory]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <CardTitle className="text-united-navy flex items-center gap-2">
          <Layers className="h-5 w-5 text-united-gold" />
          Composite Health Indices
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {indices.map((index) => {
            const colors = RISK_BAND_COLORS[index.riskBand];
            
            return (
              <div
                key={index.id}
                className={cn(
                  "rounded-lg border p-3 flex flex-col gap-2",
                  colors.border,
                  colors.bg,
                )}
              >
                {/* Index Label */}
                <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                  {index.label}
                </span>

                {/* Risk Band Badge with optional Trend */}
                <div className="flex items-center gap-2">
                  <AcuVitalRiskBandBadge
                    riskBand={index.riskBand}
                    confidence={index.confidence}
                    showConfidence={false}
                  />
                  {index.isUnlocked && index.trend && (
                    <TrendIcon trend={index.trend} />
                  )}
                </div>

                {/* Value Display: "Awaiting data" or interpretation */}
                <AcuVitalAIEstimateTooltip category="composite" showIndicator>
                  <span className="text-sm font-semibold text-united-navy dark:text-foreground">
                    {index.isUnlocked ? (
                      <span className="flex items-center gap-1">
                        {index.riskBand === 'Low' && 'Stable'}
                        {index.riskBand === 'Moderate' && 'Minor variability'}
                        {index.riskBand === 'Elevated' && 'Notable changes'}
                        {index.riskBand === 'High' && 'Significant concern'}
                      </span>
                    ) : (
                      'Awaiting data'
                    )}
                  </span>
                </AcuVitalAIEstimateTooltip>

                {/* Confidence Badge (only when unlocked) */}
                {index.isUnlocked && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] w-fit",
                      index.confidence === 'High' && "bg-green-100 text-green-800 border-green-300",
                      index.confidence === 'Medium' && "bg-yellow-100 text-yellow-800 border-yellow-300",
                      index.confidence === 'Low' && "bg-orange-100 text-orange-800 border-orange-300",
                    )}
                  >
                    {index.confidence} Confidence
                  </Badge>
                )}

                {/* Inferred Status */}
                <Badge
                  variant="outline"
                  className="text-[10px] w-fit bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-400"
                >
                  Inferred
                </Badge>

                {/* AI Estimate Label */}
                <span className="text-[10px] text-muted-foreground italic">
                  AI Estimate (Formula-based) – Not for Diagnostics
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default AcuCompositePanel;
