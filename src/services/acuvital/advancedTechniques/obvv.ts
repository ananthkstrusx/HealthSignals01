/**
 * AcuVital One - Optical Blood Volume Variability (OBVV)
 * 
 * Measures slow oscillations in blood volume independent of pulse peaks.
 * 
 * SAFETY:
 * - OBVV must NOT estimate hydration or electrolytes directly
 * - Only used as contextual amplifier for stress inference
 * - No numeric values exposed to UI
 */

import type { TechniqueInput, OBVVResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Low-frequency band for volume oscillations (0.01 - 0.1 Hz)
const LOW_FREQ_MIN = 0.01;
const LOW_FREQ_MAX = 0.1;

// Variability thresholds
const STABLE_VARIABILITY_THRESHOLD = 0.15;
const HIGH_VARIABILITY_THRESHOLD = 0.4;

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.06;
const MAX_CONFIDENCE_PENALTY = -0.08;
const MAX_EBRA_AMPLIFICATION = 0.25;
const MAX_ELECTROLYTE_STRESS = 0.25;
const MAX_RENAL_STRESS = 0.20;

/**
 * Compute Optical Blood Volume Variability
 * 
 * Extracts low-frequency OD signal envelopes for volume oscillation analysis.
 */
export async function computeOBVV(input: TechniqueInput): Promise<OBVVResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Validate required inputs
    if (!input.normalizedOD) {
      return createFailedResult('OBVV', 'Missing normalized OD signals') as OBVVResult;
    }

    const { R, G, B, Y } = input.normalizedOD;
    const channels = [
      { name: 'R', data: R },
      { name: 'G', data: G },
      { name: 'B', data: B },
      { name: 'Y', data: Y },
    ].filter(ch => ch.data?.length > 0);

    if (channels.length === 0) {
      return createFailedResult('OBVV', 'No valid OD channels') as OBVVResult;
    }

    channels.forEach(ch => inputsUsed.push(`normalizedOD.${ch.name}`));

    const samplingRate = input.samplingRate || 30;

    // Extract low-frequency envelope from each channel
    const envelopes = channels.map(ch => 
      extractLowFrequencyEnvelope(ch.data, samplingRate, LOW_FREQ_MIN, LOW_FREQ_MAX)
    );

    // Compute variability index for each channel
    const variabilities = envelopes.map(env => computeVariability(env));
    
    // Aggregate variability (weighted by channel importance for blood volume)
    // Green and Red channels are more indicative of blood volume
    const weights: Record<string, number> = { R: 0.35, G: 0.35, B: 0.15, Y: 0.15 };
    let weightedVariability = 0;
    let totalWeight = 0;
    
    channels.forEach((ch, i) => {
      const w = weights[ch.name] || 0.25;
      weightedVariability += variabilities[i] * w;
      totalWeight += w;
    });
    
    const variabilityIndex = totalWeight > 0 ? weightedVariability / totalWeight : 0;

    // Determine trend direction
    const volumeStabilityTrend = determineTrend(envelopes);

    // Calculate modifiers
    const modifiers = calculateModifiers(variabilityIndex, volumeStabilityTrend);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'OBVV',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        variabilityIndex,
        volumeStabilityTrend,
      },
    };
  } catch (error) {
    console.error('[OBVV] Computation error:', error);
    return createFailedResult('OBVV', error instanceof Error ? error.message : 'Unknown error') as OBVVResult;
  }
}

/**
 * Extract low-frequency envelope using moving average filter
 */
function extractLowFrequencyEnvelope(
  signal: number[], 
  samplingRate: number, 
  minFreq: number, 
  maxFreq: number
): number[] {
  // Window size for low-frequency extraction
  // For 0.01-0.1 Hz at 30fps, use window of ~100-1000 samples
  const windowSize = Math.floor(samplingRate / maxFreq);
  
  if (signal.length < windowSize * 2) {
    return signal; // Return original if too short
  }

  // Apply moving average for low-pass filtering
  const envelope: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < signal.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(signal.length, i + halfWindow);
    const windowSlice = signal.slice(start, end);
    const mean = windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length;
    envelope.push(mean);
  }

  return envelope;
}

/**
 * Compute coefficient of variation as variability measure
 */
function computeVariability(envelope: number[]): number {
  if (envelope.length < 2) return 0;

  const mean = envelope.reduce((a, b) => a + b, 0) / envelope.length;
  if (mean === 0) return 0;

  const variance = envelope.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / envelope.length;
  const stdDev = Math.sqrt(variance);

  // Coefficient of variation, clamped to 0-1
  return Math.min(1, Math.abs(stdDev / mean));
}

/**
 * Determine volume stability trend
 */
function determineTrend(envelopes: number[][]): 'stable' | 'increasing' | 'decreasing' {
  if (envelopes.length === 0 || envelopes[0].length < 10) {
    return 'stable';
  }

  // Use the first (R or G) channel for trend analysis
  const envelope = envelopes[0];
  const quarterLength = Math.floor(envelope.length / 4);
  
  const firstQuarterMean = envelope.slice(0, quarterLength).reduce((a, b) => a + b, 0) / quarterLength;
  const lastQuarterMean = envelope.slice(-quarterLength).reduce((a, b) => a + b, 0) / quarterLength;
  
  const percentChange = (lastQuarterMean - firstQuarterMean) / (Math.abs(firstQuarterMean) + 0.001);
  
  if (percentChange > 0.1) return 'increasing';
  if (percentChange < -0.1) return 'decreasing';
  return 'stable';
}

/**
 * Calculate modifiers based on variability and trend
 */
function calculateModifiers(
  variability: number, 
  trend: 'stable' | 'increasing' | 'decreasing'
): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;
  let electrolyteStress = 0;
  let renalStress = 0;

  if (variability < STABLE_VARIABILITY_THRESHOLD && trend === 'stable') {
    // Low variability + stable = good volume regulation
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (variability > HIGH_VARIABILITY_THRESHOLD) {
    // High variability = potential volume dysregulation
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    ebraAmplification = MAX_EBRA_AMPLIFICATION;
    electrolyteStress = MAX_ELECTROLYTE_STRESS;
    renalStress = MAX_RENAL_STRESS;
  } else {
    // Proportional adjustment
    const t = (variability - STABLE_VARIABILITY_THRESHOLD) / 
              (HIGH_VARIABILITY_THRESHOLD - STABLE_VARIABILITY_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_BOOST * (1 - t * 2);
    
    if (trend !== 'stable') {
      ebraAmplification = MAX_EBRA_AMPLIFICATION * t * 0.5;
      electrolyteStress = MAX_ELECTROLYTE_STRESS * t * 0.5;
      renalStress = MAX_RENAL_STRESS * t * 0.5;
    }
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: 1, // OBVV doesn't gate scans
    riskBandInfluence: {
      electrolyte: electrolyteStress,
      renal: renalStress,
    },
  };
}

export default computeOBVV;
