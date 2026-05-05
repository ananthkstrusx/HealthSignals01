/**
 * Principle #1: Signal Admissibility & Quality Gating
 * 
 * Before any estimation, evaluate signal quality using SQI, motion artifacts,
 * lighting stability, and facial coverage. Exclude low-quality samples from
 * model fitting while still generating user-visible output with reduced confidence.
 */

import type {
  ClinicalAdmissibilityResult,
  SignalQualityMetrics,
  SignalQualityLevel,
  AdmissibilityThresholds
} from '@/types/clinicalResponsibility';

// Default thresholds based on clinical validation requirements
export const DEFAULT_ADMISSIBILITY_THRESHOLDS: AdmissibilityThresholds = {
  sqiMinimum: 60,
  motionArtifactMax: 40,
  lightingStabilityMin: 70,
  facialCoverageMin: 80,
  facialContinuityMin: 75
};

/**
 * Determine the overall quality level based on metrics
 */
function determineQualityLevel(metrics: SignalQualityMetrics, thresholds: AdmissibilityThresholds): SignalQualityLevel {
  const { sqi, motionArtifactScore, lightingStability, facialCoverage, facialContinuity } = metrics;
  
  // Rejected if any critical threshold fails badly
  if (sqi < thresholds.sqiMinimum * 0.5 || motionArtifactScore > thresholds.motionArtifactMax * 2) {
    return 'rejected';
  }
  
  // Poor if SQI or motion are below threshold
  if (sqi < thresholds.sqiMinimum || motionArtifactScore > thresholds.motionArtifactMax) {
    return 'poor';
  }
  
  // Fair if lighting or facial metrics are borderline
  if (lightingStability < thresholds.lightingStabilityMin || 
      facialCoverage < thresholds.facialCoverageMin ||
      facialContinuity < thresholds.facialContinuityMin) {
    return 'fair';
  }
  
  // Good if all pass but not excellent
  if (sqi < 80 || motionArtifactScore > 20 || lightingStability < 85) {
    return 'good';
  }
  
  return 'excellent';
}

/**
 * Calculate confidence multiplier based on quality level
 */
function calculateConfidenceMultiplier(level: SignalQualityLevel): number {
  switch (level) {
    case 'excellent': return 1.0;
    case 'good': return 0.9;
    case 'fair': return 0.7;
    case 'poor': return 0.5;
    case 'rejected': return 0.2;
    default: return 0.5;
  }
}

/**
 * Determine reliability flag based on admissibility
 */
function determineReliabilityFlag(level: SignalQualityLevel): 'reliable' | 'reduced' | 'unreliable' {
  switch (level) {
    case 'excellent':
    case 'good':
      return 'reliable';
    case 'fair':
      return 'reduced';
    case 'poor':
    case 'rejected':
      return 'unreliable';
    default:
      return 'unreliable';
  }
}

/**
 * Main signal admissibility evaluation
 * 
 * Evaluates signal quality and determines if the sample should be:
 * - Included in model fitting and R² computation
 * - Excluded but still shown with reduced confidence
 * - Completely rejected
 */
export function evaluateSignalAdmissibility(
  metrics: SignalQualityMetrics,
  thresholds: AdmissibilityThresholds = DEFAULT_ADMISSIBILITY_THRESHOLDS,
  historicalExclusionCount: number = 0,
  totalSampleCount: number = 1
): ClinicalAdmissibilityResult {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Signal admissibility evaluation started`);
  auditLog.push(`[${timestamp}] Input metrics: SQI=${metrics.sqi}, Motion=${metrics.motionArtifactScore}, Lighting=${metrics.lightingStability}`);
  
  // Determine quality level
  const qualityLevel = determineQualityLevel(metrics, thresholds);
  auditLog.push(`[${timestamp}] Quality level determined: ${qualityLevel}`);
  
  // Determine if sample should be excluded from model fitting
  const excludeFromModelFitting = qualityLevel === 'poor' || qualityLevel === 'rejected';
  const excludeFromR2Computation = qualityLevel === 'rejected' || 
    (qualityLevel === 'poor' && metrics.sqi < thresholds.sqiMinimum * 0.7);
  
  if (excludeFromModelFitting) {
    auditLog.push(`[${timestamp}] EXCLUDED from model fitting - quality: ${qualityLevel}`);
  }
  if (excludeFromR2Computation) {
    auditLog.push(`[${timestamp}] EXCLUDED from R² computation - quality: ${qualityLevel}, SQI: ${metrics.sqi}`);
  }
  
  // Calculate confidence multiplier
  const confidenceMultiplier = calculateConfidenceMultiplier(qualityLevel);
  auditLog.push(`[${timestamp}] Confidence multiplier: ${confidenceMultiplier}`);
  
  // Determine reliability flag
  const reliabilityFlag = determineReliabilityFlag(qualityLevel);
  auditLog.push(`[${timestamp}] Reliability flag: ${reliabilityFlag}`);
  
  // Calculate exclusion and coverage rates
  const newExclusionCount = excludeFromModelFitting ? historicalExclusionCount + 1 : historicalExclusionCount;
  const exclusionRate = totalSampleCount > 0 ? newExclusionCount / totalSampleCount : 0;
  const coverageRate = 1 - exclusionRate;
  
  auditLog.push(`[${timestamp}] Exclusion rate: ${(exclusionRate * 100).toFixed(1)}%, Coverage rate: ${(coverageRate * 100).toFixed(1)}%`);
  auditLog.push(`[${timestamp}] Signal admissibility evaluation completed`);
  
  return {
    isAdmissible: qualityLevel !== 'rejected',
    admissibilityLevel: qualityLevel,
    metrics,
    excludeFromModelFitting,
    excludeFromR2Computation,
    reducedConfidenceMultiplier: confidenceMultiplier,
    reliabilityFlag,
    exclusionRate,
    coverageRate,
    auditLog
  };
}

/**
 * Batch evaluation for multiple samples
 */
export function evaluateBatchAdmissibility(
  samples: SignalQualityMetrics[],
  thresholds: AdmissibilityThresholds = DEFAULT_ADMISSIBILITY_THRESHOLDS
): ClinicalAdmissibilityResult[] {
  let cumulativeExclusions = 0;
  
  return samples.map((metrics, index) => {
    const result = evaluateSignalAdmissibility(
      metrics,
      thresholds,
      cumulativeExclusions,
      index + 1
    );
    
    if (result.excludeFromModelFitting) {
      cumulativeExclusions++;
    }
    
    return result;
  });
}

/**
 * Check if admissibility meets clinical threshold
 */
export function meetsClincalThreshold(result: ClinicalAdmissibilityResult): boolean {
  return result.isAdmissible && 
         result.reliabilityFlag !== 'unreliable' &&
         result.coverageRate >= 0.7;
}
