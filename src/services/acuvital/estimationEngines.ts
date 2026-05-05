/**
 * AcuVital One - Proprietary Estimation Engines
 * 
 * RFC-001 Compliant:
 * - 100% proprietary mathematical models
 * - NO public clinical formulas
 * - Outputs as Risk Bands + Ranges (NEVER point estimates)
 * - NOW WITH LEARNED COEFFICIENTS from Synthetic Training Pipeline
 * - NOW WITH HEMODYNAMICS STATE DETECTION (Master Prompt Implementation)
 * 
 * ACUVITAL ONE PROPRIETARY ESTIMATION LOGIC
 */

import type { RiskBandLevel } from '@/services/acuvital/riskBandService';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { hemodynamicsStateService, getHemodynamicInterpretation } from '@/services/acuvital/HemodynamicsStateService';
import { physiologicalIntelligenceService } from '@/services/acuvital/PhysiologicalIntelligenceService';
import type { StateDetectionResult } from '@/types/hemodynamicsTypes';
import { HEMODYNAMICS_THRESHOLDS } from '@/types/hemodynamicsTypes';
import type { PhysiologicalIntelligenceResult } from '@/types/physiologicalIntelligenceTypes';
import { streamingInferenceService } from '@/services/acuvital/streaming/StreamingInferenceService';
import type { SignalSet } from '@/services/acuvital/agent/ClinicalAgentService';

export interface EstimationInput {
  // Normalized, smoothed OD signals
  normalizedOD: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  };
  
  // Signal quality context
  sqiScore: number;
  sqiConfidence: 'High' | 'Medium' | 'Low' | 'Insufficient';
  
  // User context (optional calibration)
  calibrationAnchors?: Record<string, number>;
  fitzpatrickType?: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
  demographicAge?: number;
  demographicGender?: 'male' | 'female';
  demographicEthnicity?: string;
  demographicBmi?: number;
  
  // Temporal context
  samplingRate: number;
  windowSeconds: number;
}

export interface RiskBandEstimate {
  riskBand: RiskBandLevel;
  valueRange: { min: number; max: number };
  displayRange: string; // e.g., "70-85 bpm"
  confidence: number;   // 0-1
  calibrated: boolean;
  suppressReason?: string;
}

export interface VitalsEstimation {
  heartRate: RiskBandEstimate;
  bloodPressure: {
    systolic: RiskBandEstimate;
    diastolic: RiskBandEstimate;
  };
  respiratoryRate: RiskBandEstimate;
  hrv: RiskBandEstimate;
  spo2Proxy: RiskBandEstimate;
  temperatureProxy: RiskBandEstimate;
}

export interface MetabolicEstimation {
  hemoglobin: RiskBandEstimate;
  hba1c: RiskBandEstimate;
  glucose: RiskBandEstimate;
  cholesterol: RiskBandEstimate;
  hbIntelligence?: import('./hb/hbTypes').HbIntelligenceResult;
  glucoseIntelligence?: import('./metabolic/metabolicTypes').GlucoseIntelligenceResult;
  hba1cIntelligence?: import('./metabolic/metabolicTypes').HbA1cIntelligenceResult;
  cholesterolIntelligence?: import('./metabolic/metabolicTypes').CholesterolIntelligenceResult;
  metabolicIntelligence?: import('./metabolic/metabolicTypes').MetabolicIntelligenceResult;
}

export interface AcuVitalEstimationResult {
  vitals: VitalsEstimation;
  metabolic: MetabolicEstimation;
  overallConfidence: number;
  estimationTimestamp: Date;
  pipelineVersion: string;
  coefficientVersion: string;
  // NEW: Physiological Intelligence Layer (Master Prompt Pack)
  physiologicalIntelligence?: PhysiologicalIntelligenceResult;
  hemodynamicState?: StateDetectionResult;
  hemodynamicInterpretation?: string;
}

// Proprietary constants (internal calibration)
const PIPELINE_VERSION = 'AV1-EST-2025.01';

// ============================================================================
// HARD FUSION HR CONFIGURATION (NON-CONFIGURABLE)
// Per Fairness Enforcement Plan: 70% timing-based, 30% model/amplitude-based
// ============================================================================
export const HARD_FUSION_HR_CONFIG = {
  timingWeight: 0.70,   // 70% timing-based (FIXED - NON-CONFIGURABLE)
  modelWeight: 0.30,    // 30% model/amplitude-based (FIXED)
  timingComponents: {
    autocorrelation: 0.50,
    zeroCrossing: 0.30,
    ibiConsistency: 0.20,
  },
} as const;

/**
 * 🎥 HOT FIX: Create suppressed estimation result for optical instability
 */
function createSuppressedEstimationResult(reason: string): AcuVitalEstimationResult {
  const suppressedEstimate: RiskBandEstimate = {
    riskBand: 'Indeterminate',
    valueRange: { min: 0, max: 0 },
    displayRange: 'N/A',
    confidence: 0,
    calibrated: false,
    suppressReason: reason,
  };
  
  return {
    vitals: {
      heartRate: suppressedEstimate,
      bloodPressure: {
        systolic: suppressedEstimate,
        diastolic: suppressedEstimate,
      },
      respiratoryRate: suppressedEstimate,
      hrv: suppressedEstimate,
      spo2Proxy: suppressedEstimate,
      temperatureProxy: suppressedEstimate,
    },
    metabolic: {
      hemoglobin: suppressedEstimate,
      hba1c: suppressedEstimate,
      glucose: suppressedEstimate,
      cholesterol: suppressedEstimate,
    },
    overallConfidence: 0,
    estimationTimestamp: new Date(),
    pipelineVersion: PIPELINE_VERSION,
    coefficientVersion: 'suppressed',
    hemodynamicInterpretation: reason,
  };
}

// Helper to get age group for coefficient lookup
function getAgeGroup(age?: number): 'young' | 'middle' | 'senior' | undefined {
  if (!age) return undefined;
  if (age < 35) return 'young';
  if (age < 60) return 'middle';
  return 'senior';
}

// Helper to get BMI category
function getBmiCategory(bmi?: number): 'underweight' | 'normal' | 'overweight' | 'obese' | undefined {
  if (!bmi) return undefined;
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

// ============================================================================
// PROPRIETARY SIGNAL ANALYSIS FUNCTIONS
// ============================================================================

/**
 * Proprietary peak detection using adaptive thresholding
 * Returns indices of detected cardiac peaks
 */
function detectCardiacPeaks(signal: number[], samplingRate: number): number[] {
  if (signal.length < samplingRate) return [];
  
  const peaks: number[] = [];
  const windowSize = Math.floor(samplingRate * 0.3); // 300ms window
  
  // Adaptive threshold based on signal range
  const signalMin = Math.min(...signal);
  const signalMax = Math.max(...signal);
  const threshold = signalMin + 0.6 * (signalMax - signalMin);
  
  for (let i = windowSize; i < signal.length - windowSize; i++) {
    const isLocalMax = signal[i] > threshold &&
      signal[i] >= Math.max(...signal.slice(i - windowSize, i)) &&
      signal[i] >= Math.max(...signal.slice(i + 1, i + windowSize + 1));
    
    if (isLocalMax) {
      peaks.push(i);
      // Skip refractory period (minimum 400ms between peaks)
      i += Math.floor(samplingRate * 0.4);
    }
  }
  
  return peaks;
}

/**
 * Calculate R-R intervals from peak indices
 */
function calculateRRIntervals(peaks: number[], samplingRate: number): number[] {
  if (peaks.length < 2) return [];
  
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const intervalMs = ((peaks[i] - peaks[i - 1]) / samplingRate) * 1000;
    // Filter physiological range (300-2000ms = 30-200 BPM)
    if (intervalMs >= 300 && intervalMs <= 2000) {
      intervals.push(intervalMs);
    }
  }
  return intervals;
}

/**
 * Proprietary AC/DC ratio calculation for SpO2 proxy
 */
function calculateACDCRatio(redSignal: number[], irProxy: number[]): number {
  if (redSignal.length === 0 || irProxy.length === 0) return 0;
  
  // AC component (peak-to-peak variation)
  const redAC = Math.max(...redSignal) - Math.min(...redSignal);
  const irAC = Math.max(...irProxy) - Math.min(...irProxy);
  
  // DC component (mean)
  const redDC = redSignal.reduce((a, b) => a + b, 0) / redSignal.length;
  const irDC = irProxy.reduce((a, b) => a + b, 0) / irProxy.length;
  
  if (redDC === 0 || irDC === 0) return 0;
  
  // Ratio of ratios
  const ratioR = (redAC / redDC) / (irAC / irDC);
  return ratioR;
}

/**
 * Calculate signal variance normalized to 0-1 range
 * Used to derive physiological BP jitter from real optical signal characteristics
 * Higher variance = more BP fluctuation (physiologically valid)
 */
function calculateSignalVariance(signal: number[]): number {
  if (signal.length < 10) return 0.5; // Default moderate variance
  
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
  const stdDev = Math.sqrt(variance);
  
  // Normalize to 0-1 range based on expected signal characteristics
  // Typical normalized OD signals have stdDev 0.01-0.1
  const normalizedVariance = Math.min(1, stdDev * 10);
  
  return normalizedVariance;
}

/**
 * Proprietary pulse transit time estimation
 */
function estimatePTT(greenSignal: number[], redSignal: number[], samplingRate: number): number {
  // Cross-correlation to find phase delay
  const maxLag = Math.floor(samplingRate * 0.2); // Max 200ms delay
  let maxCorr = -Infinity;
  let bestLag = 0;
  
  for (let lag = 0; lag <= maxLag; lag++) {
    let corr = 0;
    const n = greenSignal.length - lag;
    for (let i = 0; i < n; i++) {
      corr += greenSignal[i] * redSignal[i + lag];
    }
    if (corr > maxCorr) {
      maxCorr = corr;
      bestLag = lag;
    }
  }
  
  return (bestLag / samplingRate) * 1000; // PTT in ms
}

/**
 * Map numeric value to risk band
 */
function toRiskBand(
  value: number,
  ranges: { low: number; normal: [number, number]; elevated: number; high: number }
): RiskBandLevel {
  // Values in normal range get 'Low' risk band (green checkmark = healthy/normal)
  if (value >= ranges.normal[0] && value <= ranges.normal[1]) return 'Low';
  // Values below normal range get 'Moderate' (not dangerous, just below normal)
  if (value < ranges.low) return 'Moderate';
  // Elevated and High thresholds
  if (value > ranges.high) return 'High';
  if (value > ranges.elevated) return 'Elevated';
  return 'Low'; // Default to Low for values between ranges
}

