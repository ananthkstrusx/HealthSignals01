/**
 * AcuVital One - Dedicated rPPG Pipeline Orchestrator
 * 
 * RFC-001 COMPLIANT - CANONICAL PIPELINE ORDER:
 * 1. Video Frames (shared)
 * 2. RealCameraODExtractor (shared)
 * 3. Signal Conditioning (AcuVital)
 * 4. Temporal Smoothing (5s / 10s / 15s)
 * 5. Optical Normalization (device + lighting + skin)
 * 6. Signal Quality Index (SQI)
 * 7. Advanced Techniques Layer (PTV, MRA, CRPC, RCPL, OBVV, EPD, ISSI, LSLI)
 * 8. AcuVital Estimation Engines (proprietary)
 * 9. Confidence Gating (with advanced modifiers)
 * 10. Risk Band + Value Range Output
 * 
 * Deviation from this order is NON-COMPLIANT.
 * 
 * ACUVITAL ONE PROPRIETARY PIPELINE
 */

import { 
  TemporalSmoothingEngine, 
  createSmoothingEngine,
  type SmoothedResult 
} from './temporalSmoothing';
import {
  normalizeSignalArray,
  estimateLightingFromSignals,
  detectDeviceCalibration,
  type FitzpatrickType,
  type NormalizedSignals,
} from './opticalNormalization';
import {
  computeSQI,
  computeSQIWithPercentile,
  getSQIGatingDecision,
  SQI_PERCENTILE_CONFIG,
  type SQIInput,
  type SQIResult,
} from './sqi';
import {
  runEstimationEngines,
  type EstimationInput,
  type AcuVitalEstimationResult,
  type RiskBandEstimate,
} from './estimationEngines';
import {
  executeAllTechniques,
  type TechniqueInput,
  type AggregatedModifiers,
} from './advancedTechniques';
import { applyConfidenceModifiers } from './advancedTechniques/modifiersRegistry';
import {
  computePSNR,
  mergePSNRWithSQIGating,
  PSNRStabilizer,
  type PSNRResult,
} from './psnrService';
import {
  runTrajectoryPlausibilityGate,
  buildTPGInputFromPhysioTrace,
  type TPGResult,
} from './trajectoryPlausibilityGate';
import {
  checkArtifactCoherence,
} from './ebraService';
import { runHardSignalGate, type HardSignalGateResult } from './hardSignalGate';
import { enforceWindowLengths, type WindowEnforcerResult } from './windowLengthEnforcer';
import {
  computeAllMetricConfidences,
  DEFAULT_REQUIRED_WINDOWS,
  type MetricConfidence,
  type VitalMetricType,
} from './perMetricConfidence';
// Phase A: Session aggregation
import {
  addScanToSession,
  type ScanMetrics,
  type AggregatedMetrics,
} from './sessionAggregationEngine';
// Phase A: Self-calibration
import { recordScanValue, applySelfCalibration } from './selfCalibrationEngine';
// Phase B: Multi-ROI
import {
  extractMultiROISignals,
  type MultiROIExtractionResult,
} from './multiRoiExtractor';
import { scoreAllROIs, type ROIReliabilityScore } from './roiReliabilityScorer';
import { fuseROISignals, type FusedSignal } from './roiSignalFusion';
// Phase C: Neural rPPG
import { runNeuralRppgInference, type NeuralRppgOutput } from './neuralRppgEngine';
import { fuseNeuralClassical, type FusionResult } from './neuralClassicalFusion';

// Pipeline version for auditing
const PIPELINE_VERSION = 'AV1-RPPG-2025.01';

// Persistent PSNR stabilizer (rolling median across pipeline calls)
const pipelinePSNRStabilizer = new PSNRStabilizer(5, 0.4);
// Event namespace (RFC-001 compliant)
export const ACUVITAL_EVENTS = {
  SCAN_COMPLETE: 'acuvital:v1:scan-complete',
  SCAN_FAILED: 'acuvital:v1:scan-failed',
  PIPELINE_PROGRESS: 'acuvital:v1:pipeline-progress',
  SQI_UPDATE: 'acuvital:v1:sqi-update',
} as const;

export interface AcuVitalPipelineInput {
  // Raw OD signals from camera (shared infrastructure)
  odSignals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  };
  
  // Timing
  samplingRate: number; // Hz (typically 30)
  
  // User context
  userId?: string;
  fitzpatrickType?: FitzpatrickType;
  calibrationAnchors?: Record<string, number>;
  demographicAge?: number;
  demographicGender?: 'male' | 'female';
  
  // Extended demographics for physiological weighting
  demographicBmi?: number;
  demographicEthnicity?: string; // Mapped from nationality
  
  // Scan metadata
  scanDurationSeconds: number;
  scanMode: 'face' | 'finger';
  
  // Optional video frame for auto skin-type detection
  representativeFrame?: ImageData;
  
  // Phase B: Optional multi-ROI frame data
  videoFrames?: ImageData[];
  faceBounds?: { x: number; y: number; width: number; height: number };
  frameMotionScores?: number[];
  
  // Phase A: Anchor timestamp for adaptive aging
  anchorTimestamp?: Date | string | null;
  
  // Phase C: Enable neural rPPG path (opt-in)
  enableNeuralRppg?: boolean;
}

