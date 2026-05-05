/**
 * Principle #4: Population Stratification (MANDATORY)
 * 
 * Stratify samples by optical density proxy, lighting band, and age band.
 * Each stratum maintains independent calibration parameters.
 * NEVER compute global R² across mixed populations.
 */

import type {
  StratificationKey,
  StratificationResult,
  StratumCalibration,
  StratificationConfig,
  OpticalDensityBand,
  LightingBand,
  AgeBand
} from '@/types/clinicalResponsibility';

// Default stratification thresholds
export const DEFAULT_STRATIFICATION_CONFIG: StratificationConfig = {
  opticalDensityThresholds: { lightMax: 30, darkMin: 70 }, // 0-100 scale
  lightingThresholds: { lowMax: 200, highMin: 800 }, // lux
  ageThreshold: 40,
  minSamplesPerStratum: 30
};

// In-memory stratum calibrations (in production, persisted to database)
const stratumCalibrations: Map<string, StratumCalibration> = new Map();

/**
 * Generate a unique key string for a stratum
 */
function stratumKeyToString(key: StratificationKey): string {
  return `${key.opticalDensity}_${key.lighting}_${key.age}`;
}

/**
 * Determine optical density band from proxy value (0-100)
 */
function determineOpticalDensityBand(
  proxy: number, 
  thresholds: StratificationConfig['opticalDensityThresholds']
): OpticalDensityBand {
  if (proxy <= thresholds.lightMax) return 'light';
  if (proxy >= thresholds.darkMin) return 'dark';
  return 'medium';
}

/**
 * Determine lighting band from lux value
 */
function determineLightingBand(
  lux: number,
  thresholds: StratificationConfig['lightingThresholds']
): LightingBand {
  if (lux <= thresholds.lowMax) return 'low';
  if (lux >= thresholds.highMin) return 'high';
  return 'medium';
}

/**
 * Determine age band
 */
function determineAgeBand(age: number, threshold: number): AgeBand {
  return age < threshold ? 'under40' : 'over40';
}

/**
 * Main stratification function
 * 
 * Assigns a sample to the appropriate stratum and retrieves/creates calibration
 */
export function stratifySample(
  opticalDensityProxy: number,
  ambientLux: number,
  age: number,
  config: StratificationConfig = DEFAULT_STRATIFICATION_CONFIG
): StratificationResult {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Population stratification started`);
  auditLog.push(`[${timestamp}] Input: OD=${opticalDensityProxy}, Lux=${ambientLux}, Age=${age}`);
  
  // Determine stratum assignment
  const opticalDensity = determineOpticalDensityBand(opticalDensityProxy, config.opticalDensityThresholds);
  const lighting = determineLightingBand(ambientLux, config.lightingThresholds);
  const ageBand = determineAgeBand(age, config.ageThreshold);
  
  const stratumKey: StratificationKey = {
    opticalDensity,
    lighting,
    age: ageBand
  };
  
  auditLog.push(`[${timestamp}] Assigned stratum: OD=${opticalDensity}, Lighting=${lighting}, Age=${ageBand}`);
  
  // Get or create stratum calibration
  const keyString = stratumKeyToString(stratumKey);
  let calibration = stratumCalibrations.get(keyString);
  let isNewStratum = false;
  
  if (!calibration) {
    isNewStratum = true;
    calibration = {
      key: stratumKey,
      sampleCount: 0,
      calibrationParameters: {},
      lastUpdated: new Date(),
      validationMetrics: {
        withinStratumR2: null, // Will be computed when sufficient samples
        mae: 0,
        mape: 0
      }
    };
    stratumCalibrations.set(keyString, calibration);
    auditLog.push(`[${timestamp}] Created NEW stratum calibration profile`);
  } else {
    auditLog.push(`[${timestamp}] Using existing stratum calibration (n=${calibration.sampleCount})`);
  }
  
  // Increment sample count
  calibration.sampleCount++;
  calibration.lastUpdated = new Date();
  
  // Check if stratum has sufficient samples
  const hasSufficientSamples = calibration.sampleCount >= config.minSamplesPerStratum;
  if (!hasSufficientSamples) {
    auditLog.push(`[${timestamp}] WARNING: Stratum has insufficient samples (${calibration.sampleCount}/${config.minSamplesPerStratum})`);
  }
  
  // CRITICAL: Global R² is ALWAYS suppressed
  auditLog.push(`[${timestamp}] Global R² SUPPRESSED - only within-stratum metrics are valid`);
  
  auditLog.push(`[${timestamp}] Population stratification completed`);
  
  return {
    assignedStratum: stratumKey,
    calibration: hasSufficientSamples ? calibration : null,
    isNewStratum,
    globalR2Suppressed: true, // ALWAYS TRUE - never compute global R²
    stratumMetrics: {
      sampleCount: calibration.sampleCount,
      minRequired: config.minSamplesPerStratum,
      sufficiency: hasSufficientSamples ? 1 : calibration.sampleCount / config.minSamplesPerStratum
    },
    auditLog
  };
}

/**
 * Update calibration parameters for a stratum
 */
export function updateStratumCalibration(
  stratumKey: StratificationKey,
  parameters: Record<string, number>,
  metrics: { mae: number; mape: number; r2?: number }
): void {
  const keyString = stratumKeyToString(stratumKey);
  const calibration = stratumCalibrations.get(keyString);
  
  if (calibration) {
    calibration.calibrationParameters = { ...calibration.calibrationParameters, ...parameters };
    calibration.validationMetrics = {
      withinStratumR2: metrics.r2 ?? null,
      mae: metrics.mae,
      mape: metrics.mape
    };
    calibration.lastUpdated = new Date();
  }
}

/**
 * Get calibration for a specific stratum
 */
export function getStratumCalibration(stratumKey: StratificationKey): StratumCalibration | null {
  const keyString = stratumKeyToString(stratumKey);
  return stratumCalibrations.get(keyString) || null;
}

/**
 * Get all strata with their sample counts
 */
export function getAllStrata(): Array<{ key: StratificationKey; sampleCount: number }> {
  const result: Array<{ key: StratificationKey; sampleCount: number }> = [];
  
  stratumCalibrations.forEach((calibration) => {
    result.push({
      key: calibration.key,
      sampleCount: calibration.sampleCount
    });
  });
  
  return result;
}

/**
 * Get stratum distribution summary
 */
export function getStratumDistribution(): Record<string, number> {
  const distribution: Record<string, number> = {};
  
  stratumCalibrations.forEach((calibration, key) => {
    distribution[key] = calibration.sampleCount;
  });
  
  return distribution;
}

/**
 * Check if global R² would be valid (ALWAYS returns false - by design)
 */
export function isGlobalR2Valid(): { valid: false; reason: string } {
  return {
    valid: false,
    reason: 'Global R² is NEVER valid - population stratification requires within-stratum metrics only'
  };
}

/**
 * Clear all stratification data (for testing)
 */
export function clearStratificationData(): void {
  stratumCalibrations.clear();
}