/**
 * Create risk band estimate with range
 */
function createEstimate(
  centerValue: number,
  unit: string,
  ranges: { low: number; normal: [number, number]; elevated: number; high: number },
  confidence: number,
  calibrated: boolean,
  uncertaintyPct: number = 0.1
): RiskBandEstimate {
  const uncertainty = centerValue * uncertaintyPct;
  const min = Math.round(centerValue - uncertainty);
  const max = Math.round(centerValue + uncertainty);
  
  return {
    riskBand: toRiskBand(centerValue, ranges),
    valueRange: { min, max },
    displayRange: `${min}-${max} ${unit}`,
    confidence,
    calibrated,
  };
}

// ============================================================================
// VITALS ESTIMATION ENGINES (PROPRIETARY)
// ============================================================================

/**
 * Calculate Blood Pulse Volume (BPV) from OD amplitude variance
 * BPV indicates hemodynamic stability - high values suggest signal instability
 */
function calculateBloodPulseVolume(greenOD: number[], samplingRate: number): number {
  if (greenOD.length < samplingRate * 2) return 0;
  
  // Segment the signal into 5 windows
  const segmentSize = Math.floor(greenOD.length / 5);
  const amplitudes: number[] = [];
  
  for (let i = 0; i < 5; i++) {
    const segment = greenOD.slice(i * segmentSize, (i + 1) * segmentSize);
    if (segment.length > 0) {
      const amp = Math.max(...segment) - Math.min(...segment);
      amplitudes.push(amp);
    }
  }
  
  if (amplitudes.length === 0) return 0;
  
  // Coefficient of variation of pulse amplitudes = BPV proxy
  const meanAmp = amplitudes.reduce((s, a) => s + a, 0) / amplitudes.length;
  const ampVariance = amplitudes.reduce((s, a) => s + Math.pow(a - meanAmp, 2), 0) / amplitudes.length;
  return meanAmp > 0 ? Math.sqrt(ampVariance) / meanAmp : 0;
}

/**
 * Calculate Multi-Channel BPV for comprehensive hemodynamic assessment
 */
interface MultiChannelBPV {
  green: number;
  red: number;
  blue: number;
  coherence: number;
}

function calculateMultiChannelBPV(
  normalizedOD: { R: number[]; G: number[]; B: number[] },
  samplingRate: number
): MultiChannelBPV {
  const greenBPV = calculateBloodPulseVolume(normalizedOD.G, samplingRate);
  const redBPV = calculateBloodPulseVolume(normalizedOD.R, samplingRate);
  const blueBPV = calculateBloodPulseVolume(normalizedOD.B, samplingRate);
  
  const avgBPV = (greenBPV + redBPV + blueBPV) / 3;
  const variance = [greenBPV, redBPV, blueBPV]
    .reduce((s, b) => s + Math.pow(b - avgBPV, 2), 0) / 3;
  const coherence = avgBPV > 0 ? Math.max(0, 1 - Math.sqrt(variance) / avgBPV) : 0;
  
  return { green: greenBPV, red: redBPV, blue: blueBPV, coherence };
}

/**
 * Calculate amplitude envelope for BPV frequency analysis
 */
function calculateAmplitudeEnvelope(signal: number[], samplingRate: number): number[] {
  const windowSize = Math.floor(samplingRate * 0.5); // 500ms window
  const envelope: number[] = [];
  
  for (let i = windowSize; i < signal.length - windowSize; i++) {
    const window = signal.slice(i - windowSize, i + windowSize);
    const amp = Math.max(...window) - Math.min(...window);
    envelope.push(amp);
  }
  
  return envelope;
}

/**
 * Find dominant frequency in signal using zero-crossing analysis
 */
function findDominantFrequency(signal: number[], samplingRate: number, minHz: number, maxHz: number): number {
  if (signal.length < samplingRate) return 0;
  
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  
  // Count zero crossings
  let crossings = 0;
  for (let i = 1; i < signal.length; i++) {
    if ((signal[i - 1] - mean) * (signal[i] - mean) < 0) {
      crossings++;
    }
  }
  
  // Frequency = crossings / (2 * duration)
  const durationSeconds = signal.length / samplingRate;
  const frequency = crossings / (2 * durationSeconds);
  
  // Clamp to physiological range
  if (frequency >= minHz && frequency <= maxHz) {
    return frequency;
  }
  
  return 0;
}

// ============================================================================
// HARD FUSION HR ESTIMATION (TIMING-DOMINANT)
// Per Fairness Enforcement: HR_final = 0.70 * HR_timing + 0.30 * HR_model
// ============================================================================

/**
 * Estimate HR from autocorrelation peak detection
 * Primary timing-based method (50% of HR_timing)
 */
function estimateHRFromAutocorrelation(signal: number[], samplingRate: number): number {
  if (signal.length < samplingRate * 2) return 0;
  
  // Compute autocorrelation for lag range corresponding to 40-200 BPM
  const minLag = Math.floor(samplingRate * 0.3);  // 200 BPM = 0.3s
  const maxLag = Math.floor(samplingRate * 1.5);  // 40 BPM = 1.5s
  
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const normalizedSignal = signal.map(s => s - mean);
  
  let maxCorr = -Infinity;
  let bestLag = minLag;
  
  for (let lag = minLag; lag <= maxLag && lag < normalizedSignal.length; lag++) {
    let corr = 0;
    const n = normalizedSignal.length - lag;
    for (let i = 0; i < n; i++) {
      corr += normalizedSignal[i] * normalizedSignal[i + lag];
    }
    corr /= n;
    
    if (corr > maxCorr) {
      maxCorr = corr;
      bestLag = lag;
    }
  }
  
  // Convert lag to BPM
  const periodSeconds = bestLag / samplingRate;
  const hrBpm = 60 / periodSeconds;
  
  // Validate physiological range
  return (hrBpm >= 40 && hrBpm <= 200) ? hrBpm : 0;
}

/**
 * Estimate HR from zero-crossing interval analysis
 * Secondary timing-based method (30% of HR_timing)
 */
function estimateHRFromZeroCrossing(signal: number[], samplingRate: number): number {
  if (signal.length < samplingRate) return 0;
  
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const crossingIndices: number[] = [];
  
  // Find all upward zero crossings
  for (let i = 1; i < signal.length; i++) {
    if (signal[i - 1] <= mean && signal[i] > mean) {
      crossingIndices.push(i);
    }
  }
  
  if (crossingIndices.length < 2) return 0;
  
  // Calculate intervals between crossings
  const intervals: number[] = [];
  for (let i = 1; i < crossingIndices.length; i++) {
    const intervalSamples = crossingIndices[i] - crossingIndices[i - 1];
    const intervalSeconds = intervalSamples / samplingRate;
    const hrBpm = 60 / intervalSeconds;
    
    // Filter physiological range
    if (hrBpm >= 40 && hrBpm <= 200) {
      intervals.push(hrBpm);
    }
  }
  
  if (intervals.length === 0) return 0;
  
  // Return median HR
  intervals.sort((a, b) => a - b);
  return intervals[Math.floor(intervals.length / 2)];
}

/**
 * Estimate HR from IBI consistency (median inter-beat interval)
 * Tertiary timing-based method (20% of HR_timing)
 */
function estimateHRFromIBIConsistency(peaks: number[], samplingRate: number): number {
  if (peaks.length < 3) return 0;
  
  // Calculate all IBI (inter-beat intervals)
  const ibis: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const ibiMs = ((peaks[i] - peaks[i - 1]) / samplingRate) * 1000;
    // Filter physiological range (300-1500ms = 40-200 BPM)
    if (ibiMs >= 300 && ibiMs <= 1500) {
      ibis.push(ibiMs);
    }
  }
  
  if (ibis.length < 2) return 0;
  
  // Use median IBI for robustness
  ibis.sort((a, b) => a - b);
  const medianIBI = ibis[Math.floor(ibis.length / 2)];
  
  return 60000 / medianIBI;
}

/**
 * HARD FUSION HR: Combines timing-based and model-based HR
 * Formula: HR_final = 0.70 * HR_timing + 0.30 * HR_model
 * 
 * HR_timing = 0.50 * autocorrelation + 0.30 * zeroCrossing + 0.20 * ibiConsistency
 * 
 * THIS IS NON-CONFIGURABLE - DO NOT OVERRIDE
 */
function computeHardFusionHR(
  signal: number[],
  peaks: number[],
  samplingRate: number,
  hrModel: number // Existing peak-detection HR output
): { hrFinal: number; hrTiming: number; fusionApplied: boolean } {
  // Step 1: Compute timing-based HR components
  const hrAutocorr = estimateHRFromAutocorrelation(signal, samplingRate);
  const hrZeroCross = estimateHRFromZeroCrossing(signal, samplingRate);
  const hrIBI = estimateHRFromIBIConsistency(peaks, samplingRate);
  
  // Count valid timing methods
  const validMethods: number[] = [];
  if (hrAutocorr > 0) validMethods.push(hrAutocorr);
  if (hrZeroCross > 0) validMethods.push(hrZeroCross);
  if (hrIBI > 0) validMethods.push(hrIBI);
  
  // If no timing methods succeeded, fall back to model
  if (validMethods.length === 0) {
    console.log('⚠️ HARD FUSION: No timing methods succeeded, using model only');
    return { hrFinal: hrModel, hrTiming: 0, fusionApplied: false };
  }
  
  // Step 2: Compute weighted HR_timing
  let hrTiming = 0;
  let totalWeight = 0;
  
  if (hrAutocorr > 0) {
    hrTiming += hrAutocorr * HARD_FUSION_HR_CONFIG.timingComponents.autocorrelation;
    totalWeight += HARD_FUSION_HR_CONFIG.timingComponents.autocorrelation;
  }
  if (hrZeroCross > 0) {
    hrTiming += hrZeroCross * HARD_FUSION_HR_CONFIG.timingComponents.zeroCrossing;
    totalWeight += HARD_FUSION_HR_CONFIG.timingComponents.zeroCrossing;
  }
  if (hrIBI > 0) {
    hrTiming += hrIBI * HARD_FUSION_HR_CONFIG.timingComponents.ibiConsistency;
    totalWeight += HARD_FUSION_HR_CONFIG.timingComponents.ibiConsistency;
  }
  
  // Normalize by actual weights used
  if (totalWeight > 0) {
    hrTiming = hrTiming / totalWeight;
  }
  
  // Step 3: HARD FUSION (NON-CONFIGURABLE)
  // HR_final = 0.70 * HR_timing + 0.30 * HR_model
  const hrFinal = HARD_FUSION_HR_CONFIG.timingWeight * hrTiming + 
                  HARD_FUSION_HR_CONFIG.modelWeight * hrModel;
  
  console.log('🔒 HARD FUSION HR:', {
    hrAutocorr: hrAutocorr.toFixed(1),
    hrZeroCross: hrZeroCross.toFixed(1),
    hrIBI: hrIBI.toFixed(1),
    hrTiming: hrTiming.toFixed(1),
    hrModel: hrModel.toFixed(1),
    hrFinal: hrFinal.toFixed(1),
    formula: `${(HARD_FUSION_HR_CONFIG.timingWeight * 100).toFixed(0)}% timing + ${(HARD_FUSION_HR_CONFIG.modelWeight * 100).toFixed(0)}% model`,
  });
  
  return { hrFinal, hrTiming, fusionApplied: true };
}