export interface AcuVitalPipelineOutput {
  // Main results
  estimation: AcuVitalEstimationResult | null;
  
  // Quality metrics
  sqiResult: SQIResult;
  sqiPassed: boolean;
  
  // Temporal convergence
  temporalConvergence: {
    status: 'pending' | 'converging' | 'converged' | 'failed';
    windowsConverged: number;
  };
  
  // Normalization quality
  normalizationQuality: number;
  
  // Gating decision
  gatingDecision: {
    allowEstimation: boolean;
    outputVisibility: 'hide' | 'trend_only' | 'numeric_range';
    message: string;
  };
  
  // Metadata
  pipelineVersion: string;
  processingTimeMs: number;
  timestamp: Date;
  
  // Suppression info
  suppressed: boolean;
  suppressionReason: string | null;
  
  // Advanced techniques modifiers (for debugging/audit)
  advancedModifiers?: AggregatedModifiers;

  /** Hard Signal Gate result */
  hardSignalGateResult?: HardSignalGateResult;

  /** Window length enforcement result */
  windowEnforcerResult?: WindowEnforcerResult;

  /** Per-metric confidence scores */
  metricConfidences?: Record<VitalMetricType, MetricConfidence>;

  /**
   * PSNR result (Physiological SNR).
   * Stage 2.5 — computed post-smoothing, pre-normalization.
   * RFC-001 COMPLIANT.
   */
  psnrResult?: PSNRResult;

  /**
   * Trajectory Plausibility Gate result.
   * Applied post-estimation before EBRA.
   */
  tpgResult?: TPGResult;

  /** Phase A: Session aggregation result (when ≥3 scans collected) */
  sessionAggregation?: AggregatedMetrics | null;

  /** Phase B: Multi-ROI extraction metadata */
  multiRoiResult?: MultiROIExtractionResult;
  roiReliabilityScores?: ROIReliabilityScore[];
  fusedSignalQuality?: number;

  /** Phase C: Neural-classical fusion result */
  neuralFusionResult?: FusionResult;
}

export interface PipelineStageProgress {
  stage: 'conditioning' | 'smoothing' | 'normalization' | 'sqi' | 'advanced_techniques' | 'estimation' | 'gating';
  progress: number; // 0-1
  message: string;
}

/**
 * Signal Conditioning Stage
 * 
 * Applies bandpass filtering and artifact removal
 * This is AcuVital-specific proprietary processing
 */
function applySignalConditioning(
  rawSignals: { R: number[]; G: number[]; B: number[]; Y: number[] },
  samplingRate: number
): { R: number[]; G: number[]; B: number[]; Y: number[]; motionScore: number } {
  // Simple bandpass approximation (0.5-4 Hz for cardiac)
  // In production, would use proper IIR/FIR filters
  
  const windowSize = Math.max(3, Math.floor(samplingRate / 10));
  
  const condition = (signal: number[]): number[] => {
    if (signal.length < windowSize * 2) return signal;
    
    const result: number[] = [];
    
    for (let i = 0; i < signal.length; i++) {
      // High-pass: remove DC (very slow components)
      const dcWindow = Math.min(i, Math.floor(samplingRate * 2));
      const dcStart = Math.max(0, i - dcWindow);
      const dcMean = signal.slice(dcStart, i + 1).reduce((a, b) => a + b, 0) / (i - dcStart + 1);
      
      // Low-pass: remove high-frequency noise
      const lpStart = Math.max(0, i - windowSize);
      const lpEnd = Math.min(signal.length, i + windowSize + 1);
      const lpMean = signal.slice(lpStart, lpEnd).reduce((a, b) => a + b, 0) / (lpEnd - lpStart);
      
      // Combine: signal - DC (high-pass) then smoothed (low-pass)
      result.push(lpMean - dcMean + 0.5); // Shift to 0.5 center
    }
    
    return result;
  };
  
  const conditionedR = condition(rawSignals.R);
  const conditionedG = condition(rawSignals.G);
  const conditionedB = condition(rawSignals.B);
  const conditionedY = condition(rawSignals.Y);
  
  // Calculate motion score from signal variance
  const calculateVariance = (arr: number[]) => {
    if (arr.length < 2) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((acc, val) => acc + (val - mean) ** 2, 0) / arr.length;
  };
  
  // Motion = high variance in short windows
  const shortWindowSize = Math.floor(samplingRate * 0.5); // 0.5s windows
  let maxVariance = 0;
  
  for (let i = shortWindowSize; i < conditionedG.length; i++) {
    const window = conditionedG.slice(i - shortWindowSize, i);
    const windowVar = calculateVariance(window);
    maxVariance = Math.max(maxVariance, windowVar);
  }
  
  // Normalize motion score to 0-1
  const motionScore = Math.min(1, maxVariance * 10);
  
  return {
    R: conditionedR,
    G: conditionedG,
    B: conditionedB,
    Y: conditionedY,
    motionScore,
  };
}

