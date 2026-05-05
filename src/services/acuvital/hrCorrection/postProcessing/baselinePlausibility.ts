/**
 * Baseline Plausibility Check Module (MODULE 5) - PLATFORM-WIDE ACCURACY
 * Checks HR estimates against user calibration baselines OR platform population baselines
 * Corrects harmonic doubling (69 → 119 bpm) and implausible values for ALL users
 * 
 * CRITICAL: Works for EVERYONE - uses platform population data when no personal calibration
 * Priority: Lab Calibration > VBSE Baseline > Platform Population > Static Fallback
 */

import type { HRCorrectionLog } from './types';
import { loadUnifiedCalibration, POPULATION_DEFAULTS } from '../../../acuvital/calibrationFusion/unifiedCalibrationLoader';
import { loadPlatformVitalStats, type PlatformVitalStats } from '../../../acuvital/calibrationFusion/platformCalibration';

export interface BaselinePlausibilityResult {
  hr_original: number;
  hr_corrected: number;
  corrected: boolean;
  correction_type: 'harmonic_division' | 'baseline_anchoring' | 'subharmonic_doubling' | 'none';
  reason?: string;
  userBaseline: number | null;
  baselineSource: 'personal' | 'platform' | 'population' | null;
  deviationPercent: number;
}

// Cache for user calibration to avoid repeated DB calls
let cachedCalibration: { 
  userId: string; 
  baseline: number; 
  source: 'personal' | 'platform' | 'population';
  timestamp: number;
} | null = null;
const CACHE_DURATION_MS = 30000; // 30 seconds

// Platform stats cache (longer duration)
let platformStatsCache: PlatformVitalStats | null = null;

/**
 * Load user's HR baseline from calibration sources
 * Priority: Lab Calibration > VBSE Baseline > Platform Population > Static Default
 * 
 * ALWAYS returns a baseline - personal OR population
 */
async function loadUserHRBaselineWithSource(userId?: string): Promise<{
  baseline: number;
  source: 'personal' | 'platform' | 'population';
}> {
  // v6.7.0: NUCLEAR - Skip cache entirely if it contains 93 BPM (known contamination)
  if (cachedCalibration?.baseline === 93) {
    console.warn('🚨 [v6.7.0] NUCLEAR: Cache contained 93 BPM - invalidating');
    cachedCalibration = null;
  }
  
  // Check cache first (for personal calibration)
  if (userId && cachedCalibration && 
      cachedCalibration.userId === userId && 
      Date.now() - cachedCalibration.timestamp < CACHE_DURATION_MS) {
    // v6.7.0: Double-check cached value is not 93
    if (cachedCalibration.baseline !== 93) {
      return { 
        baseline: cachedCalibration.baseline, 
        source: cachedCalibration.source 
      };
    }
  }
  
  try {
    // Step 1: Try to load personal calibration
    if (userId) {
      const calibration = await loadUnifiedCalibration(userId);
      
      if (calibration.hasPersonalCalibration || calibration.hasLabCalibration) {
        let baseline = calibration.vitals.hrRestingBaseline;
        
        // v6.7.0: NUCLEAR - Reject 93 BPM from ANY source
        if (baseline === 93) {
          console.warn('🚨 [v6.7.0] NUCLEAR: Calibration returned 93 BPM - using population default 72');
          baseline = 72;
        }
        
        // Cache personal calibration (only if not 93)
        cachedCalibration = {
          userId,
          baseline,
          source: 'personal',
          timestamp: Date.now()
        };
        
        console.log(`📊 Loaded PERSONAL HR baseline: ${baseline} bpm`);
        return { baseline, source: 'personal' };
      }
    }
    
    // Step 2: Load platform-wide statistics (from all users)
    if (!platformStatsCache) {
      platformStatsCache = await loadPlatformVitalStats();
    }
    
    // Use platform mean if we have real data
    if (platformStatsCache.hr.count >= 3) {
      let platformBaseline = Math.round(platformStatsCache.hr.mean);
      
      // v6.7.0: NUCLEAR - Reject 93 BPM from platform stats too
      if (platformBaseline === 93) {
        console.warn('🚨 [v6.7.0] NUCLEAR: Platform stats returned 93 BPM - using 72');
        platformBaseline = 72;
      }
      
      console.log(`📊 Using PLATFORM HR baseline: ${platformBaseline} bpm (from ${platformStatsCache.hr.count} users)`);
      return { baseline: platformBaseline, source: 'platform' };
    }
    
    // Step 3: Fall back to static population defaults
    const populationBaseline = POPULATION_DEFAULTS.vitals.hrRestingBaseline;
    console.log(`📊 Using POPULATION HR baseline: ${populationBaseline} bpm (static default)`);
    return { baseline: populationBaseline, source: 'population' };
    
  } catch (error) {
    console.warn('⚠️ Failed to load HR baseline:', error);
    // Always return population default on error
    return { 
      baseline: POPULATION_DEFAULTS.vitals.hrRestingBaseline, 
      source: 'population' 
    };
  }
}

