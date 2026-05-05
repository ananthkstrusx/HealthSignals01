/**
 * Trajectory Plausibility Gate (TPG) — AcuVital One
 *
 * Gates current scan values against PhysioTrace longitudinal trajectory summaries.
 * Consumes ONLY trajectory summaries (median, IQR) — never raw historical values.
 *
 * Decision logic:
 *   1. If trajectoryConfidence < 0.50 → bypass (do not suppress)
 *   2. If |delta| > maxDelta AND PSNR < 0.60 → soft violation (TRAJECTORY_VIOLATION)
 *   3. If |delta| > hardDelta → hard violation (force INSUFFICIENT + EBRA=INDETERMINATE)
 *
 * Per-parameter locked thresholds:
 *   Heart Rate:    max ±15 bpm/hr  | hard ±25 bpm/hr
 *   Systolic BP:   max ±15 mmHg/hr | hard ±25 mmHg/hr
 *   Diastolic BP:  max ±10 mmHg/hr | hard ±18 mmHg/hr
 */

import type { PSNRConfidenceLevel } from './psnrService';

// ─── Types ───────────────────────────────────────────────────────────────────

export type TPGParameter = 'heartRate' | 'systolicBP' | 'diastolicBP';
export type TPGDecision = 'pass' | 'soft_violation' | 'hard_violation' | 'bypassed';

export interface TrajectoryInput {
  /** Rolling median from PhysioTrace (24–72h window) */
  trajectoryMedian: number;
  /** Interquartile range from PhysioTrace */
  iqr: number;
  /**
   * Max plausible delta per hour as provided by PhysioTrace.
   * If not provided, the locked per-parameter defaults are used.
   */
  maxPlausibleDeltaPerHour?: number;
  /** Trajectory confidence from PhysioTrace [0, 1]. Below 0.50 → bypass TPG. */
  trajectoryConfidence: number;
}

export interface TPGParameterResult {
  parameter: TPGParameter;
  decision: TPGDecision;
  reason: string | null;
  currentValue: number;
  trajectoryMedian: number;
  absoluteDelta: number;
  maxDeltaUsed: number;
  hardDeltaUsed: number;
  /** Set to true when EBRA must be forced to INDETERMINATE */
  requiresEBRAIndeterminate: boolean;
  /** Set to true when a re-scan is required */
  requiresReScan: boolean;
}

export interface TPGResult {
  parameters: TPGParameterResult[];
  /** True if any parameter has a hard violation */
  hasHardViolation: boolean;
  /** True if any parameter has a soft violation */
  hasSoftViolation: boolean;
  /** True if all parameters were bypassed (low trajectory confidence) */
  allBypassed: boolean;
  /** Overall TPG pass — false means at least one violation */
  passes: boolean;
}

// ─── Locked per-parameter thresholds ────────────────────────────────────────

interface ParameterThresholds {
  maxDeltaPerHour: number;
  hardDeltaPerHour: number;
}

const PARAMETER_THRESHOLDS: Record<TPGParameter, ParameterThresholds> = {
  heartRate: {
    maxDeltaPerHour: 15,   // bpm/hr
    hardDeltaPerHour: 25,  // bpm/hr
  },
  systolicBP: {
    maxDeltaPerHour: 15,   // mmHg/hr
    hardDeltaPerHour: 25,  // mmHg/hr
  },
  diastolicBP: {
    maxDeltaPerHour: 10,   // mmHg/hr
    hardDeltaPerHour: 18,  // mmHg/hr
  },
};

const TRAJECTORY_CONFIDENCE_BYPASS_THRESHOLD = 0.50;
const PSNR_SOFT_GATE_THRESHOLD = 0.60; // PSNR level below which soft violations trigger

// ─── Per-parameter gate ───────────────────────────────────────────────────────