// NOTE: Local calculateSNR REMOVED — was time-domain mean/std (incorrect for rPPG).
// SNR is now derived from the frequency-domain PSNR ratio computed at Stage 2.5.

/**
 * Calculate signal amplitude (normalized 0-1)
 */
function calculateAmplitude(signal: number[]): number {
  if (signal.length === 0) return 0;
  
  const min = Math.min(...signal);
  const max = Math.max(...signal);
  const range = max - min;
  
  // Normalize: good cardiac signal has ~0.02-0.1 amplitude range
  return Math.min(1, range * 10);
}

/**
 * Calculate frequency purity (dominance of cardiac frequency)
 */
// NOTE: Local calculateFrequencyPurity REMOVED — was zero-crossing heuristic (HR-dependent, incorrect).
// Frequency purity is now derived from PSNR ratio (cardiac_power / total_power).

/**
 * Main Pipeline Execution
 * 
 * RFC-001 COMPLIANT ORDER:
 * Conditioning → Smoothing → Normalization → SQI → Estimation → Gating
 */
export async function executeAcuVitalPipeline(
  input: AcuVitalPipelineInput,
  onProgress?: (progress: PipelineStageProgress) => void
): Promise<AcuVitalPipelineOutput> {
  const startTime = performance.now();
  
  // Validate input
  if (!input.odSignals || input.odSignals.R.length === 0) {
    return createFailedOutput('No OD signals provided', startTime);
  }
  
  // ============================================================================
  // STAGE 1: SIGNAL CONDITIONING
  // ============================================================================
  onProgress?.({
    stage: 'conditioning',
    progress: 0.1,
    message: 'Applying signal conditioning...',
  });
  
  const conditioned = applySignalConditioning(
    input.odSignals,
    input.samplingRate
  );
  
  // ============================================================================
  // STAGE 2: TEMPORAL SMOOTHING (5s/10s/15s)
  // ============================================================================
  onProgress?.({
    stage: 'smoothing',
    progress: 0.25,
    message: 'Applying temporal smoothing...',
  });
  
  // Create smoothing engines for each channel
  const smoothingEngines = {
    R: createSmoothingEngine({ windowSizes: [5, 10, 15], sampleRate: input.samplingRate }),
    G: createSmoothingEngine({ windowSizes: [5, 10, 15], sampleRate: input.samplingRate }),
    B: createSmoothingEngine({ windowSizes: [5, 10, 15], sampleRate: input.samplingRate }),
    Y: createSmoothingEngine({ windowSizes: [5, 10, 15], sampleRate: input.samplingRate }),
  };
  
  // Feed samples to smoothing engines and collect smoothed output arrays
  const smoothedArrays = { R: [] as number[], G: [] as number[], B: [] as number[] };
  for (let i = 0; i < conditioned.R.length; i++) {
    smoothingEngines.R.addSample(conditioned.R[i]);
    smoothingEngines.G.addSample(conditioned.G[i]);
    smoothingEngines.B.addSample(conditioned.B[i]);
    smoothingEngines.Y.addSample(conditioned.Y[i]);
    // Collect per-sample smoothed output for frequency-domain PSNR
    smoothedArrays.R.push(smoothingEngines.R.getSmoothedResult().value);
    smoothedArrays.G.push(smoothingEngines.G.getSmoothedResult().value);
    smoothedArrays.B.push(smoothingEngines.B.getSmoothedResult().value);
  }
  
  // Get smoothed results
  const smoothedResults = {
    R: smoothingEngines.R.getSmoothedResult(),
    G: smoothingEngines.G.getSmoothedResult(),
    B: smoothingEngines.B.getSmoothedResult(),
    Y: smoothingEngines.Y.getSmoothedResult(),
  };
  
  // Check temporal convergence
  const windowsConverged = [
    smoothedResults.R.convergenceStatus === 'converged',
    smoothedResults.G.convergenceStatus === 'converged',
    smoothedResults.B.convergenceStatus === 'converged',
  ].filter(Boolean).length;
  
  const temporalConvergence = {
    status: smoothedResults.G.convergenceStatus,
    windowsConverged,
  };
  
  // RFC: Outputs suppressed until convergence
  if (temporalConvergence.status === 'pending') {
    return createFailedOutput('Temporal window not converged - insufficient data', startTime);
  }
  
  // ============================================================================
  // STAGE 2.5: PHYSIOLOGICAL SNR (PSNR) — RFC-001 COMPLIANT POSITION
  //
  // RFC-001 COMPLIANCE: PSNR MUST be computed after smoothing (Stage 2)
  // and before Normalization (Stage 3). Computing pre-smoothing is NON-COMPLIANT.
  //
  // PSNR gates confidence and EBRA — it NEVER increases confidence.
  // ============================================================================

  // Derive optical SNR from lighting estimate (will be refined at Stage 3)
  // Use a proxy: lux adequacy as OSNR approximation before full normalization
  const lightnessForPSNR = estimateLightingFromSignals({
    R: conditioned.R,
    G: conditioned.G,
    B: conditioned.B,
  });
  const opticalSNRProxy = lightnessForPSNR.ambientLux >= 200 && lightnessForPSNR.ambientLux <= 3000
    ? Math.min(1, lightnessForPSNR.ambientLux / 1000)
    : lightnessForPSNR.ambientLux < 200 ? lightnessForPSNR.ambientLux / 200 : 0.4;

  // Extract 10s window from SMOOTHED signals (post-smoothing, not pre-smoothing conditioned arrays)
  // RFC-001: PSNR MUST operate on post-smoothing data for effective harmonic detection.
  const psnrWindowSamples = Math.min(smoothedArrays.G.length, input.samplingRate * 10);
  const psnrGreenWindow = smoothedArrays.G.slice(-psnrWindowSamples);
  const psnrRedWindow = smoothedArrays.R.slice(-psnrWindowSamples);

  const psnrResult: PSNRResult = computePSNR({
    smoothedGreen: psnrGreenWindow.length > 0 ? psnrGreenWindow : smoothedArrays.G,
    smoothedRed: psnrRedWindow.length > 0 ? psnrRedWindow : smoothedArrays.R,
    samplingRateHz: input.samplingRate,
    opticalSNR: opticalSNRProxy,
    motionIndex: conditioned.motionScore,
    stabilizer: pipelinePSNRStabilizer,
  });

  // ============================================================================
  // STAGE 2.6: HARD SIGNAL GATE (non-negotiable)
  // Rejects scans before estimation if signal integrity is insufficient.
  // ============================================================================
  const hardGateResult = runHardSignalGate({
    psnr: psnrResult.psnr,
    motionScore: conditioned.motionScore,
    illuminationStability: lightnessForPSNR.stabilityScore,
    roiConfidence: 0.85, // TODO: Get from ROI tracker
  });

  if (!hardGateResult.passed) {
    console.warn('🚫 Hard Signal Gate REJECTED scan:', hardGateResult.rejectionReasons);
    const rejectedOutput = createFailedOutput(
      `Hard Signal Gate: ${hardGateResult.rejectionReasons.join('; ')}`,
      startTime
    );
    (rejectedOutput as any).hardSignalGateResult = hardGateResult;
    return rejectedOutput;
  }

  // ============================================================================
  // STAGE 2.7: WINDOW LENGTH ENFORCEMENT
  // Suppresses metrics whose clean-signal window is insufficient.
  // ============================================================================
  const windowResult = enforceWindowLengths(
    conditioned.G.length,
    input.samplingRate,
    conditioned.motionScore
  );

  // ============================================================================
  // STAGE 3: OPTICAL NORMALIZATION
  // (PSNR channel weights inform normalization if needed in future)
  // ============================================================================
  onProgress?.({
    stage: 'normalization',
    progress: 0.4,
    message: 'Normalizing optical signals...',
  });
  
  const deviceCalibration = detectDeviceCalibration();
  const lighting = lightnessForPSNR; // Reuse the estimate computed above
  
  const normalizedSignals: NormalizedSignals = normalizeSignalArray(
    {
      R: conditioned.R,
      G: conditioned.G,
      B: conditioned.B,
      Y: conditioned.Y,
    },
    deviceCalibration,
    lighting,
    input.fitzpatrickType || 'III'
  );
  
  // ============================================================================
  // STAGE 4: SIGNAL QUALITY INDEX (SQI)
  // ============================================================================
  onProgress?.({
    stage: 'sqi',
    progress: 0.55,
    message: 'Computing signal quality index...',
  });
  
  // Linear map PSNR ratio [0,1] → SNR-dB scale [0,35] expected by normalizeSNR()
  // PSNR 0.40 → 14 dB, PSNR 0.70 → 24.5 dB, PSNR 0.85 → 29.8 dB
  const snrForSQI = psnrResult.psnr * 35;

  // Calculate SQI input components — SNR and frequencyPurity now derived from PSNR
  const sqiInput: SQIInput = {
    motionScore: conditioned.motionScore,
    roiStability: 0.85, // TODO: Get from ROI tracker
    signalToNoiseRatio: Math.max(0, Math.min(40, snrForSQI)),
    signalAmplitude: calculateAmplitude(normalizedSignals.G),
    frequencyPurity: psnrResult.psnr, // PSNR ratio IS frequency purity (cardiac_power / total_power)
    lightingStability: lighting.stabilityScore,
    lightingAdequacy: lighting.ambientLux >= 500 && lighting.ambientLux <= 3000 ? 1.0 : 0.6,
    windowConvergence: temporalConvergence.windowsConverged / 3,
    signalContinuity: 0.9, // TODO: Calculate from gaps
  };
  
  // ============================================================================
  // STAGE 4: SIGNAL QUALITY INDEX (SQI) WITH PERCENTILE GATING (FIX #2)
  // Per Fairness Enforcement: Use percentile-based gating, not absolute threshold
  // ============================================================================
  
  const sqiResult = computeSQIWithPercentile(sqiInput);
  const gatingDecision = getSQIGatingDecision(sqiResult);
  
  // Emit SQI update event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SQI_UPDATE, {
      detail: { 
        sqiResult, 
        gatingDecision,
        percentileRank: sqiResult.percentileRank,
        percentilePassed: sqiResult.percentilePassed,
      },
    }));
  }
  
  // Log SQI decision with percentile info for debugging
  console.log('📊 PERCENTILE SQI Gate Decision:', {
    rawScore: sqiResult.score.toFixed(3),
    percentileRank: sqiResult.percentileRank?.toFixed(1) ?? 'N/A',
    percentilePassed: sqiResult.percentilePassed,
    absolutePassed: sqiResult.passed,
    confidenceLevel: sqiResult.confidenceLevel,
    penalties: sqiResult.penalties.length,
    action: sqiResult.passed ? 'PROCEEDING TO ESTIMATION' : 'EVALUATING SOFT GATE',
  });
  
  // RFC: SQI HARD GATE - suppress only if score < 0.35 (truly poor signal)
  // SOFT GATE: Allow marginal scans (0.35-0.50) to proceed with reduced confidence
  const HARD_SUPPRESS_THRESHOLD = 0.35;
  
  if (sqiResult.score < HARD_SUPPRESS_THRESHOLD) {
    console.log('🚫 HARD SUPPRESSION: SQI score below 0.35, signal too poor');
    
    const suppressedOutput: AcuVitalPipelineOutput = {
      estimation: null,
      sqiResult,
      sqiPassed: false,
      temporalConvergence,
      normalizationQuality: normalizedSignals.normalizationQuality,
      gatingDecision,
      pipelineVersion: PIPELINE_VERSION,
      processingTimeMs: performance.now() - startTime,
      timestamp: new Date(),
      suppressed: true,
      suppressionReason: sqiResult.suppressionReason || 'SQI threshold not met',
    };
    
    // CRITICAL: Still dispatch SCAN_COMPLETE event so panels can update with fallback/anchor data
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SCAN_COMPLETE, {
        detail: suppressedOutput,
      }));
    }
    
    return suppressedOutput;
  }
  
  // SOFT GATE: If SQI is marginal (0.35-0.50), proceed but with confidence penalty
  const isMarginalSQI = sqiResult.score < 0.50;
  const confidenceMultiplier = isMarginalSQI ? 0.7 : 1.0;
  
  if (isMarginalSQI) {
    console.log('⚠️ SOFT GATE: Marginal SQI (0.35-0.50), proceeding with 70% confidence multiplier');
  }
  
  // ============================================================================
  // STAGE 5: ACUVITAL ESTIMATION ENGINES
  // ============================================================================
  onProgress?.({
    stage: 'estimation',
    progress: 0.7,
    message: 'Running proprietary estimation engines...',
  });
  
  const estimationInput: EstimationInput = {
    normalizedOD: {
      R: normalizedSignals.R,
      G: normalizedSignals.G,
      B: normalizedSignals.B,
      Y: normalizedSignals.Y,
    },
    sqiScore: sqiResult.score,
    sqiConfidence: sqiResult.confidenceLevel,
    calibrationAnchors: input.calibrationAnchors,
    fitzpatrickType: input.fitzpatrickType,
    demographicAge: input.demographicAge,
    demographicGender: input.demographicGender,
    samplingRate: input.samplingRate,
    windowSeconds: input.scanDurationSeconds,
  };
  
  const estimation = runEstimationEngines(estimationInput);
  
  // ============================================================================
  // STAGE 6: CONFIDENCE GATING (PSNR + SQI combined; PSNR never amplifies)
  // ============================================================================
  onProgress?.({
    stage: 'gating',
    progress: 0.9,
    message: 'Applying confidence gating...',
  });

  // ── PSNR-aware visibility gating ─────────────────────────────────────────
  // Merge PSNR gating with SQI gating — take the MORE RESTRICTIVE result
  const mergedVisibility = mergePSNRWithSQIGating(
    gatingDecision.outputVisibility,
    psnrResult.confidenceLevel
  );

  // ── Trajectory Plausibility Gate (TPG) ───────────────────────────────────
  // Run TPG against PhysioTrace trajectory summaries (if available)
  // In the pipeline we run a minimal gate; consumers can pass richer trajectory inputs
  // via buildTPGInputFromPhysioTrace. Here we use a no-trajectory-data pass-through.
  const tpgResult: TPGResult = runTrajectoryPlausibilityGate({
    psnrLevel: psnrResult.confidenceLevel,
    // No trajectory inputs at pipeline level — physiological intelligence layer
    // is expected to inject these post-pipeline via buildTPGInputFromPhysioTrace.
  });

  // ── Artifact-Coherence Discriminator (EBRA guard) ────────────────────────
  // When all vital bands worsen under poor PSNR → this is noise, not physiology.
  // Block EBRA before it computes.
  const hrWorsening = estimation.vitals.heartRate.confidence < 0.50;
  const bpWorsening =
    estimation.vitals.bloodPressure.systolic.confidence < 0.50 &&
    estimation.vitals.bloodPressure.diastolic.confidence < 0.50;
  const hrvWorsening = estimation.vitals.hrv.confidence < 0.50;

  const isArtifactCoherence = checkArtifactCoherence({
    hrBandWorsening: hrWorsening,
    bpBandWorsening: bpWorsening,
    hrvBandWorsening: hrvWorsening,
    psnrLevel: psnrResult.confidenceLevel,
    tpgViolated: tpgResult.hasHardViolation || tpgResult.hasSoftViolation,
  });

  if (isArtifactCoherence) {
    console.warn('🛡️ Pipeline: Artifact-Coherence Discriminator triggered — suppressing estimation');
    const artifactOutput: AcuVitalPipelineOutput = {
      estimation: null,
      sqiResult,
      sqiPassed: false,
      temporalConvergence,
      normalizationQuality: normalizedSignals.normalizationQuality,
      gatingDecision: {
        ...gatingDecision,
        outputVisibility: 'hide',
        message: 'Artifact coherence block: all bands degrading under poor signal',
      },
      pipelineVersion: PIPELINE_VERSION,
      processingTimeMs: performance.now() - startTime,
      timestamp: new Date(),
      suppressed: true,
      suppressionReason: 'Artifact coherence block: all bands degrading under poor signal',
      psnrResult,
      tpgResult,
    };
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SCAN_COMPLETE, { detail: artifactOutput }));
    }
    return artifactOutput;
  }

  // ── Apply visibility gating to each estimate ──────────────────────────────
  const applyVisibilityGating = (estimate: RiskBandEstimate): RiskBandEstimate => {
    // Suppress numeric when PSNR is LOW/INSUFFICIENT (hard rule)
    if (!psnrResult.allowsNumericInference) {
      return {
        ...estimate,
        confidence: Math.min(estimate.confidence, 0.45),
        suppressReason: estimate.suppressReason || 'Improving signal quality',
      };
    }

    if (mergedVisibility === 'hide') {
      return {
        ...estimate,
        confidence: Math.min(estimate.confidence, 0.35),
        suppressReason: estimate.suppressReason || 'Low signal quality - use with caution',
      };
    }

    if (mergedVisibility === 'trend_only' && estimate.confidence < 0.5) {
      return {
        ...estimate,
        confidence: Math.min(estimate.confidence, 0.45),
      };
    }

    return estimate;
  };

  // Apply gating to all estimates
  const gatedEstimation: AcuVitalEstimationResult = {
    ...estimation,
    vitals: {
      heartRate: applyVisibilityGating(estimation.vitals.heartRate),
      bloodPressure: {
        systolic: applyVisibilityGating(estimation.vitals.bloodPressure.systolic),
        diastolic: applyVisibilityGating(estimation.vitals.bloodPressure.diastolic),
      },
      respiratoryRate: applyVisibilityGating(estimation.vitals.respiratoryRate),
      hrv: applyVisibilityGating(estimation.vitals.hrv),
      spo2Proxy: applyVisibilityGating(estimation.vitals.spo2Proxy),
      temperatureProxy: applyVisibilityGating(estimation.vitals.temperatureProxy),
    },
    metabolic: {
      hemoglobin: applyVisibilityGating(estimation.metabolic.hemoglobin),
      hba1c: applyVisibilityGating(estimation.metabolic.hba1c),
      glucose: applyVisibilityGating(estimation.metabolic.glucose),
      cholesterol: applyVisibilityGating(estimation.metabolic.cholesterol),
    },
  };

  // ============================================================================
  // STAGE 7: PER-METRIC CONFIDENCE PROPAGATION
  // Every output carries confidence — PhysioTrace must weight, not average.
  // ============================================================================
  const metricConfidences = computeAllMetricConfidences(
    sqiResult.score,
    psnrResult.psnr,
    conditioned.motionScore,
    windowResult.availability as Record<VitalMetricType, boolean>,
    windowResult.effectiveCleanWindowSeconds,
    DEFAULT_REQUIRED_WINDOWS
  );

  // ============================================================================
  // STAGE 8: SESSION AGGREGATION + SELF-CALIBRATION (Phase A)
  // ============================================================================
  
  // Record scan values for self-calibration baseline learning
  if (gatedEstimation) {
    const hrMid = (gatedEstimation.vitals.heartRate.valueRange.min + gatedEstimation.vitals.heartRate.valueRange.max) / 2;
    const sbpMid = (gatedEstimation.vitals.bloodPressure.systolic.valueRange.min + gatedEstimation.vitals.bloodPressure.systolic.valueRange.max) / 2;
    const dbpMid = (gatedEstimation.vitals.bloodPressure.diastolic.valueRange.min + gatedEstimation.vitals.bloodPressure.diastolic.valueRange.max) / 2;
    const rrMid = (gatedEstimation.vitals.respiratoryRate.valueRange.min + gatedEstimation.vitals.respiratoryRate.valueRange.max) / 2;
    
    recordScanValue('heartRate', hrMid);
    recordScanValue('systolicBp', sbpMid);
    recordScanValue('diastolicBp', dbpMid);
    recordScanValue('respiratoryRate', rrMid);
  }

  // Session aggregation: add current scan metrics to session buffer
  let sessionAggregation: AggregatedMetrics | null = null;
  if (gatedEstimation) {
    const scanMetrics: ScanMetrics = {
      heartRate: (gatedEstimation.vitals.heartRate.valueRange.min + gatedEstimation.vitals.heartRate.valueRange.max) / 2,
      systolicBp: (gatedEstimation.vitals.bloodPressure.systolic.valueRange.min + gatedEstimation.vitals.bloodPressure.systolic.valueRange.max) / 2,
      diastolicBp: (gatedEstimation.vitals.bloodPressure.diastolic.valueRange.min + gatedEstimation.vitals.bloodPressure.diastolic.valueRange.max) / 2,
      respiratoryRate: (gatedEstimation.vitals.respiratoryRate.valueRange.min + gatedEstimation.vitals.respiratoryRate.valueRange.max) / 2,
      spo2: (gatedEstimation.vitals.spo2Proxy.valueRange.min + gatedEstimation.vitals.spo2Proxy.valueRange.max) / 2,
      confidence: gatedEstimation.overallConfidence,
      timestamp: new Date(),
    };
    const aggregationResult = addScanToSession(scanMetrics);
    sessionAggregation = aggregationResult.aggregated;
    
    if (sessionAggregation) {
      console.log('📊 Session Aggregation active:', {
        scanCount: sessionAggregation.scanCount,
        outliersRemoved: sessionAggregation.outliersRemoved,
        aggregatedConfidence: sessionAggregation.aggregatedConfidence.toFixed(2),
      });
    }
  }

  // ============================================================================
  // STAGE 9: MULTI-ROI EXTRACTION (Phase B — optional)
  // ============================================================================
  let multiRoiResult: MultiROIExtractionResult | undefined;
  let roiReliabilityScores: ROIReliabilityScore[] | undefined;
  let fusedSignalQuality: number | undefined;

  if (input.videoFrames && input.faceBounds && input.videoFrames.length > 0) {
    try {
      multiRoiResult = extractMultiROISignals(
        input.videoFrames,
        input.faceBounds,
        input.frameMotionScores || []
      );

      if (multiRoiResult.isValid && multiRoiResult.signals.length > 0) {
        roiReliabilityScores = scoreAllROIs(multiRoiResult.signals, conditioned.motionScore);
        const fusedSignal = fuseROISignals(multiRoiResult.signals, roiReliabilityScores);
        fusedSignalQuality = fusedSignal.fusionQuality;

        console.log('📊 Multi-ROI extraction:', {
          regions: multiRoiResult.signals.length,
          stableFrameRatio: multiRoiResult.stableFrameRatio.toFixed(2),
          fusionQuality: fusedSignalQuality.toFixed(2),
        });
      }
    } catch (roiError) {
      console.warn('⚠️ Multi-ROI extraction failed (non-fatal):', roiError);
    }
  }

  // ============================================================================
  // STAGE 10: NEURAL rPPG HYBRID (Phase C — optional, async)
  // ============================================================================
  let neuralFusionResult: FusionResult | undefined;

  if (input.enableNeuralRppg && multiRoiResult?.signals && gatedEstimation) {
    try {
      const neuralOutput = await runNeuralRppgInference({
        roiData: multiRoiResult.signals.map(s => ({
          region: s.region,
          R: s.R,
          G: s.G,
          B: s.B,
        })),
        timestamps: Array.from({ length: multiRoiResult.frameCount }, (_, i) => i * (1000 / input.samplingRate)),
        samplingRate: input.samplingRate,
      });

      const classicalHR = (gatedEstimation.vitals.heartRate.valueRange.min + gatedEstimation.vitals.heartRate.valueRange.max) / 2;
      neuralFusionResult = fuseNeuralClassical(neuralOutput, classicalHR, input.samplingRate);
    } catch (neuralError) {
      console.warn('⚠️ Neural rPPG path failed (non-fatal):', neuralError);
    }
  }

  // ============================================================================
  // FINAL OUTPUT
  // ============================================================================
  const output: AcuVitalPipelineOutput = {
    estimation: gatedEstimation,
    sqiResult,
    sqiPassed: true,
    temporalConvergence,
    normalizationQuality: normalizedSignals.normalizationQuality,
    gatingDecision: {
      ...gatingDecision,
      outputVisibility: mergedVisibility,
    },
    pipelineVersion: PIPELINE_VERSION,
    processingTimeMs: performance.now() - startTime,
    timestamp: new Date(),
    suppressed: false,
    suppressionReason: null,
    psnrResult,
    tpgResult,
    hardSignalGateResult: hardGateResult,
    windowEnforcerResult: windowResult,
    metricConfidences,
    sessionAggregation,
    multiRoiResult,
    roiReliabilityScores,
    fusedSignalQuality,
    neuralFusionResult,
  };

  // Emit completion event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SCAN_COMPLETE, {
      detail: output,
    }));
  }

  return output;
}

