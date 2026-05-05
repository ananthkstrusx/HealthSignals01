/**
 * NCE Feature Encoder
 * Encodes each input modality into a 128-dim Z-vector embedding.
 * Uses trained projection weights from coefficientLoaderService when available.
 */

import type { FaceLandmarkInput, EyeTrackingInput, PhysioInput, EEGInput, ZVector } from './nceTypes';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

const Z_DIM = 128;

/** Normalize a value to 0-1 given expected min/max */
function normalize(value: number | undefined, min: number, max: number): number {
  if (value == null) return 0.5; // neutral when missing
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/** Get trained NCE projection weights if available */
function getTrainedWeights(): { face: number[][] | null; eye: number[][] | null; physio: number[][] | null } {
  const nce = coefficientLoaderService.getNCECoefficients();
  if (!nce) return { face: null, eye: null, physio: null };
  return {
    face: nce.nce_face_projection_weights || null,
    eye: nce.nce_eye_projection_weights || null,
    physio: nce.nce_physio_projection_weights || null,
  };
}

/** Project features to Z-space using trained weights or fallback heuristic */
function projectToZ(features: number[], trainedWeights: number[][] | null): ZVector {
  const z = new Array(Z_DIM).fill(0);

  if (trainedWeights && trainedWeights.length >= features.length) {
    // Use trained projection weights
    for (let i = 0; i < Z_DIM; i++) {
      let sum = 0;
      for (let j = 0; j < features.length; j++) {
        sum += features[j] * (trainedWeights[j]?.[i] || 0);
      }
      z[i] = Math.tanh(sum);
    }
  } else {
    // Fallback: deterministic pseudo-projection
    for (let i = 0; i < Z_DIM; i++) {
      let sum = 0;
      for (let j = 0; j < features.length; j++) {
        const w = Math.sin((i + 1) * (j + 1) * 0.1) * 0.5;
        sum += features[j] * w;
      }
      z[i] = Math.tanh(sum);
    }
  }

  return z;
}

export function encodeFace(input?: FaceLandmarkInput): { z: ZVector; available: boolean } {
  if (!input?.landmarks || input.landmarks.length === 0) {
    return { z: new Array(Z_DIM).fill(0), available: false };
  }

  const flat = input.landmarks.flat();
  const mean = flat.reduce((a, b) => a + b, 0) / flat.length;
  const variance = flat.reduce((s, v) => s + (v - mean) ** 2, 0) / flat.length;
  const features = [
    mean,
    Math.sqrt(variance),
    input.confidence ?? 0.5,
    flat.length / (468 * 3),
    ...flat.slice(0, 20).map(v => v / 1000),
  ];

  const { face } = getTrainedWeights();
  return { z: projectToZ(features, face), available: true };
}

export function encodeEye(input?: EyeTrackingInput): { z: ZVector; available: boolean } {
  if (!input || (input.gazeX == null && input.pupilDiameter == null)) {
    return { z: new Array(Z_DIM).fill(0), available: false };
  }

  const features = [
    normalize(input.gazeX, -1, 1),
    normalize(input.gazeY, -1, 1),
    normalize(input.pupilDiameter, 2, 8),
    normalize(input.blinkRate, 5, 30),
    normalize(input.fixationDuration, 100, 800),
    normalize(input.saccadeRate, 1, 5),
    normalize(input.gazeStability, 0, 1),
    input.confidence ?? 0.5,
  ];

  const { eye } = getTrainedWeights();
  return { z: projectToZ(features, eye), available: true };
}

export function encodePhysio(input?: PhysioInput): { z: ZVector; available: boolean } {
  if (!input || (input.heartRate == null && input.spO2 == null)) {
    return { z: new Array(Z_DIM).fill(0), available: false };
  }

  const features = [
    normalize(input.heartRate, 40, 180),
    normalize(input.hrvRMSSD, 10, 100),
    normalize(input.hrvSDNN, 10, 100),
    normalize(input.hrvLFHF, 0.5, 4),
    normalize(input.spO2, 85, 100),
    normalize(input.systolicBP, 80, 200),
    normalize(input.diastolicBP, 50, 130),
    normalize(input.respiratoryRate, 8, 30),
    input.signalQualityScore ?? 0.5,
  ];

  const { physio } = getTrainedWeights();
  return { z: projectToZ(features, physio), available: true };
}

export function encodeEEG(input?: EEGInput): { z: ZVector; available: boolean } {
  if (!input?.channels || input.channels.length === 0) {
    return { z: new Array(Z_DIM).fill(0), available: false };
  }

  const channelMeans = input.channels.map(ch =>
    ch.reduce((a, b) => a + b, 0) / ch.length
  );
  const channelVars = input.channels.map((ch, i) =>
    ch.reduce((s, v) => s + (v - channelMeans[i]) ** 2, 0) / ch.length
  );

  const features = [
    ...channelMeans.slice(0, 19).map(v => v / 100),
    ...channelVars.slice(0, 19).map(v => Math.sqrt(v) / 50),
    input.confidence ?? 0.5,
  ];

  // EEG uses heuristic projection (no separate trained weights for EEG→Z currently)
  return { z: projectToZ(features, null), available: true };
}