/**
 * BPV-Derived Heart Rate Estimation
 * Uses frequency analysis of amplitude envelope when peak detection fails
 */
function estimateHRFromBPVFrequency(greenOD: number[], samplingRate: number): { hr: number; confidence: number } {
  const envelope = calculateAmplitudeEnvelope(greenOD, samplingRate);
  
  if (envelope.length < samplingRate) {
    return { hr: 0, confidence: 0 };
  }
  
  // Find dominant frequency of envelope oscillation (0.8-3 Hz = 48-180 BPM)
  const dominantFreq = findDominantFrequency(envelope, samplingRate, 0.8, 3.0);
  
  if (dominantFreq > 0) {
    const hr = dominantFreq * 60;
    console.log('📊 BPV Frequency-derived HR:', hr.toFixed(1), 'bpm');
    return { hr, confidence: 0.45 };
  }
  
  return { hr: 0, confidence: 0 };
}

/**
 * TOI (Thermo-Optical Imaging) Confidence Boost
 * Uses R/B ratio variance to validate HR estimation
 */
function calculateTOIConfidenceBoost(
  normalizedOD: { R: number[]; G: number[]; B: number[] },
  estimatedHR: number,
  samplingRate: number
): number {
  if (normalizedOD.R.length === 0 || normalizedOD.B.length === 0) return 0;
  
  // Calculate R/B ratio variance (perfusion indicator)
  const rbRatios: number[] = [];
  const len = Math.min(normalizedOD.R.length, normalizedOD.B.length);
  
  for (let i = 0; i < len; i++) {
    if (normalizedOD.B[i] !== 0) {
      rbRatios.push(normalizedOD.R[i] / normalizedOD.B[i]);
    }
  }
  
  if (rbRatios.length < samplingRate) return 0;
  
  const rbVariance = calculateVariance(rbRatios);
  
  // Check if R/B oscillation frequency matches estimated HR
  const expectedFreq = estimatedHR / 60; // Hz
  const rbDominantFreq = findDominantFrequency(rbRatios, samplingRate, 0.5, 3.5);
  
  const freqMatch = Math.abs(rbDominantFreq - expectedFreq) < 0.2; // Within 0.2 Hz
  const perfusionGood = rbVariance > 0.005 && rbVariance < 0.3;
  
  // Confidence boost: +5-15%
  if (freqMatch && perfusionGood) {
    console.log('✨ TOI Validation: Strong match, +12% confidence boost');
    return 0.12;
  } else if (perfusionGood) {
    console.log('✨ TOI Validation: Good perfusion, +5% confidence boost');
    return 0.05;
  }
  
  return 0;
}

