/**
 * HR Post-Processing Correction Pipeline - EMERGENCY FIX
 * Orchestrates all correction modules for physiology-aware HR estimation
 * Addresses: Actual HR ≈ 79 bpm → VitalFusion ≈ 59 bpm issue
 * ALSO FIXES: HR doubling issue (actual 69 → estimated 119 bpm)
 * 
 * ARCHITECTURE: Single source of truth for HR
 * Position: After model inference → Before UI rendering → Before Digital Twin update
 */

import type { HRCorrectionResult } from '../types';
import type { 
  HRPostProcessingResult, 
  HRPostProcessingConfig, 
  HRCorrectionLog 
} from './types';

import { checkHRAuthorityLock, resetHRAuthorityLock, isHRLocked, getLockedHR } from './hrAuthorityLock';
import { resolveHarmonicHR } from './harmonicResolver';
import { scorePeakRegularity } from './peakRegularityScorer';
import { applyAgePriorCorrection, getAgeBandFromAge, inferRiskFlags } from './agePriorCorrector';
import { computeMultiWindowHR, resetTemporalState } from './temporalSmoothingFix';
import { applyConfidenceBoost, resetBoostSession } from './confidenceBoost';
import { unifyHR, resetUnificationState, setUnifiedHR, getUnifiedHR, setUnificationEnabled, isUnificationEnabled } from './hrUnifier';
import { recordABValidation } from './abValidation';
import { checkBaselinePlausibility, checkBaselinePlausibilitySync, getCachedBaseline, clearBaselineCache, preWarmBaselineCache, type BaselinePlausibilityResult } from './baselinePlausibility';

// Extended configuration with baseline check
export interface HRPostProcessingConfigExtended extends HRPostProcessingConfig {
  enableBaselinePlausibility?: boolean;
  userId?: string;
}

// Default configuration - ALL MODULES ENABLED for emergency fix
const DEFAULT_CONFIG: HRPostProcessingConfigExtended = {
  enableHarmonicResolution: true,
  enablePeakRegularity: true,
  enableAgePrior: true,
  enableTemporalFix: true,
  enableConfidenceBoost: true,
  enableBaselinePlausibility: true, // NEW: Enable baseline plausibility check
  shadowMode: false // Set to true for A/B validation
};

// Correction logs buffer for governance/audit
const correctionLogsBuffer: HRCorrectionLog[] = [];
const MAX_LOG_BUFFER_SIZE = 1000;

/**
 * Apply full HR post-processing correction pipeline
 */
