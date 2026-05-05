/**
 * AcuVital One - Latent Stress Load Index (LSLI)
 * 
 * Composite index derived from HR drift, HRV suppression,
 * respiratory irregularity, and facial strain indicators.
 * 
 * SAFETY:
 * - LSLI must NOT label stress or anxiety clinically
 * - Only contextualizes EBRA
 * - Informs metabolic and neuro risk weighting
 */

import type { TechniqueInput, LSLIResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Stress load thresholds
const LOW_STRESS_THRESHOLD = 0.3;
const HIGH_STRESS_THRESHOLD = 0.7;

// Component weights in composite index
const WEIGHTS = {
  hrDrift: 0.30,
  hrvSuppression: 0.30,
  rrIrregularity: 0.25,
  facialStrain: 0.15,
};

// Modifier bounds
const MAX_CONFIDENCE_PENALTY = -0.12;
const MAX_EBRA_CONTEXT = 0.30;
const MAX_METABOLIC_WEIGHT = 0.15;
const MAX_NEURO_WEIGHT = 0.15;

/**
 * Compute Latent Stress Load Index
 * 
 * Aggregates multiple stress indicators into a composite index.
 */
export async function computeLSLI(input: TechniqueInput): Promise<LSLIResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    const components: { name: string; value: number; weight: number }[] = [];

    // 1. HR Drift (deviation from rolling baseline)
    if (typeof input.hrDrift === 'number') {
      // Normalize HR drift to 0-1 (assume max drift is 20 bpm)
      const normalizedDrift = Math.min(1, Math.abs(input.hrDrift) / 20);
      components.push({ name: 'hrDrift', value: normalizedDrift, weight: WEIGHTS.hrDrift });
      inputsUsed.push('hrDrift');
    }

    // 2. HRV Suppression (low RMSSD indicates stress)
    if (typeof input.rmssd === 'number') {
      // Normalize RMSSD suppression (lower RMSSD = higher stress)
      // Normal RMSSD is 20-50ms, suppressed is <20ms
      const suppressionScore = Math.max(0, 1 - (input.rmssd / 40));
      components.push({ name: 'hrvSuppression', value: suppressionScore, weight: WEIGHTS.hrvSuppression });
      inputsUsed.push('rmssd');
    }

    // 3. Respiratory Irregularity (RR coefficient of variation)
    if (typeof input.rrCV === 'number') {
      // Higher CV = more irregular = higher stress
      const irregularityScore = Math.min(1, input.rrCV / 0.3);
      components.push({ name: 'rrIrregularity', value: irregularityScore, weight: WEIGHTS.rrIrregularity });
      inputsUsed.push('rrCV');
    }

    // 4. Facial Strain (tension score)
    if (typeof input.facialStrain === 'number') {
      // Already 0-1 normalized
      const strainScore = Math.min(1, Math.max(0, input.facialStrain));
      components.push({ name: 'facialStrain', value: strainScore, weight: WEIGHTS.facialStrain });
      inputsUsed.push('facialStrain');
    }

    // Fallback: derive from available signals if primary inputs missing
    if (components.length < 2) {
      // Try to derive from normalized OD
      if (input.normalizedOD?.G?.length) {
        const derivedMetrics = deriveStressMetricsFromOD(input.normalizedOD.G);
        
        if (typeof input.hrDrift !== 'number') {
          components.push({ 
            name: 'hrDrift', 
            value: derivedMetrics.hrVariability, 
            weight: WEIGHTS.hrDrift 
          });
          inputsUsed.push('normalizedOD.G (derived)');
        }
        
        if (typeof input.rmssd !== 'number') {
          components.push({ 
            name: 'hrvSuppression', 
            value: derivedMetrics.hrvSuppression, 
            weight: WEIGHTS.hrvSuppression 
          });
        }
      }
    }

    if (components.length === 0) {
      return createFailedResult('LSLI', 'No stress indicators available') as LSLIResult;
    }

    // Compute weighted stress load index
    let weightedSum = 0;
    let totalWeight = 0;

    components.forEach(c => {
      weightedSum += c.value * c.weight;
      totalWeight += c.weight;
    });

    const stressLoadIndex = totalWeight > 0 ? weightedSum / totalWeight : 0;

    // Determine directional trend (would need historical data in production)
    // For now, derive from signal dynamics
    const directionalTrend = determineTrend(components);

    // Calculate modifiers
    const modifiers = calculateModifiers(stressLoadIndex, directionalTrend);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'LSLI',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        stressLoadIndex,
        directionalTrend,
      },
    };
  } catch (error) {
    console.error('[LSLI] Computation error:', error);
    return createFailedResult('LSLI', error instanceof Error ? error.message : 'Unknown error') as LSLIResult;
  }
}