function gateParameter(
  parameter: TPGParameter,
  currentValue: number,
  trajectory: TrajectoryInput,
  psnrLevel: PSNRConfidenceLevel
): TPGParameterResult {
  const thresholds = PARAMETER_THRESHOLDS[parameter];

  // Use PhysioTrace-provided max delta if available, otherwise use locked default
  const maxDeltaUsed = trajectory.maxPlausibleDeltaPerHour ?? thresholds.maxDeltaPerHour;
  const hardDeltaUsed = thresholds.hardDeltaPerHour;

  const absoluteDelta = Math.abs(currentValue - trajectory.trajectoryMedian);

  // ── Rule 1: Bypass if trajectory confidence < 0.50 ──────────────────────
  if (trajectory.trajectoryConfidence < TRAJECTORY_CONFIDENCE_BYPASS_THRESHOLD) {
    return {
      parameter,
      decision: 'bypassed',
      reason: `Trajectory confidence ${trajectory.trajectoryConfidence.toFixed(2)} < 0.50 — TPG bypassed`,
      currentValue,
      trajectoryMedian: trajectory.trajectoryMedian,
      absoluteDelta,
      maxDeltaUsed,
      hardDeltaUsed,
      requiresEBRAIndeterminate: false,
      requiresReScan: false,
    };
  }

  // ── Rule 3 (checked first): Hard violation overrides all ────────────────
  if (absoluteDelta > hardDeltaUsed) {
    console.warn(`🚨 TPG HARD VIOLATION [${parameter}]: delta=${absoluteDelta.toFixed(1)} > hard=${hardDeltaUsed}`);
    return {
      parameter,
      decision: 'hard_violation',
      reason: `Hard plausibility violation: |delta| ${absoluteDelta.toFixed(1)} exceeds hard threshold ${hardDeltaUsed} — re-scan required`,
      currentValue,
      trajectoryMedian: trajectory.trajectoryMedian,
      absoluteDelta,
      maxDeltaUsed,
      hardDeltaUsed,
      requiresEBRAIndeterminate: true,
      requiresReScan: true,
    };
  }

  // ── Rule 2: Soft violation — only when PSNR is also poor ────────────────
  const psnrBelowGate = psnrLevel === 'LOW' || psnrLevel === 'INSUFFICIENT';
  if (absoluteDelta > maxDeltaUsed && psnrBelowGate) {
    console.warn(`⚠️ TPG SOFT VIOLATION [${parameter}]: delta=${absoluteDelta.toFixed(1)} > max=${maxDeltaUsed} with PSNR=${psnrLevel}`);
    return {
      parameter,
      decision: 'soft_violation',
      reason: `Soft plausibility violation: |delta| ${absoluteDelta.toFixed(1)} exceeds max threshold ${maxDeltaUsed} under poor signal (PSNR=${psnrLevel})`,
      currentValue,
      trajectoryMedian: trajectory.trajectoryMedian,
      absoluteDelta,
      maxDeltaUsed,
      hardDeltaUsed,
      requiresEBRAIndeterminate: false,
      requiresReScan: false,
    };
  }

  // ── Pass ─────────────────────────────────────────────────────────────────
  return {
    parameter,
    decision: 'pass',
    reason: null,
    currentValue,
    trajectoryMedian: trajectory.trajectoryMedian,
    absoluteDelta,
    maxDeltaUsed,
    hardDeltaUsed,
    requiresEBRAIndeterminate: false,
    requiresReScan: false,
  };
}

// ─── Main API ─────────────────────────────────────────────────────────────────

export interface TPGInput {
  /** Current scan heart rate value */
  heartRate?: { value: number; trajectory: TrajectoryInput };
  /** Current scan systolic BP value */
  systolicBP?: { value: number; trajectory: TrajectoryInput };
  /** Current scan diastolic BP value */
  diastolicBP?: { value: number; trajectory: TrajectoryInput };
  /** Current PSNR confidence level (used for soft-violation gating) */
  psnrLevel: PSNRConfidenceLevel;
}

