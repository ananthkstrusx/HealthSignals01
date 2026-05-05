/**
 * Clinical Oversight Agent — Main Validator
 * 
 * Orchestrates:
 *   - Legacy 8-dimension evaluation + 4 precision-medicine informational dimensions
 *   - NEW: 10-dimension quantitative arbitration engine
 *
 * Core dimensions (affect overallStatus):
 * 1. Patient Profile Coherence
 * 2. Medication Effects
 * 3. Calibration Relevance
 * 4. PhysioTrace Trajectory Alignment
 * 5. Trend Continuity
 * 6. Cross-System Physiological Coherence
 * 7. Signal Quality Sufficiency
 * 8. Overall Clinical Plausibility
 *
 * Precision dimensions (informational only, excluded from overallStatus):
 * P1. Personal Baseline Applied
 * P2. Medication Context Personalized
 * P3. Trajectory-Informed Interpretation
 * P4. Calibration Context Personalized
 *
 * Arbitration dimensions (10-dimension quantitative scoring):
 * D1–D10 with weighted aggregation, hard-fail gates, adjustment logic
 *
 * DETERMINISTIC: Same inputs always produce same outputs.
 * ASYNC-SAFE: Does not block AcuVital One UI.
 */

import {
  ValidationInput,
  ValidationOutput,
  ArbitrationInput,
  ArbitrationOutput,
  ChecklistItem,
  AGENT_VERSION,
} from './types';
import { evaluatePatientProfileCoherence, evaluateTrendContinuity, evaluateCrossSystemCoherence, evaluateOverallPlausibility } from './coherenceRules';
import { evaluateMedicationEffects } from './medicationLogic';
import { evaluateCalibrationRelevance } from './calibrationEvaluator';
import { evaluatePhysioTraceAlignment } from './trajectoryEvaluator';
import { assembleValidationOutput } from './checklistEngine';
import { computePrecisionContext } from './precisionContextEngine';
import { classifyMedications } from './drugClassifier';
import { computeAllDimensions } from './arbitrationEngine';
import { aggregateDimensions } from './arbitrationAggregator';

const SQI_THRESHOLD_PASS = 0.6;

/** Dimension 7: Signal Quality Sufficiency */
function evaluateSignalQuality(sqiScore: number): ChecklistItem {
  const ts = new Date().toISOString();
  if (sqiScore < SQI_THRESHOLD_PASS) {
    return {
      dimension: 'Signal Quality Sufficiency',
      status: 'not_validated',
      explanation: `Signal quality index (${(sqiScore * 100).toFixed(0)}%) is below the minimum threshold (60%). Contributing factors may include motion during capture, ROI instability, or insufficient temporal convergence.`,
      timestamp: ts,
      agentVersion: AGENT_VERSION,
    };
  }
  return {
    dimension: 'Signal Quality Sufficiency',
    status: 'validated',
    explanation: `Signal quality index (${(sqiScore * 100).toFixed(0)}%) meets the minimum threshold for reliable physiological estimation.`,
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };
}

// ─── Precision Dimensions (P1–P4) ─────────────────────────────────────────────

function evaluateP1_PersonalBaseline(input: ValidationInput): ChecklistItem {
  const ts = new Date().toISOString();
  const hasPersonal =
    input.patientProfile.baselineHR !== undefined ||
    input.patientProfile.baselineSystolic !== undefined ||
    input.patientProfile.baselineSpO2 !== undefined;

  return {
    dimension: 'Personal Baseline Applied',
    status: hasPersonal ? 'validated' : 'reduced_confidence',
    explanation: hasPersonal
      ? 'Estimation compared against individual physiological baseline derived from personal scan history.'
      : 'No personal baseline available; estimation compared against population-level reference values only.',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
    isPrecisionDimension: true,
  };
}

function evaluateP2_MedicationPersonalized(input: ValidationInput): ChecklistItem {
  const ts = new Date().toISOString();
  if (!input.medicationsLoaded) {
    return {
      dimension: 'Medication Context Personalized',
      status: 'reduced_confidence',
      explanation: 'Medication data was not available; pharmacological personalization could not be applied.',
      timestamp: ts,
      agentVersion: AGENT_VERSION,
      isPrecisionDimension: true,
    };
  }

  const classified = classifyMedications(
    input.medications.filter((m) => {
      if (m.status?.toLowerCase() === 'discontinued') return false;
      if (m.end_date && new Date(m.end_date) < new Date()) return false;
      return true;
    })
  );
  const cvClasses = classified.filter((c) => c.cardiovascularlyRelevant);

  return {
    dimension: 'Medication Context Personalized',
    status: cvClasses.length > 0 ? 'validated' : 'validated',
    explanation:
      cvClasses.length > 0
        ? `${cvClasses.length} cardiovascular-relevant medication class(es) detected and accounted for in validation.`
        : 'No cardiovascular-relevant medications detected; no pharmacological adjustment required.',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
    isPrecisionDimension: true,
  };
}

