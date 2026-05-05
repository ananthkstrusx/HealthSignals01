/**
 * Stage 3: Latent Feature Compression
 * Constrained bottleneck with temporal smoothing
 */

import { LatentFeatureVector, PerfusionFeatureVector, CouplingFeatures, TemporalStabilityFeatures, OpticalResponseFeatures, EnvironmentalConditionedFeatures } from './types';

const LATENT_DIMENSIONALITY = 16;
const TEMPORAL_SMOOTHING_ALPHA = 0.3;
const COLLAPSE_PENALTY_THRESHOLD = 0.1;

// State for temporal smoothing
let previousLatent: number[] | null = null;

/**
 * Compress all feature blocks into latent representation
 * Only latent features feed into biomarker heads
 */
export function compressToLatent(
  perfusion: PerfusionFeatureVector,
  coupling: CouplingFeatures,
  temporal: TemporalStabilityFeatures,
  optical: OpticalResponseFeatures,
  environmental: EnvironmentalConditionedFeatures
): LatentFeatureVector {
  // Flatten all features into input vector
  const inputVector = flattenFeatures(perfusion, coupling, temporal, optical, environmental);
  
  // Encode through bottleneck (simplified autoencoder compression)
  const encoded = encodeToLatent(inputVector);
  
  // Apply temporal smoothing to prevent sudden jumps
  const smoothed = applyTemporalSmoothing(encoded);
  
  // Check for collapse to mean
  const collapsePenalty = computeCollapsePenalty(smoothed);
  
  // Compute reconstruction error (for quality assessment)
  const decoded = decodeFromLatent(smoothed);
  const reconstructionError = computeReconstructionError(inputVector, decoded);
  
  // Store for next iteration
  previousLatent = [...smoothed];

  return {
    compressed: smoothed,
    dimensionality: LATENT_DIMENSIONALITY,
    temporalSmoothing: TEMPORAL_SMOOTHING_ALPHA,
    collapsePenalty,
    reconstructionError,
  };
}

/**
 * Reset latent state (for new sessions)
 */
export function resetLatentState(): void {
  previousLatent = null;
}

/**
 * Flatten all feature blocks into single vector
 */
function flattenFeatures(
  perfusion: PerfusionFeatureVector,
  coupling: CouplingFeatures,
  temporal: TemporalStabilityFeatures,
  optical: OpticalResponseFeatures,
  environmental: EnvironmentalConditionedFeatures
): number[] {
  return [
    // Perfusion features (normalized)
    normalize(perfusion.beatToBeatSlope, -2, 2),
    normalize(perfusion.perfusionVariabilityIndex, 0, 0.5),
    normalize(perfusion.pulseRiseDecayAsymmetry, 0.3, 3),
    normalize(perfusion.lowFrequencyDrift, 0, 0.5),
    normalize(perfusion.medianAmplitude, 0, 100),
    normalize(perfusion.iqrAmplitude, 0, 50),
    perfusion.physiologicalBoundsValid ? 1 : 0,
    
    // Coupling features
    coupling.rsaStrength,
    coupling.hrRrPhaseLocking,
    coupling.rppgEnvelopeModulation,
    coupling.couplingScore,
    coupling.stableRespiratoryPhase ? 1 : 0,
    coupling.windowValid ? 1 : 0,
    
    // Temporal stability features
    temporal.windowCoherence,
    temporal.beatMorphologySimilarity,
    temporal.crossChannelAgreement,
    1 - temporal.morphologyShiftPenalty,
    temporal.noiseSuppressionModifier,
    
    // Optical response features
    normalize(optical.chrominanceTransferSlope, 0, 0.1),
    normalize(optical.specularToDiffuseRatio, 0, 5),
    normalize(optical.wavelengthDominanceIndex, 0.5, 2),
    
    // Environmental features
    normalize(environmental.motionConditionedSNR, 0, 10),
    normalize(environmental.luxNormalizedAmplitude, 0, 100),
    1 - environmental.phaseJitterScore,
    environmental.illuminationStability,
    environmental.motionStability,
  ];
}

/**
 * Normalize value to [0, 1] range
 */
function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Encode input vector to latent space
 * Simplified linear projection (would be neural network in production)
 */