export function applyHRPostProcessing(
  rawResult: HRCorrectionResult,
  config: Partial<HRPostProcessingConfigExtended> = {},
  userContext?: {
    age?: number;
    healthData?: any;
    userId?: string;
  }
): HRPostProcessingResult {
  const startTime = performance.now();
  const userId = userContext?.userId || config.userId;
  const effectiveConfig = { ...DEFAULT_CONFIG, ...config };
  const logs: HRCorrectionLog[] = [];
  const correctionsApplied: string[] = [];

  let currentHR = rawResult.finalEstimate.hr_corrected;
  let currentConfidence = rawResult.finalEstimate.confidence;

  // Starting HR
  const hrRaw = currentHR;

  // MODULE 0: HR AUTHORITY LOCK - CHECK FIRST
  // If raw HR has good signal quality, LOCK IT and skip all corrections
  const signalQuality = rawResult.fftEstimate.confidence;
  const snr = rawResult.fftEstimate.snr;
  const peakConfidence = rawResult.peakEstimate.confidence;
  
  const lockResult = checkHRAuthorityLock(hrRaw, signalQuality, snr, peakConfidence, logs);
  
  if (lockResult.is_locked) {
    // HR IS LOCKED - Return raw HR, skip ALL downstream corrections
    correctionsApplied.push('authority_lock');
    
    const processingTime = performance.now() - startTime;
    
    // Set unified HR to locked value
    setUnifiedHR(lockResult.hr_locked);
    
    return {
      hr_raw: hrRaw,
      hr_harmonic: hrRaw,
      hr_peak_corrected: hrRaw,
      hr_age_prior: hrRaw,
      hr_temporal: hrRaw,
      hr_final: Math.round(lockResult.hr_locked),
      confidence: lockResult.signal_quality,
      corrections_applied: correctionsApplied,
      logs,
      processing_time_ms: Math.round(processingTime * 100) / 100
    };
  }

  // MODULE 1: Harmonic Resolution (only if not locked)
  let hrHarmonic = currentHR;
  if (effectiveConfig.enableHarmonicResolution) {
    const harmonicResult = resolveHarmonicHR(
      currentHR,
      rawResult.fftEstimate,
      rawResult.peakEstimate
    );
    
    if (harmonicResult.correction_applied) {
      hrHarmonic = harmonicResult.hr_corrected;
      correctionsApplied.push('harmonic_resolution');
      
      logs.push({
        timestamp: Date.now(),
        hr_before: currentHR,
        hr_after: hrHarmonic,
        correction_module: 'harmonic_resolution',
        correction_reason: harmonicResult.reason,
        confidence_before: currentConfidence,
        confidence_after: currentConfidence,
        metadata: { selected_harmonic: harmonicResult.selected_harmonic }
      });
      
      currentHR = hrHarmonic;
    }
  }

  // MODULE 2: Peak Regularity Override
  let hrPeakCorrected = currentHR;
  if (effectiveConfig.enablePeakRegularity) {
    const peakResult = scorePeakRegularity(
      rawResult.rawWaveform,
      currentHR,
      rawResult.fftEstimate.confidence
    );
    
    if (peakResult.override_applied) {
      hrPeakCorrected = peakResult.hr_corrected;
      correctionsApplied.push('peak_regularity');
      
      logs.push({
        timestamp: Date.now(),
        hr_before: currentHR,
        hr_after: hrPeakCorrected,
        correction_module: 'peak_regularity',
        correction_reason: `Time-domain override (score: ${peakResult.time_domain_score.toFixed(2)} > ${peakResult.freq_domain_score.toFixed(2)})`,
        confidence_before: currentConfidence,
        confidence_after: peakResult.time_domain_score,
        metadata: {
          periodicity_score: peakResult.periodicity_score,
          upstroke_sharpness: peakResult.upstroke_sharpness
        }
      });
      
      currentHR = hrPeakCorrected;
      currentConfidence = peakResult.time_domain_score;
    }
  }

  // MODULE 3: Age & Risk Prior
  let hrAgePrior = currentHR;
  if (effectiveConfig.enableAgePrior) {
    const ageBand = userContext?.age 
      ? getAgeBandFromAge(userContext.age) 
      : effectiveConfig.ageBand;
    
    const riskFlags = userContext?.healthData 
      ? inferRiskFlags(userContext.healthData)
      : effectiveConfig.riskFlags;

    const ageResult = applyAgePriorCorrection(
      currentHR,
      currentConfidence,
      ageBand,
      riskFlags
    );
    
    if (ageResult.correction_magnitude > 1) {
      hrAgePrior = ageResult.hr_corrected;
      correctionsApplied.push('age_prior');
      
      logs.push({
        timestamp: Date.now(),
        hr_before: currentHR,
        hr_after: hrAgePrior,
        correction_module: 'age_prior',
        correction_reason: `Bayesian prior (age: ${ageResult.age_band}, α: ${ageResult.alpha_weight})`,
        confidence_before: currentConfidence,
        confidence_after: currentConfidence,
        metadata: {
          hr_prior: ageResult.hr_prior,
          risk_flags: ageResult.risk_flags
        }
      });
      
      currentHR = hrAgePrior;
    }
  }

  // MODULE 4: Temporal Multi-Window
  let hrTemporal = currentHR;
  if (effectiveConfig.enableTemporalFix) {
    const temporalResult = computeMultiWindowHR(rawResult.rawWaveform);
    
    if (temporalResult.hr_final > 0 && temporalResult.window_variance < 50) {
      // Only apply if variance is low (windows agree)
      const hrDiff = Math.abs(temporalResult.hr_final - currentHR);
      
      if (hrDiff > 3) {
        hrTemporal = temporalResult.hr_final;
        correctionsApplied.push('temporal_multiwindow');
        
        logs.push({
          timestamp: Date.now(),
          hr_before: currentHR,
          hr_after: hrTemporal,
          correction_module: 'temporal_multiwindow',
          correction_reason: `Multi-window fusion (6s: ${temporalResult.hr_6s}, 8s: ${temporalResult.hr_8s}, 12s: ${temporalResult.hr_12s})`,
          confidence_before: currentConfidence,
          confidence_after: currentConfidence,
          metadata: {
            hr_6s: temporalResult.hr_6s,
            hr_8s: temporalResult.hr_8s,
            hr_12s: temporalResult.hr_12s,
            variance: temporalResult.window_variance
          }
        });
        
        currentHR = hrTemporal;
      }
    }
  }

  // MODULE 5: Confidence Boost
  let hrFinal = currentHR;
  if (effectiveConfig.enableConfidenceBoost) {
    // Extract quality metrics
    const signalQuality = rawResult.fftEstimate.snr > 10 ? 0.9 : 
                          rawResult.fftEstimate.snr > 5 ? 0.7 : 0.5;
    const motionScore = rawResult.diagnostics.motionArtifacts ? 0.5 : 0.1;
    const peakRegularity = rawResult.peakEstimate.confidence;

    const boostResult = applyConfidenceBoost(
      currentHR,
      signalQuality,
      motionScore,
      peakRegularity,
      logs
    );
    
    if (boostResult.boost_applied) {
      hrFinal = boostResult.hr_boosted;
      correctionsApplied.push('emergency_floor');
      currentHR = hrFinal;
    }
  }

  // MODULE 5B: Baseline Plausibility Check (EMERGENCY FIX for HR doubling)
  // This catches 2nd harmonic issues like 69 → 119 bpm
  // FIXED: Now actually APPLIES the corrected HR instead of discarding the async result
  if (effectiveConfig.enableBaselinePlausibility !== false) {
    // Use sync version with cached baseline for immediate correction
    const cachedBaseline = getCachedBaseline();
    if (cachedBaseline.baseline !== null) {
      const baselineResult = checkBaselinePlausibilitySync(
        currentHR, 
        cachedBaseline.baseline, 
        cachedBaseline.source || 'population'
      );
      
      if (baselineResult.wasHarmonic) {
        const hrBefore = currentHR;
        currentHR = baselineResult.correctedHR;
        correctionsApplied.push('baseline_plausibility');
        
        logs.push({
          timestamp: Date.now(),
          hr_before: hrBefore,
          hr_after: currentHR,
          correction_module: 'baseline_plausibility',
          correction_reason: baselineResult.reason || 'Baseline harmonic correction',
          confidence_before: currentConfidence,
          confidence_after: currentConfidence * 1.1,
          metadata: { 
            baselineSource: cachedBaseline.source,
            correction_type: 'harmonic_correction',
            userBaseline: cachedBaseline.baseline
          }
        });
        
        console.log(`✅ Baseline Plausibility APPLIED: ${hrBefore} → ${currentHR} bpm (${cachedBaseline.source} baseline: ${cachedBaseline.baseline})`);
      }
    } else if (userId) {
      // Pre-warm cache for next call (async, result applied on next frame)
      checkBaselinePlausibility(currentHR, userId, logs).then(result => {
        if (result.corrected) {
          console.log(`🔄 Baseline Plausibility CACHED: ${result.hr_original} → ${result.hr_corrected} (will apply on next frame)`);
        }
      }).catch(err => {
        console.warn('Baseline plausibility check failed:', err);
      });
    }
  }

  // MODULE 6: Cross-Module HR Unification
  const unificationResult = unifyHR(currentHR, null, logs);
  hrFinal = unificationResult.hr_display;
  setUnifiedHR(hrFinal);
  
  if (unificationResult.unified) {
    correctionsApplied.push('hr_unified');
  }

  // If shadow mode, return original HR but log corrections
  if (effectiveConfig.shadowMode) {
    hrFinal = hrRaw;
    correctionsApplied.push('shadow_mode_active');
  }

  // Record A/B validation for shadow comparison
  const ageBand = userContext?.age 
    ? getAgeBandFromAge(userContext.age) 
    : effectiveConfig.ageBand;
  
  recordABValidation(hrRaw, Math.round(hrFinal), {
    age_band: ageBand
  });

  // Store logs for governance
  storeCorrectionLogs(logs);

  const processingTime = performance.now() - startTime;

  return {
    hr_raw: hrRaw,
    hr_harmonic: hrHarmonic,
    hr_peak_corrected: hrPeakCorrected,
    hr_age_prior: hrAgePrior,
    hr_temporal: hrTemporal,
    hr_final: Math.round(hrFinal),
    confidence: currentConfidence,
    corrections_applied: correctionsApplied,
    logs,
    processing_time_ms: Math.round(processingTime * 100) / 100
  };
}

