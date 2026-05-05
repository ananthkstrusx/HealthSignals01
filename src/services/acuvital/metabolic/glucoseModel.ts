/**
 * AcuVital One — Glucose Intelligence Model (Mode-Aware)
 * 
 * Uncalibrated: trend + spike + variability only (no mg/dL).
 * Calibrated: value band (±8%) + trend + spike prediction.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { EstimationInput } from '@/services/acuvital/estimationEngines';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { formatValueAsBand } from '@/utils/acuvital/valueBandFormatter';
import type { ModeConfig } from '../modeController';
import type {
  MetabolicFeatureVector,
  GlucoseIntelligenceResult,
  GlucoseTrend,
  GlucoseVariability,
  GlucoseSpikeAlert,
} from './metabolicTypes';

// ============================================================================
// TREND DETERMINATION
// ============================================================================

function computeGlucoseTrend(features: MetabolicFeatureVector): GlucoseTrend {
  const { stressIndex } = features.hrv;
  const { spectralSlope, postActivityResponse } = features.metabolicProxies;
  const { recoverySlope } = features.recovery;

  // Composite trend score: positive = rising, negative = falling
  const trendScore =
    stressIndex * 0.35 +
    spectralSlope * 0.25 +
    postActivityResponse * 0.20 -
    recoverySlope * 0.20;

  if (trendScore > 0.15) return 'Rising';
  if (trendScore < -0.10) return 'Falling';
  return 'Stable';
}

// ============================================================================
// SPIKE DETECTION
// ============================================================================

function detectGlucoseSpikes(features: MetabolicFeatureVector): GlucoseSpikeAlert[] {
  const spikes: GlucoseSpikeAlert[] = [];
  const { stressIndex, rmssd } = features.hrv;
  const { peripheralPerfusionChange } = features.metabolicProxies;
  const { respirationVariability } = features.recovery;

  // HRV drop + perfusion change → post-meal or stress spike
  const spikeScore = stressIndex * 0.4 + peripheralPerfusionChange * 0.3 + respirationVariability * 0.3;

  if (spikeScore > 0.55) {
    const isStress = rmssd < 25;
    spikes.push({
      detected: true,
      severity: spikeScore > 0.75 ? 'sharp' : 'mild',
      trigger: isStress ? 'stress' : 'postMeal',
      contributingSignals: [
        stressIndex > 0.5 ? 'HRV_drop' : '',
        peripheralPerfusionChange > 0.1 ? 'perfusion_change' : '',
        respirationVariability > 0.05 ? 'respiration_shift' : '',
      ].filter(Boolean),
      timestamp: features.timestamp,
    });
  }

  return spikes;
}

// ============================================================================
// VARIABILITY
// ============================================================================

function computeGlucoseVariability(features: MetabolicFeatureVector): GlucoseVariability {
  const { pulseAmplitudeVariability, peripheralPerfusionChange } = features.metabolicProxies;
  const score = pulseAmplitudeVariability * 0.6 + peripheralPerfusionChange * 0.4;

  if (score > 0.5) return 'High';
  if (score > 0.2) return 'Moderate';
  return 'Low';
}

// ============================================================================
// MAIN
// ============================================================================

export function estimateGlucoseIntelligence(
  input: EstimationInput,
  features: MetabolicFeatureVector,
  modeConfig: ModeConfig,
): GlucoseIntelligenceResult {
  const coeffs = coefficientLoaderService.getMetabolicCoefficients();
  const trend = computeGlucoseTrend(features);
  const spikes = detectGlucoseSpikes(features);
  const variability = computeGlucoseVariability(features);

  if (modeConfig.mode === 'uncalibrated') {
    return {
      mode: 'uncalibrated',
      trend,
      variability,
      spikes,
      confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.65),
    };
  }

  // ── Calibrated: compute value band ──
  const glucoseAnchor = input.calibrationAnchors?.glucose ?? input.calibrationAnchors?.blood_glucose ?? 100;
  const { stressIndex } = features.hrv;
  const { spectralSlope } = features.metabolicProxies;

  const baseGlucose =
    (coeffs.glucose_base || 90) +
    stressIndex * (coeffs.glucose_hrv_weight || 30) +
    spectralSlope * (coeffs.glucose_spectral_weight || 50);

  const anchorW = modeConfig.weights.anchorWeight;
  const signalW = modeConfig.weights.signalWeight;
  const blended = baseGlucose * signalW + glucoseAnchor * anchorW;
  const clamped = Math.max(50, Math.min(250, blended));

  const band = formatValueAsBand(clamped, 'glucose');

  return {
    mode: 'calibrated',
    trend,
    variability,
    spikes,
    valueBand: {
      classification: trend,
      value: clamped,
      valueRange: { min: band.bandMin, max: band.bandMax },
      displayRange: `${band.display} mg/dL`,
      confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.75),
    },
    confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.75),
  };
}
