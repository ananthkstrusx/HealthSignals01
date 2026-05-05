/**
 * Confidence Intelligence Layer - Main Orchestrator
 * 
 * Coordinates all 9 modules to produce final confidence output
 * Runs asynchronously in background without blocking scan completion
 * 
 * Module 9: Velocity Damping (Master Deck Spec Compliance)
 */

import type {
  ConfidenceIntelligenceOutput,
  ConfidenceIntelligenceConfig,
  VitalsInput,
  BiomarkersInput,
  UserContext,
  SignalQualityConfidence,
  BiomarkerStabilityScore
} from './types';
import { DEFAULT_CONFIDENCE_CONFIG } from './types';

import {
  computeSignalQualityConfidence,
  extractROISignalData
} from './signalQualityConfidence';

import {
  computeAggregateTSI
} from './temporalStabilityIndex';

import {
  computePhysiologicalCoherence
} from './physiologicalCoherence';

import {
  computeCircadianAlignment
} from './circadianAlignment';

import {
  computePopulationFitConfidence
} from './populationFitConfidence';

import {
  computeAggregateBiomarkerStability,
  getAverageBiomarkerStability
} from './biomarkerStability';

import {
  computeFinalConfidenceScore,
  type ConfidenceComponents
} from './bayesianCalibration';

import {
  applyConfidenceGating,
  getNonDiagnosticDisclaimer
} from './confidenceGating';

import {
  computeVelocityDampingScore,
  type VelocityDampingResult
} from './velocityDamping';

import {
  trackAllBiomarkerDeviations,
  getDeviationAlerts,
  type BiomarkerDeviationTracking
} from './deviationPersistence';

export interface ConfidenceIntelligenceInput {
  vitals: VitalsInput;
  biomarkers: BiomarkersInput;
  userContext: UserContext;
  greenChannel?: number[];
  faceConfidence?: number;
  motionScore?: number;
  illuminationScore?: number;
}

export interface ExtendedConfidenceIntelligenceOutput extends ConfidenceIntelligenceOutput {
  velocityDamping: VelocityDampingResult;
  deviationTracking: BiomarkerDeviationTracking;
  deviationAlerts: string[];
}

/**
 * Main orchestrator function - runs all modules and produces final output
 */
