/**
 * VitalFusion CQI Gating System
 * Gates all downstream inference based on Composite Quality Index
 * 
 * Per-biomarker thresholds: HR/RR need lower CQI, HbA1c needs higher
 */

import { secureLog } from '@/utils/secureLogger';
import { CQIResult, computeCQI, CQIComponents } from './cqiEngine';

/** Per-biomarker CQI thresholds */
export interface BiomarkerCQIThresholds {
  minimum: number;      // Absolute minimum for any inference
  recommended: number;  // Recommended for clinical confidence
  optimal: number;      // Optimal for high accuracy
}

/**
 * Biomarker-specific CQI thresholds
 * Fast metrics (HR, RR) can work with lower quality
 * Slow metrics (HbA1c, lipids) require higher quality
 */
export const BIOMARKER_CQI_THRESHOLDS: Record<string, BiomarkerCQIThresholds> = {
  // Fast metrics - lower thresholds
  hr: { minimum: 0.30, recommended: 0.50, optimal: 0.70 },
  rr: { minimum: 0.30, recommended: 0.50, optimal: 0.70 },
  spo2: { minimum: 0.35, recommended: 0.55, optimal: 0.75 },
  
  // Moderate metrics
  hrv: { minimum: 0.40, recommended: 0.60, optimal: 0.80 },
  stress: { minimum: 0.40, recommended: 0.60, optimal: 0.80 },
  
  // Slow metrics - higher thresholds
  systolic: { minimum: 0.45, recommended: 0.65, optimal: 0.85 },
  diastolic: { minimum: 0.45, recommended: 0.65, optimal: 0.85 },
  
  // Very slow metrics - highest thresholds
  hba1c: { minimum: 0.55, recommended: 0.75, optimal: 0.90 },
  glucose: { minimum: 0.50, recommended: 0.70, optimal: 0.85 },
  totalcholesterol: { minimum: 0.50, recommended: 0.70, optimal: 0.85 },
  hemoglobin: { minimum: 0.50, recommended: 0.70, optimal: 0.85 },
  bilirubin: { minimum: 0.50, recommended: 0.70, optimal: 0.85 },
  
  // Default for unknown biomarkers
  default: { minimum: 0.40, recommended: 0.60, optimal: 0.80 }
};

/** Gating result */
export interface GatingResult {
  biomarker: string;
  cqi: number;
  thresholds: BiomarkerCQIThresholds;
  eligible: boolean;
  confidenceLevel: 'high' | 'medium' | 'low' | 'rejected';
  confidenceMultiplier: number;  // Applied to model confidence
  reason: string;
}

/** Aggregate gating statistics */
export interface GatingStats {
  totalScans: number;
  passedScans: number;
  failedScans: number;
  failureRate: number;          // Target: <5%
  avgCQI: number;
  biomarkerFailures: Record<string, number>;
}

// In-memory stats tracking (would be persisted in production)
const gatingStatsStore: GatingStats = {
  totalScans: 0,
  passedScans: 0,
  failedScans: 0,
  failureRate: 0,
  avgCQI: 0,
  biomarkerFailures: {}
};

/**
 * Get thresholds for a biomarker
 */
export function getThresholds(biomarker: string): BiomarkerCQIThresholds {
  return BIOMARKER_CQI_THRESHOLDS[biomarker.toLowerCase()] ?? 
         BIOMARKER_CQI_THRESHOLDS.default;
}

/**
 * Gate a biomarker inference based on CQI
 */
export function gateByCQI(cqi: number, biomarker: string): GatingResult {
  const thresholds = getThresholds(biomarker);
  
  let eligible = false;
  let confidenceLevel: 'high' | 'medium' | 'low' | 'rejected' = 'rejected';
  let confidenceMultiplier = 0;
  let reason = '';
  
  if (cqi >= thresholds.optimal) {
    eligible = true;
    confidenceLevel = 'high';
    confidenceMultiplier = 1.0;
    reason = 'Optimal quality - full confidence';
  } else if (cqi >= thresholds.recommended) {
    eligible = true;
    confidenceLevel = 'medium';
    confidenceMultiplier = 0.85;
    reason = 'Good quality - standard confidence';
  } else if (cqi >= thresholds.minimum) {
    eligible = true;
    confidenceLevel = 'low';
    confidenceMultiplier = 0.65;
    reason = 'Minimum quality - reduced confidence';
  } else {
    eligible = false;
    confidenceLevel = 'rejected';
    confidenceMultiplier = 0;
    reason = `CQI ${cqi.toFixed(2)} below minimum threshold ${thresholds.minimum}`;
  }
  
  return {
    biomarker,
    cqi,
    thresholds,
    eligible,
    confidenceLevel,
    confidenceMultiplier,
    reason
  };
}