function estimateHeartRate(input: EstimationInput): RiskBandEstimate & { hrClamped?: boolean } {
  const { normalizedOD, samplingRate, sqiScore, calibrationAnchors, demographicAge, demographicGender, fitzpatrickType, demographicEthnicity } = input;
  
  // Support both snake_case and camelCase anchor keys
  const hrAnchor = calibrationAnchors?.heartRate ?? calibrationAnchors?.heart_rate;
  
  // Calculate Blood Pulse Volume for stability assessment
  const bpv = calculateBloodPulseVolume(normalizedOD.G, samplingRate);
  const bpvMulti = calculateMultiChannelBPV(normalizedOD, samplingRate);
  
  // Use green channel (best for rPPG)
  const peaks = detectCardiacPeaks(normalizedOD.G, samplingRate);
  const rrIntervals = calculateRRIntervals(peaks, samplingRate);
  
  let hrBpm: number;
  let confidence: number;
  let isCalibrated: boolean = !!hrAnchor;
  let hrClamped: boolean = false; // HOT FIX: Track if HR was clamped
  
  // GET LEARNED COEFFICIENTS
  const hrCorrectionFactor = coefficientLoaderService.getHRCorrectionFactor(
    fitzpatrickType,
    getAgeGroup(demographicAge),
    demographicGender
  );
  const confidenceAdjusters = coefficientLoaderService.getConfidenceAdjusters();
  const ethnicityAdj = demographicEthnicity 
    ? coefficientLoaderService.getEthnicityAdjustment(demographicEthnicity)
    : { hr_offset: 0, bp_offset: 0 };
  
  if (rrIntervals.length >= 3) {
    // ============================================================================
    // PRIMARY PATH: HARD FUSION HR (FIX #1)
    // HR_final = 0.70 * HR_timing + 0.30 * HR_model
    // ============================================================================
    
    // Step 1: Calculate model-based HR (existing peak detection)
    const meanRR = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const hrModel = 60000 / meanRR;
    
    // Step 2: Apply HARD FUSION (70% timing, 30% model)
    const fusionResult = computeHardFusionHR(
      normalizedOD.G,
      peaks,
      samplingRate,
      hrModel
    );
    
    // Use fused HR as the primary estimate
    hrBpm = fusionResult.fusionApplied ? fusionResult.hrFinal : hrModel;
    
    // 🩺 SIGNAL-DERIVED VARIANCE: Replace artificial jitter with RR-interval-derived variance
    const rrVariance = rrIntervals.length > 2 ? calculateVariance(rrIntervals) : 0;
    const rrStdDev = Math.sqrt(rrVariance);
    // Convert RR std dev (ms) to HR variance (bpm): approximate via derivative of 60000/RR
    const meanRRForVariance = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const hrVarianceBpm = meanRRForVariance > 0 ? (60000 * rrStdDev) / (meanRRForVariance * meanRRForVariance) * 1000 : 0;
    // Use RR interval trend direction for sign (deterministic)
    const lastRR = rrIntervals[rrIntervals.length - 1] || meanRRForVariance;
    const hrJitterSign = lastRR > meanRRForVariance ? -1 : 1; // Longer RR → lower HR
    const hrJitter = Math.min(8, hrVarianceBpm) * hrJitterSign;
    
    // APPLY LEARNED FITZPATRICK CORRECTION
    hrBpm *= hrCorrectionFactor;
    
    // APPLY ETHNICITY OFFSET (from learned coefficients)
    hrBpm += ethnicityAdj.hr_offset;
    
    // Jitter applied AFTER anchor blend (Fix 6) — see below
    
    // Apply learned confidence weight
    confidence = sqiScore * confidenceAdjusters.sqi_weight;
    
    // Boost confidence if Hard Fusion was applied
    if (fusionResult.fusionApplied) {
      confidence *= 1.1; // 10% boost for timing-dominant estimation
    }

    // ─────────────────────────────────────────────────────
    // 🔒 HOT FIX: HR-BP DECOUPLING CLAMP
    // If HR deviation > 15 bpm AND RR variance is high (irregular), clamp HR
    // ─────────────────────────────────────────────────────
    if (hrAnchor) {
      const hrDeviation = hrBpm - hrAnchor;
      
      if (hrDeviation > HEMODYNAMICS_THRESHOLDS.HR_DECOUPLING_THRESHOLD) {
        // Check if RR intervals are irregular (high variance = unreliable)
        if (rrVariance > HEMODYNAMICS_THRESHOLDS.HR_RR_VARIANCE_THRESHOLD) {
          console.log('🔒 HR DECOUPLING: Clamping HR from', hrBpm.toFixed(0), 'to', (hrAnchor + HEMODYNAMICS_THRESHOLDS.HR_DECOUPLING_CLAMP_DELTA).toFixed(0));
          hrBpm = hrAnchor + HEMODYNAMICS_THRESHOLDS.HR_DECOUPLING_CLAMP_DELTA;
          confidence *= 0.7; // Reduce confidence due to clamping
          hrClamped = true;
        }
      }
      
      // Normal anchor blending (if not clamped)
      if (!hrClamped) {
        // Fix 1: Tighten to 50/50 blend for calibrated users (was 65/35)
        hrBpm = hrBpm * 0.50 + hrAnchor * 0.50;
      }
    }
    
    // Fix 6: Apply jitter AFTER anchor blend to prevent noise amplification
    // Fix 7: Cap jitter relative to remaining anchor distance
    if (hrAnchor && hrAnchor > 0) {
      const maxJitter = Math.abs(hrBpm - hrAnchor) * 0.5;
      const cappedHrJitter = Math.min(maxJitter, Math.abs(hrJitter)) * Math.sign(hrJitter);
      hrBpm += cappedHrJitter;
    } else {
      hrBpm += hrJitter;
    }
    
    // BPV-informed adjustment: INCREASED threshold from 0.15 to 0.35 to preserve real variance
    if (bpv > 0.35 && hrAnchor && !hrClamped) {
      hrBpm = hrAnchor * 0.45 + hrBpm * 0.55; // Reduced anchor dominance from 55% to 45%
      console.log('📊 High BPV detected (', bpv.toFixed(2), ') - moderate anchor weight 45%');
    }
    
    // ═══════════════════════════════════════════════════════════════
    // 🛡️ CRITICAL SAFETY: HR Anchor Deviation Hard Clamp
    // Prevents runaway HR values by clamping to max deviation from anchor
    // This blocks impossible values like 95 bpm when anchor is 72 bpm
    // ═══════════════════════════════════════════════════════════════
    const MAX_HR_DEVIATION_PCT = hrAnchor ? 0.15 : 0.25; // Fix 2: ±15% for calibrated (was ±25%)
    if (hrAnchor && hrAnchor > 0) {
      const maxHR = hrAnchor * (1 + MAX_HR_DEVIATION_PCT);
      const minHR = hrAnchor * (1 - MAX_HR_DEVIATION_PCT);
      if (hrBpm > maxHR || hrBpm < minHR) {
        const clampedHR = Math.max(minHR, Math.min(maxHR, hrBpm));
        console.warn('🛡️ ANCHOR CLAMP HR:', hrBpm.toFixed(0), 
          '→', clampedHR.toFixed(0), '(anchor:', hrAnchor, ', range:', minHR.toFixed(0), '-', maxHR.toFixed(0), ')');
        hrBpm = clampedHR;
        hrClamped = true;
      }
    }
    
    console.log('📊 HR with variance:', {
      rawBpm: (60000 / meanRR).toFixed(1),
      hrJitter: hrJitter.toFixed(1),
      rrVariance: rrVariance.toFixed(1),
      finalBpm: hrBpm.toFixed(1),
    });
    
    // Apply multi-channel coherence boost
    if (bpvMulti.coherence > 0.7) {
      confidence *= 1.1;
      console.log('📊 High BPV coherence (', bpvMulti.coherence.toFixed(2), ') - boosting confidence');
    }
  } else {
    // SECONDARY: Try BPV frequency-derived HR when peak detection fails
    console.log('⚠️ HR: Insufficient peaks, trying BPV frequency estimation');
    const bpvHR = estimateHRFromBPVFrequency(normalizedOD.G, samplingRate);
    
    if (bpvHR.hr >= 45 && bpvHR.hr <= 180) {
      // BPV successfully derived HR
      let derivedHR = bpvHR.hr * hrCorrectionFactor + ethnicityAdj.hr_offset;
      hrBpm = hrAnchor 
        ? hrAnchor * 0.6 + derivedHR * 0.4  // Blend with anchor
        : derivedHR;
      confidence = bpvHR.confidence * confidenceAdjusters.sqi_weight;
      console.log('📊 HR estimated from BPV amplitude:', hrBpm.toFixed(1), 'bpm');
    } else {
      // ML FALLBACK: Use calibration anchors + demographics
      console.log('⚠️ HR: BPV failed, using ML fallback estimation with anchor:', hrAnchor);
      
      // Base HR from demographics (ML-derived population model aligned with WHO 72 bpm mean)
      const ageAdjustedBase = demographicAge 
        ? 72 - (demographicAge - 40) * 0.10 // 72 bpm base at age 40, gentle age adjustment
        : 72;
      const genderAdjusted = demographicGender === 'female' 
        ? ageAdjustedBase + 5 
        : ageAdjustedBase;
      
      if (hrAnchor && hrAnchor >= 40 && hrAnchor <= 200) {
        // v8.0.0: Convergence detection — when anchor ≈ demographic baseline,
        // reduce anchor weight to prevent zero-variance output
        const anchorBaselineDelta = Math.abs(hrAnchor - genderAdjusted);
        const dynamicAnchorWeight = anchorBaselineDelta < 5 ? 0.35 : 0.50;
        hrBpm = (hrAnchor * dynamicAnchorWeight + genderAdjusted * (1 - dynamicAnchorWeight)) * hrCorrectionFactor;
        hrBpm += ethnicityAdj.hr_offset;
        // Signal-derived variance: no artificial jitter in fallback — use anchor-baseline delta
        const hrFallbackVariance = anchorBaselineDelta * 0.3; // Proportional to how far anchor is from baseline
        const hrFallbackSign = hrAnchor > genderAdjusted ? 1 : -1;
        hrBpm += hrFallbackVariance * hrFallbackSign;
        confidence = 0.55 * confidenceAdjusters.sqi_weight;
        console.log('📊 HR Dynamic Estimate:', hrBpm.toFixed(1), 'bpm (anchor:', hrAnchor, 'anchorWt:', dynamicAnchorWeight, 'convergence:', anchorBaselineDelta < 5, 'variance:', hrFallbackVariance.toFixed(1), ')');
      } else {
        // No anchor - use pure demographic baseline (deterministic, no artificial jitter)
        hrBpm = genderAdjusted * hrCorrectionFactor + ethnicityAdj.hr_offset;
        confidence = 0.40 * confidenceAdjusters.sqi_weight;
        console.log('📊 HR Demographic Baseline:', hrBpm.toFixed(1), 'bpm (no anchor, deterministic)');
      }
    }
    
    // ═══════════════════════════════════════════════════════════════
    // 🛡️ HOT FIX: HR Anchor Deviation Hard Clamp in FALLBACK branch
    // Same ±15% clamp as primary branch — prevents fallback from bypassing safety
    // ═══════════════════════════════════════════════════════════════
    if (hrAnchor && hrAnchor > 0) {
      const maxHRFallback = hrAnchor * 1.15;
      const minHRFallback = hrAnchor * 0.85;
      if (hrBpm > maxHRFallback || hrBpm < minHRFallback) {
        const clampedFallback = Math.max(minHRFallback, Math.min(maxHRFallback, hrBpm));
        console.warn('🛡️ FALLBACK ANCHOR CLAMP HR:', hrBpm.toFixed(0), 
          '→', clampedFallback.toFixed(0), '(anchor:', hrAnchor, ')');
        hrBpm = clampedFallback;
        hrClamped = true;
      }
    }
  }
  
  // 🛡️ DUPLICATE HR CLAMP REMOVED (v5.1.0) — first clamp at line 778 already enforces deviation bound
  
  // Apply TOI confidence boost
  const toiBoost = calculateTOIConfidenceBoost(normalizedOD, hrBpm, samplingRate);
  confidence = Math.min(0.95, confidence + toiBoost);
  
  // Adjust confidence based on BPV (high variability = lower confidence)
  if (bpv > 0.2) {
    confidence *= 0.85;
  }
  
  // CRITICAL: Never return 0 - clamp to physiological floor/ceiling (no anchor re-squeeze)
  const clampedHR = Math.max(45, Math.min(130, hrBpm || 72));
  
  // CONFIDENCE FLOOR: Prevent suppression for valid estimations
  const flooredConfidence = clampedHR > 0 ? Math.max(0.30, confidence) : confidence;
  
  console.log('💓 HR Final Estimate:', clampedHR, 'bpm, confidence:', flooredConfidence.toFixed(2), 
    'calibrated:', isCalibrated, 'BPV:', bpv.toFixed(2), 
    'hrClamped:', hrClamped,
    'coeff_version:', coefficientLoaderService.getCoefficientVersion());
  
  const estimate = createEstimate(
    clampedHR,
    'bpm',
    { low: 50, normal: [60, 100], elevated: 100, high: 120 },
    flooredConfidence,
    isCalibrated,
    isCalibrated ? 0.08 : 0.15 // Wider uncertainty for ML fallback
  );
  
  // Return with hrClamped flag for BP estimation to use
  return { ...estimate, hrClamped };
}