export async function runConfidenceIntelligence(
  input: ConfidenceIntelligenceInput,
  config: ConfidenceIntelligenceConfig = DEFAULT_CONFIDENCE_CONFIG
): Promise<ExtendedConfidenceIntelligenceOutput> {
  const startTime = performance.now();
  const userId = input.userContext.userId || 'anonymous';

  // Module 1: Signal Quality Confidence (SQC)
  let signalQuality: SignalQualityConfidence;
  if (input.greenChannel && input.greenChannel.length > 0) {
    const roiData = extractROISignalData(
      input.greenChannel,
      input.faceConfidence || 0.8,
      input.motionScore || 0.2,
      input.illuminationScore || 0.7
    );
    signalQuality = computeSignalQualityConfidence(roiData);
  } else {
    // Default when no raw signal available
    signalQuality = {
      score: 0.7,
      roiScores: {},
      fusedSignalQuality: 0.7,
      suppressedRegions: []
    };
  }

  // Module 2: Temporal Stability Index (TSI)
  const temporalStability = computeAggregateTSI(
    input.vitals,
    userId,
    config.temporalWindowMs
  );

  // Module 3: Physiological Coherence Score (PCS)
  const physiologicalCoherence = computePhysiologicalCoherence(input.vitals);

  // Module 4: Circadian Alignment Score (CAS)
  const circadianAlignment = computeCircadianAlignment(
    input.vitals,
    input.userContext.scanTimestamp,
    input.userContext.timezone
  );

  // Module 5: Population Fit Confidence (PFC)
  const populationFit = computePopulationFitConfidence(input.userContext);

  // Module 6: Biomarker Stability Score (BSS)
  const biomarkerStability = computeAggregateBiomarkerStability(
    input.biomarkers,
    userId
  );
  const avgBSS = getAverageBiomarkerStability(biomarkerStability);

  // Module 9: Velocity Damping Score (VDS) - NEW for Master Deck Spec
  const velocityDamping = computeVelocityDampingScore(
    input.vitals,
    input.biomarkers,
    userId
  );

  // Module 10: Deviation Persistence Tracking - NEW for Master Deck Spec
  const deviationTracking = trackAllBiomarkerDeviations(
    input.biomarkers,
    userId
  );
  const deviationAlerts = getDeviationAlerts(deviationTracking);

  // Module 7: Final Confidence Score (FCS) via Bayesian Calibration
  const components: ConfidenceComponents = {
    sqc: signalQuality,
    tsi: temporalStability,
    pcs: physiologicalCoherence,
    cas: circadianAlignment,
    pfc: populationFit,
    bss: avgBSS
  };

  let finalConfidence = computeFinalConfidenceScore(components, config);

  // Apply velocity damping to final score
  const dampedScore = Math.round(finalConfidence.score * velocityDamping.score);
  finalConfidence = {
    ...finalConfidence,
    score: Math.min(98, Math.max(0, dampedScore))
  };

  // Recalculate confidence level after damping
  if (finalConfidence.score >= 85) {
    finalConfidence.confidenceLevel = 'high';
  } else if (finalConfidence.score >= 65) {
    finalConfidence.confidenceLevel = 'moderate';
  } else {
    finalConfidence.confidenceLevel = 'low';
  }

  // Module 8: Confidence Gating
  const gating = applyConfidenceGating(
    'Normal', // Default classification for gating demo
    finalConfidence,
    'vital'
  );

  // Add deviation alerts to gating messages
  if (deviationAlerts.length > 0) {
    gating.guidanceMessages = [...gating.guidanceMessages, ...deviationAlerts];
  }

  // Generate disclaimer
  const disclaimer = getNonDiagnosticDisclaimer(finalConfidence.confidenceLevel);

  const processingTimeMs = performance.now() - startTime;

  return {
    finalConfidence,
    signalQuality,
    temporalStability,
    physiologicalCoherence,
    circadianAlignment,
    populationFit,
    biomarkerStability,
    gating,
    processingTimeMs: Math.round(processingTimeMs * 100) / 100,
    disclaimer,
    velocityDamping,
    deviationTracking,
    deviationAlerts
  };
}

/**
 * Quick confidence check - lightweight version for real-time feedback
 */
export function quickConfidenceCheck(
  vitals: VitalsInput,
  faceConfidence: number,
  motionScore: number
): { score: number; level: 'high' | 'moderate' | 'low' } {
  // Simplified confidence based on signal quality only
  const signalScore = faceConfidence * (1 - motionScore);
  
  // Quick physiological plausibility check
  let plausibilityScore = 1;
  if (vitals.heartRate && (vitals.heartRate < 40 || vitals.heartRate > 180)) {
    plausibilityScore *= 0.7;
  }
  if (vitals.spO2 && (vitals.spO2 < 80 || vitals.spO2 > 100)) {
    plausibilityScore *= 0.7;
  }

  const quickScore = Math.round(signalScore * plausibilityScore * 100);

  let level: 'high' | 'moderate' | 'low';
  if (quickScore >= 75) level = 'high';
  else if (quickScore >= 50) level = 'moderate';
  else level = 'low';

  return { score: quickScore, level };
}

/**
 * Create confidence intelligence orchestrator instance
 */
export function createConfidenceIntelligenceOrchestrator(
  config?: Partial<ConfidenceIntelligenceConfig>
) {
  const finalConfig: ConfidenceIntelligenceConfig = {
    ...DEFAULT_CONFIDENCE_CONFIG,
    ...config
  };

  return {
    run: (input: ConfidenceIntelligenceInput) => 
      runConfidenceIntelligence(input, finalConfig),
    quickCheck: quickConfidenceCheck,
    config: finalConfig
  };
}

export type ConfidenceIntelligenceOrchestrator = ReturnType<typeof createConfidenceIntelligenceOrchestrator>;

// Re-export new modules for external use
export { computeVelocityDampingScore, type VelocityDampingResult } from './velocityDamping';
export { trackAllBiomarkerDeviations, getDeviationAlerts, type BiomarkerDeviationTracking } from './deviationPersistence';
