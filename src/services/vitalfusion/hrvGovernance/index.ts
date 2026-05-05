/**
 * HRV Governance Module - Main Index
 * 
 * Implements comprehensive HRV validation gates per specification:
 * 
 * B1: HRV Pulse Dependency Gate (NON-NEGOTIABLE)
 * B2: Minimum Beat Count for HRV (device-tier aware)
 * B3: IBI Quality Gate (Noise Rejection)
 * B4: HR–HRV Physiological Coherence Gate
 * B5: HRV No-Smoothing Law (Explicit)
 * 
 * FINAL SYSTEM LAW (HR + HRV):
 * Heart rate must be derived from proven cardiac pulse existence.
 * HRV may only be computed from stable, high-quality inter-beat intervals.
 * When pulse integrity is uncertain, suppression is mandatory.
 */

// B1: Pulse Dependency Gate
import { validateHRVPulseDependency, type HRVPulseDependencyResult } from './pulseDependencyGate';
export { validateHRVPulseDependency, type HRVPulseDependencyResult };

// B2: Device-Tier HRV Gate (minimum beat count)
import { validateHRVBeatCount, countValidBeatsForHRV, validateHRVValidity, type HRVBeatCountValidationResult } from './deviceTierHRVGate';
export { validateHRVBeatCount, countValidBeatsForHRV, validateHRVValidity, type HRVBeatCountValidationResult };

// B3: IBI Quality Gate
import { validateIBIQuality, filterOutlierIBIs, IBI_QUALITY_THRESHOLDS, type IBIQualityGateResult } from './ibiQualityGate';
export { validateIBIQuality, filterOutlierIBIs, IBI_QUALITY_THRESHOLDS, type IBIQualityGateResult };

// B4: HR-HRV Coherence Gate
import { validateHRHRVCoherence, classifyHRV, HR_HRV_COHERENCE_THRESHOLDS, type HRHRVCoherenceResult } from './hrHrvCoherenceGate';
export { validateHRHRVCoherence, classifyHRV, HR_HRV_COHERENCE_THRESHOLDS, type HRHRVCoherenceResult };

// B5: No-Smoothing Law
import {
  HRV_NO_SMOOTHING_LAW,
  isForbiddenHRVOperation,
  validateHRVPipelineNoSmoothing,
  getHRVNoSmoothingLawDoc,
  type ForbiddenHRVOperation
} from './hrvNoSmoothingLaw';
export {
  HRV_NO_SMOOTHING_LAW,
  isForbiddenHRVOperation,
  validateHRVPipelineNoSmoothing,
  getHRVNoSmoothingLawDoc,
  type ForbiddenHRVOperation
};

// =============================================================================
// Combined HRV Governance Orchestrator
// =============================================================================

export interface HRVGovernanceResult {
  passed: boolean;
  suppressedReason: string | null;
  
  // Individual gate results
  pulseDependencyPassed: boolean;
  beatCountPassed: boolean;
  ibiQualityPassed: boolean;
  hrCoherencePassed: boolean;
  noSmoothingPassed: boolean;
  
  // Details
  validBeats: number;
  minRequiredBeats: number;
  outlierFraction: number;
  ibiCv: number;
  
  logReasons: string[];
}

/**
 * Run all HRV governance gates in sequence
 * 
 * @param hrPulseProven - Whether HR pulse has been proven (from raw governors)
 * @param ibiIntervalsMs - Array of inter-beat intervals in milliseconds
 * @param hrCandidate - The HR value being used (for coherence check)
 * @param hrvRmssdMs - The computed RMSSD value (for coherence check)
 * @param deviceTier - Device tier for beat count requirements
 * @param pipelineSteps - Optional list of pipeline steps for smoothing check
 */