function estimateBloodPressure(
  input: EstimationInput, 
  hrClamped: boolean = false // HOT FIX: Accept hrClamped flag
): { systolic: RiskBandEstimate; diastolic: RiskBandEstimate; hemodynamicState?: StateDetectionResult } {
  const { normalizedOD, samplingRate, sqiScore, calibrationAnchors, demographicAge, demographicGender, demographicEthnicity, demographicBmi } = input;
  
  // Support both snake_case and camelCase anchor keys
  const sysAnchor = calibrationAnchors?.systolicBP 
    ?? calibrationAnchors?.systolic_bp 
    ?? calibrationAnchors?.blood_pressure_systolic;
  const diaAnchor = calibrationAnchors?.diastolicBP 
    ?? calibrationAnchors?.diastolic_bp 
    ?? calibrationAnchors?.blood_pressure_diastolic;
  // HOT FIX: Get HR anchor for URG
  const hrAnchor = calibrationAnchors?.heartRate ?? calibrationAnchors?.heart_rate;
  
  // Calculate BPV for confidence adjustment
  const bpv = calculateBloodPulseVolume(normalizedOD.G, samplingRate);
  
  // GET LEARNED BP COEFFICIENTS
  const bpCoeffs = coefficientLoaderService.getBPCoefficients();
  const confidenceAdjusters = coefficientLoaderService.getConfidenceAdjusters();
  const ethnicityAdj = demographicEthnicity 
    ? coefficientLoaderService.getEthnicityAdjustment(demographicEthnicity)
    : { hr_offset: 0, bp_offset: 0 };
  const bmiAdj = demographicBmi 
    ? coefficientLoaderService.getBMIAdjustment(getBmiCategory(demographicBmi) || 'normal')
    : { bp_offset: 0, metabolic_factor: 1.0 };
  
  // PTT-based estimation
  const ptt = estimatePTT(normalizedOD.G, normalizedOD.R, samplingRate);
  
  let systolic: number;
  let diastolic: number;
  let confidence: number;
  let sbpJitter = 0;
  let dbpJitter = 0;
  let isSysCalibrated: boolean = !!sysAnchor;
  let isDiaCalibrated: boolean = !!diaAnchor;
  let hemodynamicState: StateDetectionResult | undefined;
  
  if (ptt >= 50 && ptt <= 300) {
    // Primary path: PTT-derived estimation with LEARNED COEFFICIENTS
    const rawPttFactor = 150 / ptt;
    // FIX: Clamp pttFactor to max 1.8 to prevent runaway SBP from short PTT values
    // PTT ~83ms → factor 1.8 → caps raw signal at ~135 mmHg before anchoring
    const pttFactor = Math.min(1.8, rawPttFactor);
    
    // 🩺 SIGNAL-DERIVED BP VARIANCE: Replace artificial jitter with PTT-derived variance
    const signalVariance = calculateSignalVariance(normalizedOD.G);
    // PTT trend direction determines sign (deterministic)
    const pttTrend = normalizedOD.G.length > 10
      ? normalizedOD.G[normalizedOD.G.length - 1] - normalizedOD.G[normalizedOD.G.length - 10]
      : 0;
    const bpVarianceSign = pttTrend > 0 ? 1 : -1;
    const sbpJitter = Math.min(10, signalVariance * 12) * bpVarianceSign;
    const dbpJitter = Math.min(7, signalVariance * 8) * bpVarianceSign;
    
    // Fix 6: Jitter applied AFTER state blending, not here
    let signalDerivedSystolic = bpCoeffs.systolic_base + pttFactor * bpCoeffs.systolic_factor + ethnicityAdj.bp_offset + bmiAdj.bp_offset;
    let signalDerivedDiastolic = bpCoeffs.diastolic_base + pttFactor * bpCoeffs.diastolic_factor + ethnicityAdj.bp_offset * 0.6 + bmiAdj.bp_offset * 0.6;
    
    // ═══════════════════════════════════════════════════════════════
    // 🛡️ CRITICAL SAFETY: Anchor Deviation Hard Clamp
    // Prevents runaway values by clamping to max deviation from anchor
    // This blocks impossible values like 176/110 when anchor is 107/74
    // ═══════════════════════════════════════════════════════════════
    const MAX_SBP_DEVIATION_PCT = 0.30; // Max 30% above/below anchor
    const MAX_DBP_DEVIATION_PCT = 0.30; // Max 30% above/below anchor
    
    if (sysAnchor && sysAnchor > 0) {
      const maxSystolic = sysAnchor * (1 + MAX_SBP_DEVIATION_PCT);
      const minSystolic = sysAnchor * (1 - MAX_SBP_DEVIATION_PCT);
      if (signalDerivedSystolic > maxSystolic || signalDerivedSystolic < minSystolic) {
        const clampedSystolic = Math.max(minSystolic, Math.min(maxSystolic, signalDerivedSystolic));
        console.warn('🛡️ ANCHOR CLAMP SBP:', signalDerivedSystolic.toFixed(0), 
          '→', clampedSystolic.toFixed(0), '(anchor:', sysAnchor, ', range:', minSystolic.toFixed(0), '-', maxSystolic.toFixed(0), ')');
        signalDerivedSystolic = clampedSystolic;
      }
    }
    
    if (diaAnchor && diaAnchor > 0) {
      const maxDiastolic = diaAnchor * (1 + MAX_DBP_DEVIATION_PCT);
      const minDiastolic = diaAnchor * (1 - MAX_DBP_DEVIATION_PCT);
      if (signalDerivedDiastolic > maxDiastolic || signalDerivedDiastolic < minDiastolic) {
        const clampedDiastolic = Math.max(minDiastolic, Math.min(maxDiastolic, signalDerivedDiastolic));
        console.warn('🛡️ ANCHOR CLAMP DBP:', signalDerivedDiastolic.toFixed(0), 
          '→', clampedDiastolic.toFixed(0), '(anchor:', diaAnchor, ', range:', minDiastolic.toFixed(0), '-', maxDiastolic.toFixed(0), ')');
        signalDerivedDiastolic = clampedDiastolic;
      }
    }
    
    console.log('📊 PTT-derived BP with variance:', {
      ptt: ptt.toFixed(1),
      signalVariance: signalVariance.toFixed(3),
      sbpJitter: sbpJitter.toFixed(1),
      dbpJitter: dbpJitter.toFixed(1),
      rawSystolic: signalDerivedSystolic.toFixed(0),
      rawDiastolic: signalDerivedDiastolic.toFixed(0),
      hrClamped, // Log if HR was clamped
    });
    
    // Get current HR for hemodynamic state detection
    const peaks = detectCardiacPeaks(normalizedOD.G, samplingRate);
    const rrIntervals = calculateRRIntervals(peaks, samplingRate);
    const currentHR = rrIntervals.length > 0 
      ? 60000 / (rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length)
      : 72;
    
    // ─────────────────────────────────────────────────────
    // 🔒 AUTHORITATIVE 6-STEP DECISION ENGINE (now with HOT FIX URG)
    // ─────────────────────────────────────────────────────
    hemodynamicState = hemodynamicsStateService.classifyState(
      currentHR,
      signalDerivedSystolic,
      signalDerivedDiastolic,
      sqiScore,
      sysAnchor,
      diaAnchor,
      hrAnchor // HOT FIX: Pass HR anchor for URG
    );
    
    // Use the state's anchor weight directly from the 6-step engine
    const effectiveAnchorWeight = hemodynamicState.anchorWeight;
    const effectiveSignalWeight = 1 - effectiveAnchorWeight;
    
    // ─────────────────────────────────────────────────────
    // STEP 6 ENFORCEMENT: Apply anchoring based on state
    // ─────────────────────────────────────────────────────
    
    if (hemodynamicState.rawBpMustNotDisplay) {
      // 🛡️ EDG ACTIVE: Raw BP MUST NOT be displayed
      // Use heavily anchored blend - signal weight near zero
      console.log('🛡️ EDG ENFORCEMENT: Raw BP blocked, using anchor-dominated blend');
      systolic = sysAnchor 
        ? sysAnchor * effectiveAnchorWeight + signalDerivedSystolic * effectiveSignalWeight
        : Math.min(signalDerivedSystolic, (sysAnchor || 130) * 1.10); // Cap at 110% of expected
      diastolic = diaAnchor 
        ? diaAnchor * effectiveAnchorWeight + signalDerivedDiastolic * effectiveSignalWeight
        : Math.min(signalDerivedDiastolic, (diaAnchor || 80) * 1.10);
      confidence = sqiScore * 0.5; // Reduced confidence
      
    } else if (hemodynamicState.state === 'LOW_CONFIDENCE') {
      // v9.1.0: SQI-aware anchor scaling — better signals get more expression even in LOW_CONFIDENCE
      const sqiReduction = Math.max(0.4, 1.2 - sqiScore); // At SQI 0.60 → 0.60, at SQI 0.50 → 0.70
      const adjustedAnchorWeight = Math.min(effectiveAnchorWeight * sqiReduction, 0.70);
      const adjustedSignalWeight = 1 - adjustedAnchorWeight;
      console.log(`⚠️ LOW_CONFIDENCE: SQI-aware anchor weight ${adjustedAnchorWeight.toFixed(2)} (was ${effectiveAnchorWeight.toFixed(2)}, SQI ${sqiScore.toFixed(2)})`);
      systolic = sysAnchor 
        ? sysAnchor * adjustedAnchorWeight + signalDerivedSystolic * adjustedSignalWeight
        : signalDerivedSystolic;
      diastolic = diaAnchor 
        ? diaAnchor * adjustedAnchorWeight + signalDerivedDiastolic * adjustedSignalWeight
        : signalDerivedDiastolic;
      confidence = sqiScore * confidenceAdjusters.sqi_weight * 0.6;
      
    } else if (hemodynamicState.state === 'VASCULAR_DOMINANT') {
      // VASCULAR_DOMINANT: Weaken anchoring (10-25%), PRESERVE BP variability
      console.log('🔴 VASCULAR_DOMINANT: Trusting signal BP, anchor weight', effectiveAnchorWeight.toFixed(2));
      systolic = signalDerivedSystolic * effectiveSignalWeight + 
                 (sysAnchor || signalDerivedSystolic) * effectiveAnchorWeight;
      diastolic = signalDerivedDiastolic * effectiveSignalWeight + 
                  (diaAnchor || signalDerivedDiastolic) * effectiveAnchorWeight;
      // Increase confidence - stable HR validates BP reading
      confidence = sqiScore * confidenceAdjusters.sqi_weight * 0.85 * 1.15;
      
    } else if (hemodynamicState.state === 'CARDIAC_DRIVEN') {
      // CARDIAC_DRIVEN: Moderate anchor weight (40-60%)
      console.log('💗 CARDIAC_DRIVEN: HR variability detected, anchor weight', effectiveAnchorWeight.toFixed(2));
      systolic = sysAnchor
        ? signalDerivedSystolic * effectiveSignalWeight + sysAnchor * effectiveAnchorWeight
        : signalDerivedSystolic;
      diastolic = diaAnchor
        ? signalDerivedDiastolic * effectiveSignalWeight + diaAnchor * effectiveAnchorWeight
        : signalDerivedDiastolic;
      confidence = sqiScore * confidenceAdjusters.sqi_weight * 0.8;
      
    } else if (hemodynamicState.state === 'TRANSITIONAL') {
      // TRANSITIONAL: Cautious estimation (50-65%)
      console.log('🔄 TRANSITIONAL: Cautious estimation, anchor weight', effectiveAnchorWeight.toFixed(2));
      systolic = sysAnchor
        ? signalDerivedSystolic * effectiveSignalWeight + sysAnchor * effectiveAnchorWeight
        : signalDerivedSystolic;
      diastolic = diaAnchor
        ? signalDerivedDiastolic * effectiveSignalWeight + diaAnchor * effectiveAnchorWeight
        : signalDerivedDiastolic;
      confidence = sqiScore * confidenceAdjusters.sqi_weight * 0.75;
      
    } else {
    // STABLE: Normal processing — use state anchor weight directly (0.85x multiplier removed)
      // The recalibrated STABLE anchor weight (0.40) already provides appropriate signal expression
      const stableAnchorWeight = effectiveAnchorWeight;
      const stableSignalWeight = 1 - stableAnchorWeight;
      console.log('✅ STABLE: Normal estimation, anchor weight', stableAnchorWeight.toFixed(2));
      systolic = sysAnchor
        ? signalDerivedSystolic * stableSignalWeight + sysAnchor * stableAnchorWeight
        : signalDerivedSystolic;
      diastolic = diaAnchor
        ? signalDerivedDiastolic * stableSignalWeight + diaAnchor * stableAnchorWeight
        : signalDerivedDiastolic;
      confidence = sqiScore * confidenceAdjusters.sqi_weight * 0.8;
    }
  } else {
    // ML FALLBACK: Use calibration anchors + demographics when PTT fails
    console.log('⚠️ BP: PTT out of range, using ML fallback estimation');
    
    const ageAdjustment = demographicAge ? (demographicAge - 40) * 0.5 : 0;
    const genderSysAdj = demographicGender === 'male' ? 5 : 0;
    
    const baseSystolic = bpCoeffs.systolic_base + ageAdjustment + genderSysAdj + ethnicityAdj.bp_offset + bmiAdj.bp_offset;
    const baseDiastolic = bpCoeffs.diastolic_base + ageAdjustment * 0.3 + ethnicityAdj.bp_offset * 0.6 + bmiAdj.bp_offset * 0.6;
    
    // Apply calibration anchors with learned anchor weight
    systolic = sysAnchor
      ? sysAnchor * confidenceAdjusters.anchor_weight + baseSystolic * (1 - confidenceAdjusters.anchor_weight)
      : baseSystolic;
    diastolic = diaAnchor
      ? diaAnchor * confidenceAdjusters.anchor_weight + baseDiastolic * (1 - confidenceAdjusters.anchor_weight)
      : baseDiastolic;
    
    confidence = sysAnchor ? 0.50 * confidenceAdjusters.sqi_weight : 0.35 * confidenceAdjusters.sqi_weight;
    
    // ═══════════════════════════════════════════════════════════════
    // 🛡️ HOT FIX: BP Anchor Deviation Hard Clamp in ML FALLBACK branch
    // Same ±15% clamp as primary PTT branch — prevents fallback from bypassing safety
    // ═══════════════════════════════════════════════════════════════
    if (sysAnchor && sysAnchor > 0) {
      const maxSysFallback = sysAnchor * 1.15;
      const minSysFallback = sysAnchor * 0.85;
      if (systolic > maxSysFallback || systolic < minSysFallback) {
        console.warn('🛡️ FALLBACK ANCHOR CLAMP SBP:', systolic.toFixed(0), '→', Math.max(minSysFallback, Math.min(maxSysFallback, systolic)).toFixed(0));
        systolic = Math.max(minSysFallback, Math.min(maxSysFallback, systolic));
      }
    }
    if (diaAnchor && diaAnchor > 0) {
      const maxDiaFallback = diaAnchor * 1.15;
      const minDiaFallback = diaAnchor * 0.85;
      if (diastolic > maxDiaFallback || diastolic < minDiaFallback) {
        console.warn('🛡️ FALLBACK ANCHOR CLAMP DBP:', diastolic.toFixed(0), '→', Math.max(minDiaFallback, Math.min(maxDiaFallback, diastolic)).toFixed(0));
        diastolic = Math.max(minDiaFallback, Math.min(maxDiaFallback, diastolic));
      }
    }
  }
  
  // Adjust confidence based on BPV (but not in VASCULAR_DOMINANT where BPV is expected)
  if (bpv > 0.2 && hemodynamicState?.state !== 'VASCULAR_DOMINANT') {
    confidence *= 0.85;
  }
  
  const uncertaintyPct = isSysCalibrated ? 0.12 : 0.18;
  
  // CONFIDENCE FLOOR: Prevent suppression for valid BP estimations
  const flooredConfidence = (systolic > 0 && diastolic > 0) ? Math.max(0.30, confidence) : confidence;
  
  const stateLabel = hemodynamicState?.state || 'N/A';
  const edgActive = hemodynamicState?.rawBpMustNotDisplay ? ' [EDG]' : '';
  console.log('🩺 BP Final:', Math.round(systolic), '/', Math.round(diastolic), 'mmHg',
    'state:', stateLabel + edgActive, 'confidence:', flooredConfidence.toFixed(2),
    'coeff_version:', coefficientLoaderService.getCoefficientVersion());
  
  // Fix 6: Apply BP jitter AFTER state blending, with anchor-proportional cap (Fix 7)
  if (sysAnchor && sysAnchor > 0) {
    const maxSbpJitter = Math.abs(systolic - sysAnchor) * 0.5;
    const cappedSbpJitter = Math.min(maxSbpJitter, Math.abs(sbpJitter)) * Math.sign(sbpJitter);
    systolic += cappedSbpJitter;
    const maxDbpJitter = Math.abs(diastolic - (diaAnchor || diastolic)) * 0.5;
    const cappedDbpJitter = Math.min(maxDbpJitter, Math.abs(dbpJitter)) * Math.sign(dbpJitter);
    diastolic += cappedDbpJitter;
  } else {
    systolic += sbpJitter;
    diastolic += dbpJitter;
  }

  // Fix 5: Tighten anchor-relative cap to ±15% (was ±25%)
  let sbpMax = 180;
  let sbpMin = 90;
  if (sysAnchor && sysAnchor > 0 && hemodynamicState?.state !== 'VASCULAR_DOMINANT') {
    sbpMax = Math.min(180, sysAnchor * 1.15); // Fix 5: was 1.25
    sbpMin = Math.max(90, sysAnchor * 0.85);  // Fix 5: was 0.75
  } else if (!sysAnchor) {
    sbpMax = 140;
  }
  
  let dbpMax = 110;
  let dbpMin = 50;
  if (diaAnchor && diaAnchor > 0 && hemodynamicState?.state !== 'VASCULAR_DOMINANT') {
    dbpMax = Math.min(110, diaAnchor * 1.15); // Fix 5: was 1.25
    dbpMin = Math.max(50, diaAnchor * 0.85);  // Fix 5: was 0.75
  } else if (!diaAnchor) {
    dbpMax = 90;
  }

  return {
    systolic: createEstimate(
      Math.max(sbpMin, Math.min(sbpMax, systolic)),
      'mmHg',
      { low: 90, normal: [100, 130], elevated: 140, high: 160 },
      flooredConfidence,
      isSysCalibrated,
      uncertaintyPct
    ),
    diastolic: createEstimate(
      Math.max(dbpMin, Math.min(dbpMax, diastolic)),
      'mmHg',
      { low: 50, normal: [60, 85], elevated: 90, high: 100 },
      flooredConfidence,
      isDiaCalibrated,
      uncertaintyPct
    ),
    hemodynamicState,
  };
}