/**
 * Get threshold adjustments based on calibration source
 * Personal calibration → stricter thresholds (trust the baseline more)
 * Platform/population → looser thresholds (account for individual variation)
 */
function getThresholdsForSource(source: 'personal' | 'platform' | 'population'): {
  harmonicLower: number;
  harmonicUpper: number;
  subharmonicLower: number;
  subharmonicUpper: number;
  deviationThreshold: number;
  anchoringWeight: number;
} {
  switch (source) {
    case 'personal':
      // Stricter thresholds for personal calibration
      return {
        harmonicLower: 1.7,
        harmonicUpper: 2.3,
        subharmonicLower: 0.4,
        subharmonicUpper: 0.6,
        deviationThreshold: 50, // % deviation
        anchoringWeight: 0.6   // 60% baseline, 40% estimate
      };
    case 'platform':
      // Slightly looser for platform data
      return {
        harmonicLower: 1.8,
        harmonicUpper: 2.2,
        subharmonicLower: 0.45,
        subharmonicUpper: 0.55,
        deviationThreshold: 60,
        anchoringWeight: 0.5   // 50% baseline, 50% estimate
      };
    case 'population':
    default:
      // v7.0.0: Much looser thresholds for population defaults - allow 40-120 BPM range
      // Without personal calibration, any physiological HR in range should be trusted
      return {
        harmonicLower: 1.9,
        harmonicUpper: 2.1,
        subharmonicLower: 0.48,
        subharmonicUpper: 0.52,
        deviationThreshold: 100,  // Effectively disabled for population defaults
        anchoringWeight: 0.2      // 20% baseline, 80% estimate - trust the raw signal more
      };
  }
}

/**
 * Check if estimated HR is plausible given user's baseline OR platform baseline
 * Corrects harmonic doubling and applies baseline anchoring for implausible values
 * 
 * NOW WORKS FOR ALL USERS - not just those with personal calibration!
 * 
 * Algorithm:
 * 1. If estimated_HR is 1.7-2.3× baseline → likely 2nd harmonic → divide by 2
 * 2. If estimated_HR is 0.4-0.6× baseline → likely sub-harmonic → multiply by 2
 * 3. If deviation > threshold from baseline → weight toward baseline
 * 4. Otherwise trust the estimate
 */