/**
 * Store correction logs for governance/audit
 */
function storeCorrectionLogs(logs: HRCorrectionLog[]): void {
  correctionLogsBuffer.push(...logs);
  
  // Trim buffer if too large
  while (correctionLogsBuffer.length > MAX_LOG_BUFFER_SIZE) {
    correctionLogsBuffer.shift();
  }
}

/**
 * Get correction logs for governance panel
 */
export function getCorrectionLogs(): HRCorrectionLog[] {
  return [...correctionLogsBuffer];
}

/**
 * Get correction statistics for governance
 */
export function getCorrectionStats(): {
  totalCorrections: number;
  byModule: Record<string, number>;
  averageCorrectionMagnitude: number;
  boostRate: number;
} {
  const byModule: Record<string, number> = {};
  let totalMagnitude = 0;
  let boostCount = 0;

  for (const log of correctionLogsBuffer) {
    byModule[log.correction_module] = (byModule[log.correction_module] || 0) + 1;
    totalMagnitude += Math.abs(log.hr_after - log.hr_before);
    
    if (log.correction_module === 'confidence_boost') {
      boostCount++;
    }
  }

  return {
    totalCorrections: correctionLogsBuffer.length,
    byModule,
    averageCorrectionMagnitude: correctionLogsBuffer.length > 0 
      ? Math.round(totalMagnitude / correctionLogsBuffer.length * 10) / 10 
      : 0,
    boostRate: correctionLogsBuffer.length > 0 
      ? Math.round(boostCount / correctionLogsBuffer.length * 100) / 100 
      : 0
  };
}