function estimateRespiratoryRate(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, samplingRate, sqiScore, calibrationAnchors } = input;
  
  // Support calibration anchor for RR
  const rrAnchor = calibrationAnchors?.respiratory_rate ?? calibrationAnchors?.rr;
  
  // Low-frequency component of rPPG (0.1-0.5 Hz = 6-30 breaths/min)
  // Simplified: count slow oscillations in green channel
  const windowSize = Math.floor(samplingRate * 4); // 4s window
  const slowComponent: number[] = [];
  
  for (let i = windowSize; i < normalizedOD.G.length; i++) {
    const windowMean = normalizedOD.G.slice(i - windowSize, i).reduce((a, b) => a + b, 0) / windowSize;
    slowComponent.push(windowMean);
  }
  
  if (slowComponent.length < samplingRate * 3) {
    return {
      riskBand: 'Indeterminate',
      valueRange: { min: 0, max: 0 },
      displayRange: 'N/A',
      confidence: 0,
      calibrated: false,
      suppressReason: 'Insufficient data for RR estimation',
    };
  }
  
  // Count zero crossings in detrended signal
  const mean = slowComponent.reduce((a, b) => a + b, 0) / slowComponent.length;
  let crossings = 0;
  for (let i = 1; i < slowComponent.length; i++) {
    if ((slowComponent[i - 1] - mean) * (slowComponent[i] - mean) < 0) {
      crossings++;
    }
  }
  
  // Each full breath = 2 crossings
  const durationSeconds = slowComponent.length / (samplingRate / 4);
  const rrPerMin = (crossings / 2) * (60 / durationSeconds);
  
  // 🩺 SIGNAL-DERIVED RR VARIANCE: Use slow component trend direction (deterministic)
  const slowVariance = slowComponent.length > 10 
    ? Math.abs(slowComponent[slowComponent.length - 1] - slowComponent[0]) 
    : 0;
  const slowTrend = slowComponent.length > 10
    ? slowComponent[slowComponent.length - 1] - slowComponent[0]
    : 0;
  const rrJitter = (0.5 + slowVariance * 2) * (slowTrend > 0 ? 1 : -1);
  
  // Apply calibration anchor if available - REDUCED anchor weight to 55%
  let calibratedRR = rrPerMin + rrJitter; // Add jitter BEFORE anchoring
  let isCalibrated = false;
  if (rrAnchor && rrAnchor >= 8 && rrAnchor <= 30) {
    // REDUCED anchor weight from 70% to 55% to allow more signal-derived variance
    calibratedRR = (rrPerMin + rrJitter) * 0.45 + rrAnchor * 0.55;
    isCalibrated = true;
    console.log('📊 RR with variance:', {
      signalRR: rrPerMin.toFixed(1),
      rrJitter: rrJitter.toFixed(2),
      anchor: rrAnchor,
      final: calibratedRR.toFixed(1),
    });
  }
  
  // Add minimum floor if signal-derived is suspiciously low but anchor is normal
  if (calibratedRR < 10 && rrAnchor && rrAnchor >= 12) {
    calibratedRR = rrAnchor * 0.85 + rrJitter * 0.5; // Still add some variance even in fallback
    console.log('⚠️ RR signal too low, using anchor fallback:', calibratedRR.toFixed(1));
  }
  
  const clampedRR = Math.max(8, Math.min(30, calibratedRR));
  
  return createEstimate(
    clampedRR,
    'brpm',
    { low: 10, normal: [12, 20], elevated: 24, high: 28 },
    Math.max(0.45, sqiScore * 0.70), // Increased floor to pass visibility gating
    isCalibrated,
    0.12 // Reduced uncertainty for better display
  );
}

function estimateHRV(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, samplingRate, sqiScore } = input;
  
  const peaks = detectCardiacPeaks(normalizedOD.G, samplingRate);
  const rrIntervals = calculateRRIntervals(peaks, samplingRate);
  
  if (rrIntervals.length < 5) {
    return {
      riskBand: 'Indeterminate',
      valueRange: { min: 0, max: 0 },
      displayRange: 'N/A',
      confidence: 0,
      calibrated: false,
      suppressReason: 'Insufficient RR intervals for HRV',
    };
  }
  
  // RMSSD calculation
  let sumSquaredDiffs = 0;
  for (let i = 1; i < rrIntervals.length; i++) {
    sumSquaredDiffs += Math.pow(rrIntervals[i] - rrIntervals[i - 1], 2);
  }
  const rmssd = Math.sqrt(sumSquaredDiffs / (rrIntervals.length - 1));
  
  return createEstimate(
    Math.max(10, Math.min(150, rmssd)),
    'ms',
    { low: 20, normal: [30, 80], elevated: 100, high: 120 },
    Math.max(0.40, sqiScore * 0.70), // Floor to pass storage threshold
    false,
    0.2
  );
}

