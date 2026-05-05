/**
 * NCE Scan Feature Bridge v1.1
 * 
 * Extracts Face and Eye/Gaze inputs from SpectraSense OD signals.
 * Privacy-safe: operates on numeric signal arrays only — no raw video stored.
 * 
 * Flow: SpectraSense OD (R/G/B) → FacialVideoFeatureExtractor → NCE inputs
 */

import { FacialVideoFeatureExtractor } from '@/services/vitalfusion/neuroRiskCues/FacialVideoFeatureExtractor';
import type { FaceLandmarkInput, EyeTrackingInput, NCEInput } from './nceTypes';
import type { AcuVitalScanRecord } from '@/stores/acuVitalDataStore';

interface ODSignals {
  R: number[];
  G: number[];
  B: number[];
}

const facialExtractor = new FacialVideoFeatureExtractor();

/**
 * Extract NCE FaceLandmarkInput from SpectraSense OD signals.
 * Converts facial asymmetry, expression variability, tremor, motor fluidity
 * into a synthetic landmark-equivalent feature vector compatible with encodeFace().
 */
export function extractNCEFaceInput(
  odSignals: ODSignals,
  faceConfidence?: number
): FaceLandmarkInput {
  const features = facialExtractor.extract(
    { faceConfidence: faceConfidence ?? 0.7, faceDetected: true },
    odSignals
  );

  // If insufficient data, return low-confidence result
  if (features.dataSource === 'insufficient_data') {
    return { confidence: 0 };
  }

  // Project 12 derived features into a pseudo-landmark array (12 x 3)
  // compatible with encodeFace()'s landmark processing
  const derivedFeatures = [
    features.facialAsymmetry,
    features.microExpressionIntensity,
    features.expressionVariability,
    features.tremor,
    features.motorFluidity,
    features.blinkRate / 40, // normalize blink rate to 0-1
    features.blinkVariability,
    features.eyeOpenness,
    features.pupilDiameter,
    features.saccadeVelocity,
    features.illuminationQuality,
    features.faceDetectionConfidence,
  ];

  // Build pseudo-landmarks: each feature as a 3D point [value, 1-value, value*0.5]
  const landmarks: number[][] = derivedFeatures.map(f => [f, 1 - f, f * 0.5]);

  return {
    landmarks,
    confidence: features.faceDetectionConfidence,
  };
}

/**
 * Extract NCE EyeTrackingInput from SpectraSense OD signals.
 * Derives blink rate, pupil diameter, saccade rate, gaze stability,
 * and fixation duration from OD signal patterns.
 */
export function extractNCEEyeInput(
  odSignals: ODSignals,
  faceConfidence?: number
): EyeTrackingInput {
  const features = facialExtractor.extract(
    { faceConfidence: faceConfidence ?? 0.7, faceDetected: true },
    odSignals
  );

  if (features.dataSource === 'insufficient_data') {
    return { confidence: 0 };
  }

  // Derive gaze stability from G-channel variance (lower variance = more stable)
  const G = odSignals.G;
  const gMean = G.reduce((a, b) => a + b, 0) / G.length;
  const gVariance = G.reduce((sum, v) => sum + (v - gMean) ** 2, 0) / G.length;
  const gazeStability = Math.max(0, Math.min(1, 1 - Math.sqrt(gVariance) / Math.max(gMean, 0.1)));

  // Derive fixation duration from inter-blink intervals
  const blinkRate = features.blinkRate;
  // Average inter-blink interval in seconds, capped
  const fixationDuration = blinkRate > 0
    ? Math.min(10, 60 / blinkRate)
    : 5; // default 5s if no blinks detected

  return {
    blinkRate: features.blinkRate,
    pupilDiameter: features.pupilDiameter,
    saccadeRate: features.saccadeVelocity,
    gazeStability,
    fixationDuration,
    confidence: features.faceDetectionConfidence,
  };
}

/**
 * Build a complete NCEInput from an AcuVital scan record + optional OD signals.
 * Combines physio (from scan), face, and eye into a unified input.
 * Falls back gracefully when OD signals are unavailable.
 */
export function buildNCEInputFromScan(
  scanRecord: AcuVitalScanRecord,
  odSignals?: ODSignals,
  faceConfidence?: number
): NCEInput {
  const input: NCEInput = {
    userId: scanRecord.userId,
    timestamp: scanRecord.timestamp.toISOString(),
    physio: {
      heartRate: scanRecord.vitals.heartRate ?? undefined,
      systolicBP: scanRecord.vitals.systolicBp ?? undefined,
      diastolicBP: scanRecord.vitals.diastolicBp ?? undefined,
      spO2: scanRecord.vitals.spo2 ?? undefined,
      respiratoryRate: scanRecord.vitals.respiratoryRate ?? undefined,
      hrvSDNN: scanRecord.vitals.hrv ?? undefined,
      signalQualityScore: scanRecord.signalQualityScore,
    },
  };

  // Extract face and eye features from OD signals if available
  if (odSignals && odSignals.R.length >= 30) {
    input.face = extractNCEFaceInput(odSignals, faceConfidence);
    input.eye = extractNCEEyeInput(odSignals, faceConfidence);
  }

  // Or use pre-extracted features from the store
  if (!input.face && scanRecord.nceFeatures?.faceInput) {
    input.face = scanRecord.nceFeatures.faceInput;
  }
  if (!input.eye && scanRecord.nceFeatures?.eyeInput) {
    input.eye = scanRecord.nceFeatures.eyeInput;
  }

  return input;
}