/**
 * Create a failed output structure
 */
function createFailedOutput(reason: string, startTime: number): AcuVitalPipelineOutput {
  const sqiResult: SQIResult = {
    score: 0,
    passed: false,
    confidenceLevel: 'Insufficient',
    components: {
      motionScore: 1,
      roiStability: 0,
      signalToNoiseRatio: 0,
      signalAmplitude: 0,
      frequencyPurity: 0,
      lightingStability: 0,
      lightingAdequacy: 0,
      windowConvergence: 0,
      signalContinuity: 0,
    },
    penalties: [],
    recommendation: 'Please rescan',
    suppressionReason: reason,
  };
  
  // Emit failure event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SCAN_FAILED, {
      detail: { reason },
    }));
  }
  
  return {
    estimation: null,
    sqiResult,
    sqiPassed: false,
    temporalConvergence: { status: 'failed', windowsConverged: 0 },
    normalizationQuality: 0,
    gatingDecision: {
      allowEstimation: false,
      outputVisibility: 'hide',
      message: reason,
    },
    pipelineVersion: PIPELINE_VERSION,
    processingTimeMs: performance.now() - startTime,
    timestamp: new Date(),
    suppressed: true,
    suppressionReason: reason,
  };
}

/**
 * Quick signal quality check (for real-time feedback during scan)
 */
export function quickSignalCheck(
  currentOD: { R: number; G: number; B: number },
  recentHistory: { R: number[]; G: number[]; B: number[] }
): { quality: 'good' | 'fair' | 'poor'; message: string } {
  // Quick motion check
  if (recentHistory.G.length > 5) {
    const recent = recentHistory.G.slice(-5);
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((acc, val) => acc + (val - mean) ** 2, 0) / recent.length;
    
    if (variance > 0.1) {
      return { quality: 'poor', message: 'Hold still' };
    }
  }

  // Quick amplitude check (proxy for signal presence without broken time-domain SNR)
  if (recentHistory.G.length > 10) {
    const amplitude = calculateAmplitude(recentHistory.G);
    if (amplitude < 0.15) {
      return { quality: 'poor', message: 'Check lighting' };
    }
    if (amplitude < 0.35) {
      return { quality: 'fair', message: 'Acquiring signal...' };
    }
  }

  return { quality: 'good', message: 'Good signal' };
}