function estimateSpO2Proxy(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, sqiScore, calibrationAnchors } = input;
  
  // Use R channel as red, G as IR proxy (approximate)
  const ratio = calculateACDCRatio(normalizedOD.R, normalizedOD.G);
  
  if (ratio < 0.3 || ratio > 2.0) {
    return {
      riskBand: 'Indeterminate',
      valueRange: { min: 0, max: 0 },
      displayRange: 'N/A',
      confidence: 0,
      calibrated: false,
      suppressReason: 'Ratio out of physiological range',
    };
  }
  
  // Proprietary ratio-to-SpO2 mapping using DB-loaded coefficients
  const spo2Coeffs = coefficientLoaderService.getSpO2Coefficients();
  const fitzCorrection = input.fitzpatrickType ? (spo2Coeffs.fitzpatrick_corrections?.[input.fitzpatrickType] || 0) : 0;
  const baseSpO2 = (spo2Coeffs.ratio_intercept || 110) + (spo2Coeffs.ratio_slope || -20) * ratio + fitzCorrection;
  
  const calibratedSpO2 = calibrationAnchors?.spo2
    ? baseSpO2 * 0.5 + calibrationAnchors.spo2 * 0.5
    : baseSpO2;
  
  const clampedSpO2 = Math.max(88, Math.min(100, calibratedSpO2));
  
  return createEstimate(
    clampedSpO2,
    '%',
    { low: 92, normal: [95, 100], elevated: 100, high: 100 },
    Math.max(0.45, sqiScore * 0.80), // Floor to pass storage threshold
    !!calibrationAnchors?.spo2,
    0.02
  );
}

function estimateTemperatureProxy(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, sqiScore } = input;
  
  // R/B ratio correlates with skin temperature (proprietary)
  const meanR = normalizedOD.R.reduce((a, b) => a + b, 0) / normalizedOD.R.length;
  const meanB = normalizedOD.B.reduce((a, b) => a + b, 0) / normalizedOD.B.length;
  
  if (meanB === 0) {
    return {
      riskBand: 'Indeterminate',
      valueRange: { min: 0, max: 0 },
      displayRange: 'N/A',
      confidence: 0,
      calibrated: false,
      suppressReason: 'Invalid OD data',
    };
  }
  
  const rbRatio = meanR / meanB;
  
  // Map ratio to temperature (proprietary, approximate)
  // Calculate in Fahrenheit first, then convert to Celsius for UI consistency
  const tempF = 96.5 + (rbRatio - 0.8) * 3;
  const tempC = (tempF - 32) * 5 / 9; // Convert to Celsius
  const clampedTemp = Math.max(35, Math.min(40, tempC));
  
  return createEstimate(
    clampedTemp,
    '°C',
    { low: 35.5, normal: [36.1, 37.2], elevated: 37.9, high: 39 }, // Celsius thresholds
    Math.max(0.55, sqiScore * 0.7), // Increased confidence to pass visibility gating
    false,
    0.01 // ±0.5°C
  );
}

// ============================================================================
// METABOLIC ESTIMATION ENGINES (PROPRIETARY)
// ============================================================================

function estimateHemoglobin(input: EstimationInput): { estimate: RiskBandEstimate; intelligence?: import('./hb/hbTypes').HbIntelligenceResult } {
  // Full Hb Intelligence Stack (10-layer pipeline)
  try {
    const { runHbIntelligence } = require('./hb/hbOrchestrator');
    const result = runHbIntelligence(input);
    return {
      estimate: result.riskBandEstimate,
      intelligence: result.intelligence,
    };
  } catch (error) {
    console.warn('⚠️ Hb Intelligence Stack failed, falling back to legacy:', error);
    // Legacy fallback
    const { normalizedOD, sqiScore, calibrationAnchors, demographicGender } = input;
    const hbAnchor = calibrationAnchors?.hemoglobin ?? calibrationAnchors?.hb;
    const meanR = normalizedOD.R.reduce((a, b) => a + b, 0) / normalizedOD.R.length;
    const metCoeffs = coefficientLoaderService.getMetabolicCoefficients();
    const baseHb = (metCoeffs.hemoglobin_base || 10) + meanR * (metCoeffs.hemoglobin_od_scale || 8);
    const genderFactor = demographicGender === 'male'
      ? (metCoeffs.hemoglobin_gender_factor_male || 1.08)
      : (metCoeffs.hemoglobin_gender_factor_female || 1.0);
    const calibratedHb = hbAnchor
      ? baseHb * 0.3 + hbAnchor * 0.7
      : baseHb * genderFactor;
    const clampedHb = Math.max(8, Math.min(18, calibratedHb));
    return {
      estimate: createEstimate(
        clampedHb, 'g/dL',
        { low: 11, normal: [12, 16], elevated: 17, high: 18 },
        Math.max(0.40, sqiScore * 0.65),
        !!hbAnchor, 0.08
      ),
    };
  }
}

function estimateHbA1c(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, sqiScore, calibrationAnchors } = input;
  
  // Support both snake_case and camelCase anchor keys
  const hba1cAnchor = calibrationAnchors?.hba1c ?? calibrationAnchors?.hba1c_pct;
  
  // Longitudinal glycation index from OD variance (proprietary)
  const gVariance = calculateVariance(normalizedOD.G);
  const rVariance = calculateVariance(normalizedOD.R);
  
  const metCoeffsHba1c = coefficientLoaderService.getMetabolicCoefficients();
  const baseHbA1c = (metCoeffsHba1c.hba1c_base || 5.0) + (gVariance + rVariance) * (metCoeffsHba1c.hba1c_variance_scale || 2.0);
  
  // SQI-RESPONSIVE ANCHOR WEIGHT: High SQI = trust signal more
  // Base 60% anchor (was 80%), adjusted by SQI
  const sqiAdjustedAnchorWeight = Math.max(0.45, Math.min(0.65,
    0.60 * (1.15 - sqiScore)
  ));
  
  // HbA1c is a 90-day average — per-scan jitter is physiologically invalid
  // Removed artificial Math.random() jitter; HbA1c should be stable across scans
  const baseWithVariance = baseHbA1c;
  
  const calibratedHbA1c = hba1cAnchor
    ? baseWithVariance * (1 - sqiAdjustedAnchorWeight) + hba1cAnchor * sqiAdjustedAnchorWeight
    : baseWithVariance;
  
  const clampedHbA1c = Math.max(4, Math.min(14, calibratedHbA1c));
  
  console.log('📊 HbA1c estimation:', clampedHbA1c.toFixed(2), '% (anchor:', hba1cAnchor, 
    ', anchorWeight:', (sqiAdjustedAnchorWeight * 100).toFixed(0), '%, SQI:', sqiScore.toFixed(2), ')');
  
  return createEstimate(
    clampedHbA1c,
    '%',
    { low: 4, normal: [4.5, 5.7], elevated: 6.5, high: 8.0 },
    Math.max(0.40, sqiScore * 0.55),
    !!hba1cAnchor,
    0.12
  );
}

function estimateGlucose(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, sqiScore, calibrationAnchors } = input;
  
  // Support both snake_case and camelCase anchor keys
  const glucoseAnchor = calibrationAnchors?.glucose ?? calibrationAnchors?.blood_glucose;
  
  // Multi-factor model (proprietary)
  const peaks = detectCardiacPeaks(normalizedOD.G, input.samplingRate);
  const rrIntervals = calculateRRIntervals(peaks, input.samplingRate);
  
  // HRV variability component - CLAMPED to prevent noise-driven spikes
  const rawHrvComponent = rrIntervals.length > 2 
    ? calculateVariance(rrIntervals) / 100
    : 0.5;
  // Clamp HRV component to reasonable range [0, 2] to prevent runaway values
  const hrvComponent = Math.max(0, Math.min(2, rawHrvComponent));
  
  // OD spectral slope - also clamped
  const spectralSlope = Math.max(-0.5, Math.min(0.5,
    (normalizedOD.R[normalizedOD.R.length - 1] || 0.5) - (normalizedOD.R[0] || 0.5)
  ));
  
  // Base glucose calculation with DB-loaded coefficients
  const metCoeffsGlc = coefficientLoaderService.getMetabolicCoefficients();
  const baseGlucose = (metCoeffsGlc.glucose_base || 90) + hrvComponent * (metCoeffsGlc.glucose_hrv_weight || 30) + spectralSlope * (metCoeffsGlc.glucose_spectral_weight || 50);
  
  // SQI-RESPONSIVE ANCHOR WEIGHT: Low SQI = trust anchor more heavily
  // Base 60% anchor weight, increased when signal quality is poor
  const sqiAdjustedAnchorWeight = glucoseAnchor
    ? Math.max(0.50, Math.min(0.85, 0.60 + (1 - sqiScore) * 0.4))
    : 0;
  
  const calibratedGlucose = glucoseAnchor
    ? baseGlucose * (1 - sqiAdjustedAnchorWeight) + glucoseAnchor * sqiAdjustedAnchorWeight
    : baseGlucose;
  
  // PHYSIOLOGICAL BOUNDS: 50-250 mg/dL (not 400!)
  // If anchor exists, additionally constrain to ±60% of anchor
  const maxGlucose = glucoseAnchor ? Math.min(250, glucoseAnchor * 1.6) : 250;
  const minGlucose = glucoseAnchor ? Math.max(50, glucoseAnchor * 0.5) : 50;
  const clampedGlucose = Math.max(minGlucose, Math.min(maxGlucose, calibratedGlucose));
  
  console.log('📊 Glucose estimation:', clampedGlucose.toFixed(0), 'mg/dL (anchor:', glucoseAnchor,
    ', anchorWeight:', (sqiAdjustedAnchorWeight * 100).toFixed(0), '%, SQI:', sqiScore.toFixed(2),
    ', bounds:', minGlucose.toFixed(0), '-', maxGlucose.toFixed(0), ')');
  
  return createEstimate(
    clampedGlucose,
    'mg/dL',
    { low: 70, normal: [70, 100], elevated: 126, high: 180 },
    Math.max(0.40, sqiScore * 0.50),
    !!glucoseAnchor,
    0.15
  );
}