/**
 * Clear correction logs
 */
export function clearCorrectionLogs(): void {
  correctionLogsBuffer.length = 0;
}

/**
 * Reset all post-processing state (call at start of new scan)
 */
export function resetPostProcessingState(): void {
  resetTemporalState();
  resetBoostSession();
  resetUnificationState();
  resetHRAuthorityLock();
  clearBaselineCache(); // Clear baseline cache on reset
}

/**
 * Pre-warm baseline cache before scan starts
 * CRITICAL: Fixes 119 bpm issue by ensuring baseline is loaded before first frame
 */
export async function warmupBaselineCache(userId?: string): Promise<void> {
  if (userId) {
    await preWarmBaselineCache(userId);
  }
}

/**
 * Enable/disable all HR corrections (rollback switch)
 */
export function setHRCorrectionEnabled(enabled: boolean): void {
  setUnificationEnabled(enabled);
}

/**
 * Check if HR correction is enabled
 */
export function isHRCorrectionEnabled(): boolean {
  return isUnificationEnabled();
}

/**
 * Get unified HR for cross-module sync (AI Biomarkers uses this)
 */
export { getUnifiedHR, setUnifiedHR } from './hrUnifier';

// Re-export types
export type { 
  HRPostProcessingResult, 
  HRPostProcessingConfig, 
  HRCorrectionLog 
} from './types';

export { 
  recordABValidation, 
  getABValidationStats, 
  getABValidationResults,
  clearABValidation,
  type ABValidationResult,
  type ABValidationStats
} from './abValidation';

// v6.5.0: Export clearBaselineCache for external use (fixes 93 BPM stuck issue)
export { clearBaselineCache } from './baselinePlausibility';