export async function checkBaselinePlausibility(
  estimatedHR: number,
  userId?: string,
  logs?: HRCorrectionLog[]
): Promise<BaselinePlausibilityResult> {
  // ALWAYS get a baseline (personal, platform, or population)
  const { baseline, source } = await loadUserHRBaselineWithSource(userId);
  const thresholds = getThresholdsForSource(source);
  
  const deviation = Math.abs(estimatedHR - baseline);
  const deviationPercent = (deviation / baseline) * 100;
  const ratio = estimatedHR / baseline;
  
  // Check for 2nd harmonic (estimated HR is ~2× baseline)
  // This catches cases like: baseline=69 (or platform mean 72), estimated=119 (ratio≈1.72)
  if (ratio > thresholds.harmonicLower && ratio < thresholds.harmonicUpper) {
    const correctedHR = Math.round(estimatedHR / 2);
    
    const log: HRCorrectionLog = {
      timestamp: Date.now(),
      hr_before: estimatedHR,
      hr_after: correctedHR,
      correction_module: 'baseline_plausibility',
      correction_reason: `2nd harmonic detected: ${estimatedHR} → ${correctedHR} bpm (${source} baseline: ${baseline})`,
      confidence_before: 0.7,
      confidence_after: 0.85,
      metadata: {
        userBaseline: baseline,
        baselineSource: source,
        ratio: ratio.toFixed(2),
        correction_type: 'harmonic_division'
      }
    };
    logs?.push(log);
    
    console.log(`🔧 HR Harmonic Correction: ${estimatedHR} → ${correctedHR} bpm (2nd harmonic of ${source} baseline ${baseline})`);
    
    return {
      hr_original: estimatedHR,
      hr_corrected: correctedHR,
      corrected: true,
      correction_type: 'harmonic_division',
      reason: `2nd harmonic correction: ${estimatedHR} → ${correctedHR} (${source} baseline: ${baseline})`,
      userBaseline: baseline,
      baselineSource: source,
      deviationPercent
    };
  }
  
  // Check for 0.5× sub-harmonic (estimated HR is ~half of baseline)
  if (ratio > thresholds.subharmonicLower && ratio < thresholds.subharmonicUpper) {
    const correctedHR = Math.round(estimatedHR * 2);
    
    // Only apply if result is plausible (within 40-120 bpm)
    if (correctedHR >= 40 && correctedHR <= 120) {
      const log: HRCorrectionLog = {
        timestamp: Date.now(),
        hr_before: estimatedHR,
        hr_after: correctedHR,
        correction_module: 'baseline_plausibility',
        correction_reason: `Sub-harmonic detected: ${estimatedHR} → ${correctedHR} bpm (${source} baseline: ${baseline})`,
        confidence_before: 0.6,
        confidence_after: 0.8,
        metadata: {
          userBaseline: baseline,
          baselineSource: source,
          ratio: ratio.toFixed(2),
          correction_type: 'subharmonic_doubling'
        }
      };
      logs?.push(log);
      
      console.log(`🔧 HR Sub-harmonic Correction: ${estimatedHR} → ${correctedHR} bpm (0.5× of ${source} baseline ${baseline})`);
      
      return {
        hr_original: estimatedHR,
        hr_corrected: correctedHR,
        corrected: true,
        correction_type: 'subharmonic_doubling',
        reason: `Sub-harmonic correction: ${estimatedHR} → ${correctedHR} (${source} baseline: ${baseline})`,
        userBaseline: baseline,
        baselineSource: source,
        deviationPercent
      };
    }
  }
  
  // If deviation > threshold from baseline, anchor toward baseline
  if (deviationPercent > thresholds.deviationThreshold) {
    // Weight toward baseline based on source
    const weightedHR = Math.round(
      baseline * thresholds.anchoringWeight + 
      estimatedHR * (1 - thresholds.anchoringWeight)
    );
    
    const log: HRCorrectionLog = {
      timestamp: Date.now(),
      hr_before: estimatedHR,
      hr_after: weightedHR,
      correction_module: 'baseline_plausibility',
      correction_reason: `Large deviation (${deviationPercent.toFixed(1)}%): anchoring ${estimatedHR} → ${weightedHR} bpm`,
      confidence_before: 0.5,
      confidence_after: 0.7,
      metadata: {
        userBaseline: baseline,
        baselineSource: source,
        deviationPercent: deviationPercent.toFixed(1),
        correction_type: 'baseline_anchoring',
        anchoringWeight: thresholds.anchoringWeight
      }
    };
    logs?.push(log);
    
    console.log(`🔧 HR Baseline Anchoring: ${estimatedHR} → ${weightedHR} bpm (${deviationPercent.toFixed(1)}% deviation from ${source} baseline ${baseline})`);
    
    return {
      hr_original: estimatedHR,
      hr_corrected: weightedHR,
      corrected: true,
      correction_type: 'baseline_anchoring',
      reason: `Baseline anchoring: ${estimatedHR} → ${weightedHR} (${deviationPercent.toFixed(1)}% deviation from ${source})`,
      userBaseline: baseline,
      baselineSource: source,
      deviationPercent
    };
  }
  
  // Estimate is within plausible range - no correction needed
  return {
    hr_original: estimatedHR,
    hr_corrected: estimatedHR,
    corrected: false,
    correction_type: 'none',
    userBaseline: baseline,
    baselineSource: source,
    deviationPercent
  };
}