/**
 * Derive stress metrics from normalized OD signal when primary inputs unavailable
 */
function deriveStressMetricsFromOD(signal: number[]): { hrVariability: number; hrvSuppression: number } {
  if (signal.length < 60) {
    return { hrVariability: 0.5, hrvSuppression: 0.5 };
  }

  // Compute overall variability as proxy for HR drift
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
  const cv = Math.sqrt(variance) / (Math.abs(mean) + 0.001);
  
  // High variability in OD suggests HR instability
  const hrVariability = Math.min(1, cv * 2);

  // Compute short-term vs long-term variability ratio as HRV proxy
  const shortTermCV = computeShortTermCV(signal, 30);
  const longTermCV = cv;
  
  // Low short-term variability relative to long-term suggests HRV suppression
  const hrvSuppression = longTermCV > 0 ? 
    Math.max(0, 1 - (shortTermCV / longTermCV)) : 0.5;

  return { hrVariability, hrvSuppression };
}

/**
 * Compute short-term CV using small windows
 */
function computeShortTermCV(signal: number[], windowSize: number): number {
  if (signal.length < windowSize * 2) {
    return signal.reduce((a, b) => a + b, 0) / signal.length;
  }

  const cvs: number[] = [];
  
  for (let i = 0; i <= signal.length - windowSize; i += windowSize) {
    const window = signal.slice(i, i + windowSize);
    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    const variance = window.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / window.length;
    const cv = Math.sqrt(variance) / (Math.abs(mean) + 0.001);
    cvs.push(cv);
  }

  return cvs.reduce((a, b) => a + b, 0) / cvs.length;
}

/**
 * Determine stress trend direction
 */
function determineTrend(
  components: { name: string; value: number; weight: number }[]
): 'increasing' | 'stable' | 'resolving' {
  // Without historical data, use component values to infer
  const avgValue = components.reduce((sum, c) => sum + c.value, 0) / components.length;
  
  // Check for asymmetry in components (some high, some low = resolving)
  const values = components.map(c => c.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const spread = maxVal - minVal;

  if (spread > 0.4 && avgValue < 0.5) {
    return 'resolving';
  } else if (avgValue > HIGH_STRESS_THRESHOLD) {
    return 'increasing';
  }
  
  return 'stable';
}

/**
 * Calculate modifiers based on stress load and trend
 */
function calculateModifiers(
  stressLoad: number,
  trend: 'increasing' | 'stable' | 'resolving'
): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraContext = 0;
  let metabolicWeight = 0;
  let neuroWeight = 0;

  if (stressLoad < LOW_STRESS_THRESHOLD) {
    // Low stress = stable physiology
    confidenceAdjustment = 0;
    ebraContext = 0;
  } else if (stressLoad > HIGH_STRESS_THRESHOLD) {
    // High stress = adjust confidence and contextualize EBRA
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    ebraContext = MAX_EBRA_CONTEXT;
    metabolicWeight = MAX_METABOLIC_WEIGHT;
    neuroWeight = MAX_NEURO_WEIGHT;
  } else {
    // Proportional adjustment
    const t = (stressLoad - LOW_STRESS_THRESHOLD) / (HIGH_STRESS_THRESHOLD - LOW_STRESS_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY * t;
    ebraContext = MAX_EBRA_CONTEXT * t;
    
    if (trend === 'increasing') {
      metabolicWeight = MAX_METABOLIC_WEIGHT * t;
      neuroWeight = MAX_NEURO_WEIGHT * t;
    }
  }

  // Trend modifies the context weight
  if (trend === 'resolving') {
    ebraContext *= 0.5; // Reduce EBRA context if stress is resolving
  } else if (trend === 'increasing') {
    ebraContext = Math.min(MAX_EBRA_CONTEXT, ebraContext * 1.2);
  }

  return {
    confidenceAdjustment,
    ebraAmplification: ebraContext, // Used as context, not direct amplification
    scanGateWeight: 1, // LSLI doesn't gate scans
    riskBandInfluence: {
      metabolic: metabolicWeight,
      neuro: neuroWeight,
    },
  };
}

export default computeLSLI;