export function runHRVGovernance(
  hrPulseProven: boolean,
  ibiIntervalsMs: number[],
  hrCandidate: number,
  hrvRmssdMs: number,
  deviceTier?: 'HIGH_END' | 'MID_RANGE' | 'LOW_END',
  pipelineSteps: string[] = []
): HRVGovernanceResult {
  const logReasons: string[] = [];
  
  // B1: Pulse Dependency Gate
  const pulseDep = validateHRVPulseDependency(hrPulseProven);
  if (!pulseDep.passed) {
    return {
      passed: false,
      suppressedReason: pulseDep.reason,
      pulseDependencyPassed: false,
      beatCountPassed: false,
      ibiQualityPassed: false,
      hrCoherencePassed: false,
      noSmoothingPassed: true,
      validBeats: 0,
      minRequiredBeats: 30,
      outlierFraction: 0,
      ibiCv: 0,
      logReasons: [pulseDep.logReason]
    };
  }
  logReasons.push(pulseDep.logReason);
  
  // B2: Minimum Beat Count (via deviceTierHRVGate)
  const beatStats = countValidBeatsForHRV(ibiIntervalsMs);
  const beatCount = validateHRVBeatCount(beatStats.validBeats, deviceTier);
  if (!beatCount.passed) {
    return {
      passed: false,
      suppressedReason: beatCount.reason,
      pulseDependencyPassed: true,
      beatCountPassed: false,
      ibiQualityPassed: false,
      hrCoherencePassed: false,
      noSmoothingPassed: true,
      validBeats: beatStats.validBeats,
      minRequiredBeats: beatCount.minRequired,
      outlierFraction: beatStats.outlierFraction,
      ibiCv: 0,
      logReasons: [pulseDep.logReason, beatCount.logReason]
    };
  }
  logReasons.push(beatCount.logReason);
  
  // B3: IBI Quality Gate
  const ibiQuality = validateIBIQuality(ibiIntervalsMs);
  if (!ibiQuality.passed) {
    return {
      passed: false,
      suppressedReason: ibiQuality.reason,
      pulseDependencyPassed: true,
      beatCountPassed: true,
      ibiQualityPassed: false,
      hrCoherencePassed: false,
      noSmoothingPassed: true,
      validBeats: beatStats.validBeats,
      minRequiredBeats: beatCount.minRequired,
      outlierFraction: ibiQuality.outlierFraction,
      ibiCv: ibiQuality.ibiCv,
      logReasons: [pulseDep.logReason, beatCount.logReason, ibiQuality.logReason]
    };
  }
  logReasons.push(ibiQuality.logReason);
  
  // B4: HR-HRV Coherence Gate
  const coherence = validateHRHRVCoherence(hrCandidate, hrvRmssdMs);
  if (!coherence.passed) {
    return {
      passed: false,
      suppressedReason: coherence.reason,
      pulseDependencyPassed: true,
      beatCountPassed: true,
      ibiQualityPassed: true,
      hrCoherencePassed: false,
      noSmoothingPassed: true,
      validBeats: beatStats.validBeats,
      minRequiredBeats: beatCount.minRequired,
      outlierFraction: ibiQuality.outlierFraction,
      ibiCv: ibiQuality.ibiCv,
      logReasons: [...logReasons, coherence.logReason]
    };
  }
  logReasons.push(coherence.logReason);
  
  // B5: No-Smoothing Law (if pipeline steps provided)
  let noSmoothingPassed = true;
  if (pipelineSteps.length > 0) {
    const smoothingCheck = validateHRVPipelineNoSmoothing(pipelineSteps);
    noSmoothingPassed = smoothingCheck.passed;
    logReasons.push(smoothingCheck.logReason);
    
    if (!noSmoothingPassed) {
      return {
        passed: false,
        suppressedReason: smoothingCheck.reason,
        pulseDependencyPassed: true,
        beatCountPassed: true,
        ibiQualityPassed: true,
        hrCoherencePassed: true,
        noSmoothingPassed: false,
        validBeats: beatStats.validBeats,
        minRequiredBeats: beatCount.minRequired,
        outlierFraction: ibiQuality.outlierFraction,
        ibiCv: ibiQuality.ibiCv,
        logReasons
      };
    }
  }
  
  // All gates passed
  console.log('✅ [HRV_GOVERNANCE] All gates passed:', {
    validBeats: beatStats.validBeats,
    outlierFraction: ibiQuality.outlierFraction.toFixed(2),
    ibiCv: ibiQuality.ibiCv.toFixed(2),
    hrHrvCoherent: true
  });
  
  return {
    passed: true,
    suppressedReason: null,
    pulseDependencyPassed: true,
    beatCountPassed: true,
    ibiQualityPassed: true,
    hrCoherencePassed: true,
    noSmoothingPassed: true,
    validBeats: beatStats.validBeats,
    minRequiredBeats: beatCount.minRequired,
    outlierFraction: ibiQuality.outlierFraction,
    ibiCv: ibiQuality.ibiCv,
    logReasons
  };
}

// =============================================================================
// System Law Statement
// =============================================================================

export const HR_HRV_SYSTEM_LAW = {
  id: 'spectrasense.hr_hrv.system_law',
  role: 'system' as const,
  statement: `
    Heart rate must be derived from proven cardiac pulse existence.
    HRV may only be computed from stable, high-quality inter-beat intervals.
    When pulse integrity is uncertain, suppression is mandatory.
  `.trim()
};