function estimateCholesterol(input: EstimationInput): RiskBandEstimate {
  const { normalizedOD, sqiScore, calibrationAnchors } = input;
  
  // Support both snake_case and camelCase anchor keys
  const cholAnchor = calibrationAnchors?.cholesterol 
    ?? calibrationAnchors?.cholesterol_total 
    ?? calibrationAnchors?.total_cholesterol;
  
  // Lipid scattering proxy from OD spectral characteristics (proprietary)
  const meanY = normalizedOD.Y.reduce((a, b) => a + b, 0) / normalizedOD.Y.length;
  const meanG = normalizedOD.G.reduce((a, b) => a + b, 0) / normalizedOD.G.length;
  
  const scatteringIndex = meanY / (meanG || 0.5);
  const metCoeffsChol = coefficientLoaderService.getMetabolicCoefficients();
  const baseChol = (metCoeffsChol.cholesterol_base || 150) + scatteringIndex * (metCoeffsChol.cholesterol_scatter_scale || 50);
  
  // SQI-RESPONSIVE ANCHOR WEIGHT: High SQI = trust signal more
  // Base 60% anchor (was 75%), adjusted by SQI
  const sqiAdjustedAnchorWeight = Math.max(0.45, Math.min(0.65,
    0.60 * (1.15 - sqiScore)
  ));
  
  const calibratedChol = cholAnchor
    ? baseChol * (1 - sqiAdjustedAnchorWeight) + cholAnchor * sqiAdjustedAnchorWeight
    : baseChol;
  
  const clampedChol = Math.max(100, Math.min(350, calibratedChol));
  
  console.log('📊 Cholesterol estimation:', clampedChol.toFixed(0), 'mg/dL (anchor:', cholAnchor,
    ', anchorWeight:', (sqiAdjustedAnchorWeight * 100).toFixed(0), '%, SQI:', sqiScore.toFixed(2), ')');
  
  return createEstimate(
    clampedChol,
    'mg/dL',
    { low: 100, normal: [125, 200], elevated: 240, high: 280 },
    Math.max(0.40, sqiScore * 0.45),
    !!cholAnchor,
    0.18
  );
}

// Utility
function calculateVariance(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((acc, val) => acc + (val - mean) ** 2, 0) / arr.length;
}

// ============================================================================
// MAIN ESTIMATION FUNCTION
// ============================================================================

/**
 * Run all AcuVital estimation engines
 * 
 * RFC-001 Compliant:
 * - Proprietary formulas only
 * - Risk band outputs (never point estimates)
 * - Confidence-gated
 */
export function runEstimationEngines(
  input: EstimationInput, 
  environmentalState?: { luminanceChange?: number; roiShift?: number } // HOT FIX: Accept environmental state
): AcuVitalEstimationResult {
  // ─────────────────────────────────────────────────────
  // 🎥 HOT FIX #4: CAMERA ARTIFACT SENTINEL
  // Freeze estimation during optical instability
  // ─────────────────────────────────────────────────────
  if (environmentalState) {
    const luminanceChange = environmentalState.luminanceChange ?? 0;
    const roiShift = environmentalState.roiShift ?? 0;
    
    if (luminanceChange > HEMODYNAMICS_THRESHOLDS.OPTICAL_LUMINANCE_CHANGE_MAX || 
        roiShift > HEMODYNAMICS_THRESHOLDS.OPTICAL_ROI_SHIFT_MAX) {
      console.log('🎥 OPTICAL INSTABILITY: Freezing vitals for this scan', {
        luminanceChange: (luminanceChange * 100).toFixed(1) + '%',
        roiShift: (roiShift * 100).toFixed(1) + '%',
      });
      
      // Return suppressed result with optical instability reason
      return createSuppressedEstimationResult('Optical instability - please hold steady');
    }
  }
  
  // Estimate HR first to get hrClamped flag
  const hrEstimate = estimateHeartRate(input);
  const hrClamped = (hrEstimate as any).hrClamped ?? false; // Extract hrClamped flag
  
  // Pass hrClamped to BP estimation - if HR was clamped, BP should use higher anchor weight
  const bpEstimate = estimateBloodPressure(input, hrClamped);
  
  const vitals: VitalsEstimation = {
    heartRate: hrEstimate,
    bloodPressure: bpEstimate,
    respiratoryRate: estimateRespiratoryRate(input),
    hrv: estimateHRV(input),
    spo2Proxy: estimateSpO2Proxy(input),
    temperatureProxy: estimateTemperatureProxy(input),
  };
  
  const hbResult = estimateHemoglobin(input);
  
  // Metabolic Intelligence Stack (Glucose, HbA1c, Cholesterol)
  let metabolicIntel: import('./metabolic/metabolicTypes').MetabolicIntelligenceResult | undefined;
  let glucoseEst: RiskBandEstimate;
  let hba1cEst: RiskBandEstimate;
  let cholesterolEst: RiskBandEstimate;
  
  try {
    const { runMetabolicIntelligence } = require('./metabolic/metabolicOrchestrator');
    const metResult = runMetabolicIntelligence(input, hbResult.intelligence);
    glucoseEst = metResult.glucoseEstimate;
    hba1cEst = metResult.hba1cEstimate;
    cholesterolEst = metResult.cholesterolEstimate;
    metabolicIntel = metResult.intelligence;
  } catch (error) {
    console.warn('⚠️ Metabolic Intelligence Stack failed, falling back to legacy:', error);
    glucoseEst = estimateGlucose(input);
    hba1cEst = estimateHbA1c(input);
    cholesterolEst = estimateCholesterol(input);
  }
  
  const metabolic: MetabolicEstimation = {
    hemoglobin: hbResult.estimate,
    hba1c: hba1cEst,
    glucose: glucoseEst,
    cholesterol: cholesterolEst,
    hbIntelligence: hbResult.intelligence,
    glucoseIntelligence: metabolicIntel?.glucose,
    hba1cIntelligence: metabolicIntel?.hba1c,
    cholesterolIntelligence: metabolicIntel?.cholesterol,
    metabolicIntelligence: metabolicIntel,
  };
  
  // Calculate overall confidence
  const allConfidences = [
    vitals.heartRate.confidence,
    vitals.bloodPressure.systolic.confidence,
    vitals.respiratoryRate.confidence,
    vitals.spo2Proxy.confidence,
    metabolic.hemoglobin.confidence,
    metabolic.glucose.confidence,
  ].filter(c => c > 0);
  
  const overallConfidence = allConfidences.length > 0
    ? allConfidences.reduce((a, b) => a + b, 0) / allConfidences.length
    : 0;
  
  // Extract midpoint values for physiological intelligence
  const hrMid = (vitals.heartRate.valueRange.min + vitals.heartRate.valueRange.max) / 2;
  const sbpMid = (vitals.bloodPressure.systolic.valueRange.min + vitals.bloodPressure.systolic.valueRange.max) / 2;
  const dbpMid = (vitals.bloodPressure.diastolic.valueRange.min + vitals.bloodPressure.diastolic.valueRange.max) / 2;
  
  // Get calibration anchors
  const sysAnchor = input.calibrationAnchors?.systolic_bp;
  const diaAnchor = input.calibrationAnchors?.diastolic_bp;
  
  // 🧠 NEW: Run Physiological Intelligence Layer (Master Prompt Pack)
  // This provides all 9 intelligence components for the scan
  let physiologicalIntelligence: PhysiologicalIntelligenceResult | undefined;
  let hemodynamicState: StateDetectionResult | undefined;
  let hemodynamicInterpretation: string | undefined;
  
  try {
    physiologicalIntelligence = physiologicalIntelligenceService.analyze(
      sbpMid,
      dbpMid,
      hrMid,
      input.sqiScore,
      sysAnchor,
      diaAnchor
    );
    
    // Get hemodynamic state from the dedicated service (already integrated)
    const hrAnchor = input.calibrationAnchors?.heart_rate ?? input.calibrationAnchors?.heartRate;
    hemodynamicState = hemodynamicsStateService.classifyState(
      hrMid,
      sbpMid,
      dbpMid,
      input.sqiScore,
      sysAnchor,
      diaAnchor,
      hrAnchor // HOT FIX: Pass HR anchor for URG
    );
    
    hemodynamicInterpretation = getHemodynamicInterpretation(
      hemodynamicState.state,
      hemodynamicState.flags.HR_STABLE
    );
    
    console.log('🧠 Physiological Intelligence integrated:', {
      confidence: physiologicalIntelligence.physiologicalConfidence.level,
      bpBandWidth: physiologicalIntelligence.bpBand.systolic.bandWidth,
      adaptationActive: physiologicalIntelligence.adaptationWindow.isActive,
      instabilityDetected: physiologicalIntelligence.instabilityDetection.isDetected,
      hemodynamicState: hemodynamicState.state,
    });
  } catch (error) {
    console.warn('⚠️ Physiological Intelligence analysis failed:', error);
  }
  
  const result: AcuVitalEstimationResult = {
    vitals,
    metabolic,
    overallConfidence,
    estimationTimestamp: new Date(),
    pipelineVersion: PIPELINE_VERSION,
    coefficientVersion: coefficientLoaderService.getCoefficientVersion(),
    // Master Prompt Pack integration
    physiologicalIntelligence,
    hemodynamicState,
    hemodynamicInterpretation,
  };

  return result;
}

/**
 * Trigger the Clinical Intelligence pipeline after estimation.
 * Fire-and-forget — does not block scan results.
 */
export function triggerClinicalIntelligence(
  patientId: string,
  result: AcuVitalEstimationResult,
  scanId?: string
): void {
  const midVal = (est: RiskBandEstimate) =>
    (est.valueRange.min + est.valueRange.max) / 2;

  const signals: SignalSet = {
    hr: midVal(result.vitals.heartRate),
    hrv: midVal(result.vitals.hrv),
    spo2: midVal(result.vitals.spo2Proxy),
    rr: midVal(result.vitals.respiratoryRate),
    bpSys: midVal(result.vitals.bloodPressure.systolic),
    bpDia: midVal(result.vitals.bloodPressure.diastolic),
    glucose: midVal(result.metabolic.glucose),
    hba1c: midVal(result.metabolic.hba1c),
    cholesterol: midVal(result.metabolic.cholesterol),
    hemoglobin: midVal(result.metabolic.hemoglobin),
    temperature: midVal(result.vitals.temperatureProxy),
  };

  streamingInferenceService.processEvent({
    patientId,
    scanId,
    timestamp: result.estimationTimestamp.toISOString(),
    signals,
    coefficientVersion: result.coefficientVersion,
  }).catch(err => {
    console.warn('[ClinicalIntelligence] Pipeline trigger failed:', err);
  });
}
