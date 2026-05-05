/**
 * NCE Cross-Modal Mapping Engine (Key IP)
 * Maps observable signals → brain-aligned representation Z_neuro.
 * Z_proxy = f(Z_face, Z_eye, Z_physio) ≈ Z_eeg
 * Uses trained fusion weights from coefficientLoaderService when available.
 */

import type { ZVector } from './nceTypes';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

const Z_DIM = 128;

// Default modality fusion weights (overridden by trained coefficients)
const DEFAULT_WEIGHTS = {
  face: 0.30,
  eye: 0.25,
  physio: 0.45,
};

interface CrossModalInput {
  zFace: ZVector;
  zEye: ZVector;
  zPhysio: ZVector;
  zEeg?: ZVector;
  faceAvailable: boolean;
  eyeAvailable: boolean;
  physioAvailable: boolean;
  eegAvailable: boolean;
}

interface CrossModalOutput {
  zNeuro: ZVector;
  alignmentLoss?: number;
  activeModalities: string[];
}

/** Get fusion weights: trained or default */
function getFusionWeights(): { face: number; eye: number; physio: number } {
  const nce = coefficientLoaderService.getNCECoefficients();
  if (nce?.nce_crossmodal_fusion_weights) {
    return {
      face: nce.nce_crossmodal_fusion_weights.face,
      eye: nce.nce_crossmodal_fusion_weights.eye,
      physio: nce.nce_crossmodal_fusion_weights.physio,
    };
  }
  return DEFAULT_WEIGHTS;
}

/** Weighted fusion of available modality embeddings */
export function mapToBrainSpace(input: CrossModalInput): CrossModalOutput {
  const trainedWeights = getFusionWeights();
  const activeModalities: string[] = [];
  const weights: number[] = [];
  const vectors: ZVector[] = [];

  if (input.faceAvailable) {
    activeModalities.push('face');
    weights.push(trainedWeights.face);
    vectors.push(input.zFace);
  }
  if (input.eyeAvailable) {
    activeModalities.push('eye');
    weights.push(trainedWeights.eye);
    vectors.push(input.zEye);
  }
  if (input.physioAvailable) {
    activeModalities.push('physio');
    weights.push(trainedWeights.physio);
    vectors.push(input.zPhysio);
  }

  // Normalize weights
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  if (totalWeight === 0) {
    return {
      zNeuro: new Array(Z_DIM).fill(0),
      activeModalities: [],
    };
  }

  const normalizedWeights = weights.map(w => w / totalWeight);

  // Weighted fusion
  const zProxy: ZVector = new Array(Z_DIM).fill(0);
  for (let d = 0; d < Z_DIM; d++) {
    for (let m = 0; m < vectors.length; m++) {
      zProxy[d] += normalizedWeights[m] * vectors[m][d];
    }
  }

  // Compute alignment loss if EEG is available (calibration mode)
  let alignmentLoss: number | undefined;
  if (input.eegAvailable && input.zEeg) {
    let mse = 0;
    for (let d = 0; d < Z_DIM; d++) {
      mse += (zProxy[d] - input.zEeg[d]) ** 2;
    }
    alignmentLoss = mse / Z_DIM;
  }

  return {
    zNeuro: zProxy,
    alignmentLoss,
    activeModalities,
  };
}

/** Cosine similarity between two Z-vectors */
export function cosineSimilarity(a: ZVector, b: ZVector): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] ** 2;
    magB += b[i] ** 2;
  }
  magA = Math.sqrt(magA);
  magB = Math.sqrt(magB);
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}
