/**
 * NCE Trust & Confidence Layer
 * Computes confidence, modality agreement, and signal quality scores.
 */

import type { ZVector, TrustLayer, BandedValue, NCEInput } from './nceTypes';
import { cosineSimilarity } from './crossModalMapper';

function band(value: number): BandedValue {
  const clamped = Math.max(0, Math.min(1, value));
  return {
    value: clamped,
    low: Math.max(0, clamped * 0.9),
    high: Math.min(1, clamped * 1.1),
  };
}

export function computeTrust(
  zNeuro: ZVector,
  zFace: ZVector,
  zEye: ZVector,
  zPhysio: ZVector,
  faceAvailable: boolean,
  eyeAvailable: boolean,
  physioAvailable: boolean,
  input: NCEInput
): TrustLayer {
  // Modality agreement: average cosine similarity of individual Z vectors with fused Z_neuro
  const similarities: number[] = [];
  if (faceAvailable) similarities.push(Math.abs(cosineSimilarity(zFace, zNeuro)));
  if (eyeAvailable) similarities.push(Math.abs(cosineSimilarity(zEye, zNeuro)));
  if (physioAvailable) similarities.push(Math.abs(cosineSimilarity(zPhysio, zNeuro)));

  const modalityAgreement = similarities.length > 0
    ? similarities.reduce((a, b) => a + b, 0) / similarities.length
    : 0;

  // Signal quality: weighted average of input SQI scores
  let sqiSum = 0;
  let sqiCount = 0;

  if (input.physio?.signalQualityScore != null) {
    sqiSum += input.physio.signalQualityScore * 2; // physio weighted higher
    sqiCount += 2;
  }
  if (input.face?.confidence != null) {
    sqiSum += input.face.confidence;
    sqiCount += 1;
  }
  if (input.eye?.confidence != null) {
    sqiSum += input.eye.confidence;
    sqiCount += 1;
  }
  if (input.eeg?.confidence != null) {
    sqiSum += input.eeg.confidence;
    sqiCount += 1;
  }

  const signalQuality = sqiCount > 0 ? sqiSum / sqiCount : 0.5;

  // Overall confidence: f(signal_quality, modality_agreement, active_modality_count)
  const modalityBonus = Math.min(1, (faceAvailable ? 0.3 : 0) + (eyeAvailable ? 0.2 : 0) + (physioAvailable ? 0.5 : 0));
  const confidence = (signalQuality * 0.4 + modalityAgreement * 0.3 + modalityBonus * 0.3);

  return {
    confidence: band(confidence),
    modality_agreement: band(modalityAgreement),
    signal_quality: band(signalQuality),
  };
}