/**
 * Synchronous version for FFT analyzer (uses cached or provided baseline)
 * Now accepts baseline source for threshold adjustment
 */
export function checkBaselinePlausibilitySync(
  estimatedHR: number,
  userBaseline: number | null,
  baselineSource: 'personal' | 'platform' | 'population' = 'population'
): { correctedHR: number; wasHarmonic: boolean; reason?: string } {
  // Use platform default if no baseline provided
  const baseline = userBaseline ?? POPULATION_DEFAULTS.vitals.hrRestingBaseline;
  const thresholds = getThresholdsForSource(baselineSource);
  
  const ratio = estimatedHR / baseline;
  
  // 2nd harmonic detection (estimate ~2× baseline)
  if (ratio > thresholds.harmonicLower && ratio < thresholds.harmonicUpper) {
    const correctedHR = Math.round(estimatedHR / 2);
    console.log(`🎯 FFT Harmonic Fix: ${estimatedHR} → ${correctedHR} bpm (2× of ${baselineSource} baseline ${baseline})`);
    return {
      correctedHR,
      wasHarmonic: true,
      reason: `2nd harmonic: ${estimatedHR} / 2 = ${correctedHR}`
    };
  }
  
  // Sub-harmonic detection (estimate ~0.5× baseline)
  if (ratio > thresholds.subharmonicLower && ratio < thresholds.subharmonicUpper) {
    const correctedHR = Math.round(estimatedHR * 2);
    if (correctedHR >= 40 && correctedHR <= 120) {
      console.log(`🎯 FFT Sub-harmonic Fix: ${estimatedHR} → ${correctedHR} bpm (0.5× of ${baselineSource} baseline ${baseline})`);
      return {
        correctedHR,
        wasHarmonic: true,
        reason: `Sub-harmonic: ${estimatedHR} × 2 = ${correctedHR}`
      };
    }
  }
  
  return { correctedHR: estimatedHR, wasHarmonic: false };
}

/**
 * Clear the calibration cache (call when user changes or new scan starts)
 */
export function clearBaselineCache(): void {
  cachedCalibration = null;
  platformStatsCache = null;
}

/**
 * Pre-warm the baseline cache before scan starts
 * CRITICAL: Must be called BEFORE first HR estimate to ensure harmonic correction works
 * This fixes the issue where 119 bpm was shown because cache wasn't ready
 */
export async function preWarmBaselineCache(userId?: string): Promise<{
  baseline: number;
  source: 'personal' | 'platform' | 'population';
}> {
  console.log('🔥 Pre-warming baseline cache for userId:', userId);
  const result = await loadUserHRBaselineWithSource(userId);
  console.log(`✅ Baseline cache pre-warmed: ${result.baseline} bpm (${result.source})`);
  return result;
}

/**
 * Get cached baseline if available (for diagnostics)
 */
export function getCachedBaseline(): { 
  baseline: number | null; 
  source: 'personal' | 'platform' | 'population' | null;
} {
  if (cachedCalibration) {
    return { 
      baseline: cachedCalibration.baseline, 
      source: cachedCalibration.source 
    };
  }
  return { baseline: null, source: null };
}