/**
 * Gate multiple biomarkers at once
 */
export function gateMultipleBiomarkers(
  cqi: number,
  biomarkers: string[]
): Record<string, GatingResult> {
  const results: Record<string, GatingResult> = {};
  
  for (const biomarker of biomarkers) {
    results[biomarker] = gateByCQI(cqi, biomarker);
  }
  
  return results;
}

/**
 * Get list of eligible biomarkers for a given CQI
 */
export function getEligibleBiomarkers(cqi: number): string[] {
  const allBiomarkers = Object.keys(BIOMARKER_CQI_THRESHOLDS)
    .filter(b => b !== 'default');
  
  return allBiomarkers.filter(b => gateByCQI(cqi, b).eligible);
}

/**
 * Record a gating event for statistics tracking
 */
export function recordGatingEvent(
  scanId: string,
  cqi: number,
  results: Record<string, GatingResult>
): void {
  gatingStatsStore.totalScans++;
  
  // Update running average CQI
  gatingStatsStore.avgCQI = 
    (gatingStatsStore.avgCQI * (gatingStatsStore.totalScans - 1) + cqi) / 
    gatingStatsStore.totalScans;
  
  // Check if any biomarker passed
  const anyPassed = Object.values(results).some(r => r.eligible);
  
  if (anyPassed) {
    gatingStatsStore.passedScans++;
  } else {
    gatingStatsStore.failedScans++;
  }
  
  // Track per-biomarker failures
  for (const [biomarker, result] of Object.entries(results)) {
    if (!result.eligible) {
      gatingStatsStore.biomarkerFailures[biomarker] = 
        (gatingStatsStore.biomarkerFailures[biomarker] || 0) + 1;
    }
  }
  
  // Update failure rate
  gatingStatsStore.failureRate = 
    gatingStatsStore.failedScans / gatingStatsStore.totalScans;
  
  secureLog.log('📊 VitalFusion Gating: Event recorded', {
    scanId,
    cqi: cqi.toFixed(3),
    passed: anyPassed,
    failureRate: (gatingStatsStore.failureRate * 100).toFixed(2) + '%',
    targetFailureRate: '< 5%'
  });
}

/**
 * Get current gating statistics
 */
export function getGatingStats(): GatingStats {
  return { ...gatingStatsStore };
}

/**
 * Check if failure rate is within target (<5%)
 */
export function isFailureRateAcceptable(): boolean {
  return gatingStatsStore.failureRate < 0.05;
}

/**
 * Reset gating statistics
 */
export function resetGatingStats(): void {
  gatingStatsStore.totalScans = 0;
  gatingStatsStore.passedScans = 0;
  gatingStatsStore.failedScans = 0;
  gatingStatsStore.failureRate = 0;
  gatingStatsStore.avgCQI = 0;
  gatingStatsStore.biomarkerFailures = {};
}

/**
 * Full gating pipeline: compute CQI and gate all requested biomarkers
 */
export function performFullGating(
  components: CQIComponents,
  biomarkers: string[],
  scanId: string
): {
  cqiResult: CQIResult;
  gatingResults: Record<string, GatingResult>;
  eligibleBiomarkers: string[];
  overallEligible: boolean;
} {
  // Compute CQI - import dynamically to avoid circular deps
  const cqiResult = computeCQI(components);
  
  // Gate all biomarkers
  const gatingResults = gateMultipleBiomarkers(cqiResult.cqi, biomarkers);
  
  // Record for statistics
  recordGatingEvent(scanId, cqiResult.cqi, gatingResults);
  
  // Get eligible list
  const eligibleBiomarkers = biomarkers.filter(b => gatingResults[b].eligible);
  
  return {
    cqiResult,
    gatingResults,
    eligibleBiomarkers,
    overallEligible: eligibleBiomarkers.length > 0
  };
}