/**
 * Run the Trajectory Plausibility Gate for all provided parameters.
 *
 * Parameters not provided are skipped (no trajectory data available).
 */
export function runTrajectoryPlausibilityGate(input: TPGInput): TPGResult {
  const results: TPGParameterResult[] = [];

  if (input.heartRate) {
    results.push(gateParameter('heartRate', input.heartRate.value, input.heartRate.trajectory, input.psnrLevel));
  }
  if (input.systolicBP) {
    results.push(gateParameter('systolicBP', input.systolicBP.value, input.systolicBP.trajectory, input.psnrLevel));
  }
  if (input.diastolicBP) {
    results.push(gateParameter('diastolicBP', input.diastolicBP.value, input.diastolicBP.trajectory, input.psnrLevel));
  }

  const hasHardViolation = results.some((r) => r.decision === 'hard_violation');
  const hasSoftViolation = results.some((r) => r.decision === 'soft_violation');
  const allBypassed = results.length > 0 && results.every((r) => r.decision === 'bypassed');
  const passes = !hasHardViolation && !hasSoftViolation;

  console.log('🔬 TPG Result:', {
    passes,
    hasHardViolation,
    hasSoftViolation,
    allBypassed,
    psnrLevel: input.psnrLevel,
    parameterCount: results.length,
    violations: results.filter((r) => r.decision !== 'pass' && r.decision !== 'bypassed').map((r) => ({
      parameter: r.parameter,
      decision: r.decision,
      delta: r.absoluteDelta.toFixed(1),
    })),
  });

  return {
    parameters: results,
    hasHardViolation,
    hasSoftViolation,
    allBypassed,
    passes,
  };
}

/**
 * Helper: Build a TPGInput from PhysiologicalIntelligenceService analysis output.
 * Consumes only trajectory summaries (bpBand medians / IQR) — never raw values.
 */
export function buildTPGInputFromPhysioTrace(
  psnrLevel: PSNRConfidenceLevel,
  bpBandAnalysis?: {
    systolicMedian?: number;
    systolicIQR?: number;
    diastolicMedian?: number;
    diastolicIQR?: number;
    trajectoryConfidence?: number;
  },
  hrBandAnalysis?: {
    hrMedian?: number;
    hrIQR?: number;
    trajectoryConfidence?: number;
  },
  currentValues?: {
    heartRate?: number;
    systolicBP?: number;
    diastolicBP?: number;
  }
): TPGInput {
  const tpgInput: TPGInput = { psnrLevel };

  if (currentValues?.heartRate !== undefined && hrBandAnalysis?.hrMedian !== undefined) {
    tpgInput.heartRate = {
      value: currentValues.heartRate,
      trajectory: {
        trajectoryMedian: hrBandAnalysis.hrMedian,
        iqr: hrBandAnalysis.hrIQR ?? 10,
        trajectoryConfidence: hrBandAnalysis.trajectoryConfidence ?? 0,
      },
    };
  }

  if (currentValues?.systolicBP !== undefined && bpBandAnalysis?.systolicMedian !== undefined) {
    tpgInput.systolicBP = {
      value: currentValues.systolicBP,
      trajectory: {
        trajectoryMedian: bpBandAnalysis.systolicMedian,
        iqr: bpBandAnalysis.systolicIQR ?? 10,
        trajectoryConfidence: bpBandAnalysis.trajectoryConfidence ?? 0,
      },
    };
  }

  if (currentValues?.diastolicBP !== undefined && bpBandAnalysis?.diastolicMedian !== undefined) {
    tpgInput.diastolicBP = {
      value: currentValues.diastolicBP,
      trajectory: {
        trajectoryMedian: bpBandAnalysis.diastolicMedian,
        iqr: bpBandAnalysis.diastolicIQR ?? 8,
        trajectoryConfidence: bpBandAnalysis.trajectoryConfidence ?? 0,
      },
    };
  }

  return tpgInput;
}