function encodeToLatent(input: number[]): number[] {
  // Create projection matrix (deterministic based on input size)
  const projectionMatrix = createProjectionMatrix(input.length, LATENT_DIMENSIONALITY);
  
  // Project input to latent space
  const latent: number[] = new Array(LATENT_DIMENSIONALITY).fill(0);
  
  for (let i = 0; i < LATENT_DIMENSIONALITY; i++) {
    for (let j = 0; j < input.length; j++) {
      latent[i] += input[j] * projectionMatrix[i][j];
    }
    // Apply activation (tanh for bounded output)
    latent[i] = Math.tanh(latent[i]);
  }
  
  return latent;
}

/**
 * Decode latent vector back to input space
 * For reconstruction error computation
 */
function decodeFromLatent(latent: number[]): number[] {
  const outputSize = 27; // Same as flattened input
  const decodingMatrix = createProjectionMatrix(LATENT_DIMENSIONALITY, outputSize);
  
  const decoded: number[] = new Array(outputSize).fill(0);
  
  for (let i = 0; i < outputSize; i++) {
    for (let j = 0; j < LATENT_DIMENSIONALITY; j++) {
      decoded[i] += latent[j] * decodingMatrix[j][i];
    }
    // Sigmoid for [0, 1] output
    decoded[i] = 1 / (1 + Math.exp(-decoded[i]));
  }
  
  return decoded;
}

/**
 * Create deterministic projection matrix
 */
function createProjectionMatrix(rows: number, cols: number): number[][] {
  const matrix: number[][] = [];
  
  for (let i = 0; i < rows; i++) {
    matrix[i] = [];
    for (let j = 0; j < cols; j++) {
      // Deterministic pseudo-random based on indices
      const seed = (i * cols + j + 1) * 2654435761;
      const normalized = (seed % 10000) / 10000;
      matrix[i][j] = (normalized - 0.5) * Math.sqrt(2 / (rows + cols));
    }
  }
  
  return matrix;
}

/**
 * Apply temporal smoothing to prevent sudden jumps
 */
function applyTemporalSmoothing(current: number[]): number[] {
  if (!previousLatent) {
    return current;
  }
  
  // Exponential moving average
  return current.map((v, i) => 
    TEMPORAL_SMOOTHING_ALPHA * v + (1 - TEMPORAL_SMOOTHING_ALPHA) * previousLatent![i]
  );
}

/**
 * Compute collapse penalty
 * Penalizes latent vectors that are too close to mean
 */
function computeCollapsePenalty(latent: number[]): number {
  // Compute variance of latent dimensions
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const variance = latent.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / latent.length;
  
  // Low variance = high penalty (collapse to mean)
  if (variance < COLLAPSE_PENALTY_THRESHOLD) {
    return 1 - variance / COLLAPSE_PENALTY_THRESHOLD;
  }
  
  return 0;
}

/**
 * Compute reconstruction error
 */
function computeReconstructionError(original: number[], reconstructed: number[]): number {
  const minLength = Math.min(original.length, reconstructed.length);
  let sumSquaredError = 0;
  
  for (let i = 0; i < minLength; i++) {
    sumSquaredError += Math.pow(original[i] - reconstructed[i], 2);
  }
  
  return Math.sqrt(sumSquaredError / minLength);
}

/**
 * Extract specific latent features for biomarker routing
 */
export function extractLatentForBiomarker(
  latent: LatentFeatureVector,
  biomarkerType: 'direct_optical' | 'indirect_optical' | 'metabolic' | 'electrolyte'
): number[] {
  // Different biomarker types use different subsets of latent dimensions
  const indices: Record<string, number[]> = {
    direct_optical: [0, 1, 2, 3, 4, 5, 6, 7],     // First 8 dimensions
    indirect_optical: [4, 5, 6, 7, 8, 9, 10, 11], // Middle dimensions
    metabolic: [8, 9, 10, 11, 12, 13, 14, 15],    // Last 8 dimensions
    electrolyte: [6, 7, 8, 9, 10, 11, 12, 13],    // Overlapping range
  };
  
  return indices[biomarkerType].map(i => latent.compressed[i] || 0);
}