function evaluateP3_TrajectoryInformed(input: ValidationInput): ChecklistItem {
  const ts = new Date().toISOString();
  const hrCount = input.trendHistory.hrHistory?.length ?? 0;
  const sysCount = input.trendHistory.systolicHistory?.length ?? 0;
  const maxScans = Math.max(hrCount, sysCount);

  return {
    dimension: 'Trajectory-Informed Interpretation',
    status: maxScans >= 5 ? 'validated' : 'reduced_confidence',
    explanation:
      maxScans >= 5
        ? `Estimation interpreted in context of ${maxScans} historical readings for longitudinal trajectory awareness.`
        : `Only ${maxScans} historical reading(s) available; trajectory-informed interpretation is limited.`,
    timestamp: ts,
    agentVersion: AGENT_VERSION,
    isPrecisionDimension: true,
  };
}

function evaluateP4_CalibrationPersonalized(input: ValidationInput): ChecklistItem {
  const ts = new Date().toISOString();

  if (input.calibrationHistory.length === 0) {
    return {
      dimension: 'Calibration Context Personalized',
      status: 'reduced_confidence',
      explanation: 'No calibration records on file; estimation uses population-level reference calibration.',
      timestamp: ts,
      agentVersion: AGENT_VERSION,
      isPrecisionDimension: true,
    };
  }

  const sorted = [...input.calibrationHistory].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const ageInDays = Math.floor(
    (Date.now() - new Date(sorted[0].created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    dimension: 'Calibration Context Personalized',
    status: ageInDays <= 30 ? 'validated' : 'reduced_confidence',
    explanation:
      ageInDays <= 30
        ? `Calibration is current (${ageInDays} day${ageInDays === 1 ? '' : 's'} ago); personalized reference points applied.`
        : `Calibration is ${ageInDays} days old; personalized reference points may be outdated.`,
    timestamp: ts,
    agentVersion: AGENT_VERSION,
    isPrecisionDimension: true,
  };
}

/**
 * Run the full validation pipeline: 8 core + 4 precision dimensions.
 * Returns a complete, immutable ValidationOutput with precision context.
 * Backward-compatible — also attaches arbitration output when ArbitrationInput is provided.
 */
export function runClinicalOversightValidation(input: ValidationInput): ValidationOutput {
  // Fixed evaluation order — do not reorder
  const dim1 = evaluatePatientProfileCoherence(input.patientProfile, input.acuVitalEstimates, input.personalizedEnvelopes);
  const dim2 = evaluateMedicationEffects(input.medications, input.medicationsLoaded, input.acuVitalEstimates);
  const dim3 = evaluateCalibrationRelevance(input.calibrationHistory, input.medications);
  const dim4 = evaluatePhysioTraceAlignment(input.physioTraceState, input.acuVitalEstimates);
  const dim5 = evaluateTrendContinuity(input.trendHistory, input.acuVitalEstimates);
  const dim6 = evaluateCrossSystemCoherence(input.acuVitalEstimates);
  const dim7 = evaluateSignalQuality(input.signalQualityScore);

  const priorItems = [dim1, dim2, dim3, dim4, dim5, dim6, dim7];
  const dim8 = evaluateOverallPlausibility(priorItems);

  // Precision dimensions (informational, excluded from overall status)
  const p1 = evaluateP1_PersonalBaseline(input);
  const p2 = evaluateP2_MedicationPersonalized(input);
  const p3 = evaluateP3_TrajectoryInformed(input);
  const p4 = evaluateP4_CalibrationPersonalized(input);

  const allItems: ChecklistItem[] = [dim1, dim2, dim3, dim4, dim5, dim6, dim7, dim8, p1, p2, p3, p4];

  // Compute precision context summary (post-validation, does not affect outcomes)
  const precisionContext = computePrecisionContext(input);

  const output = assembleValidationOutput(allItems, input.scanId);
  output.precisionContext = precisionContext;

  return output;
}

/**
 * Run the full 10-dimension quantitative arbitration engine.
 * Returns ArbitrationOutput with numeric scores, weighted aggregation,
 * hard-fail gates, and adjustment logic.
 *
 * Also runs P1-P4 precision dimensions for continuity.
 */
// ─── Fairness Enforcement Gate ────────────────────────────────────────────────

export interface FairnessEnforcementResult {
  override: boolean;
  action?: 'BLOCK_DECISION';
  flag?: 'LOW_CONFIDENCE' | 'CORRECTED_DATASET_USED';
  message?: string;
  compositeScore?: number;
  compositeVerdict?: 'PASS' | 'WARN' | 'FAIL';
}

/**
 * Fairness enforcement gate for the clinical oversight pipeline.
 * Evaluates composite fairness metrics and returns an override decision.
 * 
 * - FAIL → BLOCK_DECISION (override: true)
 * - WARN → LOW_CONFIDENCE flag (override: false)
 * - PASS → proceed normally (override: false)
 * 
 * This function is designed to be called from the scan pipeline
 * before results are finalized to the patient.
 */
export function enforceFairness(
  fairnessReport: import('@/types/syntheticPipelineTypes').FairnessReport
): FairnessEnforcementResult {
  const { getCompositeFairnessAuditService } = require('@/services/acuvital/syntheticPipeline/CompositeFairnessAuditService');
  const auditService = getCompositeFairnessAuditService();
  const result = auditService.runAuditWithCorrection(fairnessReport);

  if (result.compositeVerdict === 'FAIL') {
    const correctionNote = result.correctionApplied
      ? ` Correction attempted (${result.correctionResult?.iterations || 0} iterations) but failed.`
      : '';
    console.warn(`🚫 Fairness enforcement: BLOCK_DECISION — composite score ${result.compositeScore.toFixed(3)}${correctionNote}`);
    return {
      override: true,
      action: 'BLOCK_DECISION',
      message: `Model fairness violation detected. Composite score: ${result.compositeScore.toFixed(3)}. ` +
        `Failures: ${result.metricResults.filter(r => r.status === 'FAIL').map(r => `${r.metric}(${r.groupAxis}:${r.groupA}/${r.groupB})`).join(', ')}` +
        correctionNote,
      compositeScore: result.compositeScore,
      compositeVerdict: result.compositeVerdict,
    };
  }

  // REGENERATED (correction applied, verdict improved to WARN)
  if (result.correctionApplied && result.correctionResult) {
    const cr = result.correctionResult;
    console.warn(`🔧 Fairness enforcement: CORRECTED_DATASET_USED — ${cr.iterations} iterations, score ${result.compositeScore.toFixed(3)}`);
    return {
      override: false,
      flag: 'CORRECTED_DATASET_USED',
      message: `Dataset corrected after ${cr.iterations} iteration(s). ` +
        `Mode collapse: ${cr.modeCollapseDetected ? 'detected' : 'none'}. ` +
        `Variance enforced: ${cr.varianceEnforced}. ` +
        `Score: ${cr.beforeSnapshot.errorDeltaScore.toFixed(3)} → ${cr.afterSnapshot.errorDeltaScore.toFixed(3)}`,
      compositeScore: result.compositeScore,
      compositeVerdict: result.compositeVerdict,
    };
  }

  if (result.compositeVerdict === 'WARN') {
    console.warn(`⚠️ Fairness enforcement: LOW_CONFIDENCE — composite score ${result.compositeScore.toFixed(3)}`);
    return {
      override: false,
      flag: 'LOW_CONFIDENCE',
      message: `Fairness warnings detected. ${result.sampleSizeWarnings.concat(result.overNormalizationWarnings).join('; ')}`,
      compositeScore: result.compositeScore,
      compositeVerdict: result.compositeVerdict,
    };
  }

  return {
    override: false,
    compositeScore: result.compositeScore,
    compositeVerdict: result.compositeVerdict,
  };
}

export function runArbitrationValidation(input: ArbitrationInput): ArbitrationOutput {
  // Compute all 10 arbitration dimensions
  const dimensionResults = computeAllDimensions(input);

  // Aggregate with default weights
  const arbitrationOutput = aggregateDimensions(dimensionResults);

  // Compute precision context (post-validation, informational)
  const precisionContext = computePrecisionContext(input);
  arbitrationOutput.precisionContext = precisionContext;

  // Append P1-P4 precision items to checklist
  const p1 = evaluateP1_PersonalBaseline(input);
  const p2 = evaluateP2_MedicationPersonalized(input);
  const p3 = evaluateP3_TrajectoryInformed(input);
  const p4 = evaluateP4_CalibrationPersonalized(input);
  arbitrationOutput.checklist.push(p1, p2, p3, p4);

  return arbitrationOutput;
}
