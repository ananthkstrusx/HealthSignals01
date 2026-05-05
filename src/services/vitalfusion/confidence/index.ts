/**
 * Confidence Intelligence Layer - Main Exports
 * 
 * 8-Module system for enhancing Forecura Vytalynx confidence, accuracy,
 * sensitivity, and specificity without altering core rPPG models.
 */

// Types
export * from './types';

// Module 1: Signal Quality Confidence
export {
  computeSignalQualityConfidence,
  extractROISignalData
} from './signalQualityConfidence';

// Module 2: Temporal Stability Index
export {
  computeTemporalStabilityIndex,
  computeAggregateTSI,
  resetTemporalWindows,
  clearAllTemporalWindows
} from './temporalStabilityIndex';

// Module 3: Physiological Coherence
export {
  computePhysiologicalCoherence,
  getCoherenceFeedback
} from './physiologicalCoherence';

// Module 4: Circadian Alignment
export {
  computeCircadianAlignmentSingle,
  computeCircadianAlignment,
  getCircadianFeedback
} from './circadianAlignment';

// Module 5: Population Fit Confidence
export {
  computePopulationFitConfidence,
  getPopulationFitFeedback,
  getPopulationConfidenceMultiplier
} from './populationFitConfidence';

// Module 6: Biomarker Stability
export {
  computeBiomarkerStability,
  computeAggregateBiomarkerStability,
  getAverageBiomarkerStability,
  resetBiomarkerHistory,
  getBiomarkerStabilityFeedback
} from './biomarkerStability';

// Module 7: Bayesian Confidence Calibration
export {
  computeFinalConfidenceScore,
  applyBayesianPrior,
  getConfidenceBreakdown,
  getConfidenceInterpretation,
  type ConfidenceComponents,
  type EnhancedConfidenceComponents,
  type EnhancedFinalConfidenceScore
} from './bayesianCalibration';

// Scientific Bonuses (Evidence-Based Enhancements)
export {
  calculateSNRBonus,
  calculateIlluminationBonus,
  calculateCoherenceReward,
  calculateStabilityReward,
  calculateMultiSessionPrior,
  calculateEnsembleAgreement,
  calculateECECalibration,
  calculateAllScientificBonuses,
  applyScientificBonuses,
  type ScientificBonuses
} from './scientificBonuses';

// Module 8: Confidence Gating
export {
  applyConfidenceGating,
  getNonDiagnosticDisclaimer,
  formatParameterOutput,
  getConfidenceIndicator,
  type FormattedOutput
} from './confidenceGating';

// Main Orchestrator
export {
  runConfidenceIntelligence,
  quickConfidenceCheck,
  createConfidenceIntelligenceOrchestrator,
  type ConfidenceIntelligenceInput,
  type ConfidenceIntelligenceOrchestrator
} from './orchestrator';
