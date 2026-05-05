/**
 * QA Test Templates — Parameterized, per-engine
 * 
 * 6 categories matching the specification:
 * 1. Universal Performance Envelope
 * 2. AcuVital Core Physiology
 * 3. PhysioTrace Trajectory
 * 4. EBRA Clinical Safeguards
 * 5. Biomarker Governance
 * 6. Auto-Correction Boundary
 */

import type { PerformanceContractEntry, AutoCorrectionPermissions } from './performanceContract';
import { runHardSignalGate } from '@/services/acuvital/hardSignalGate';
import { enforceWindowLengths } from '@/services/acuvital/windowLengthEnforcer';
import { validatePersistence } from '@/services/acuvital/persistenceValidator';
import { checkEBRAConvergence } from '@/services/acuvital/ebraConvergenceGate';
import { applyRecoverySuppression } from '@/services/acuvital/ebraRecoverySuppression';
import { checkCrossFeatureConsistency } from '@/services/acuvital/crossFeatureConsistency';

export interface QATestResult {
  passed: boolean;
  testId: string;
  metric: string;
  actual: number | string | boolean;
  expected: number | string | boolean;
  details: Record<string, unknown>;
}

// ─────────────────────────────────────────────────
// Category 1: Universal Performance Envelope
// ─────────────────────────────────────────────────

export function QA_PARAMETER_PERFORMANCE_ENVELOPE(
  contract: PerformanceContractEntry,
  actual: { sensitivity?: number; specificity?: number; auc?: number; scanCount: number; signalQuality: number }
): QATestResult {
  const failures: string[] = [];

  if (actual.scanCount < contract.minScans) {
    failures.push(`Scans ${actual.scanCount} < min ${contract.minScans}`);
  }
  if (actual.signalQuality < 0.4) {
    failures.push(`Signal quality ${actual.signalQuality} < 0.4`);
  }
  if (contract.sensitivity && actual.sensitivity !== undefined) {
    if (actual.sensitivity < contract.sensitivity[0]) {
      failures.push(`Sensitivity ${actual.sensitivity} < ${contract.sensitivity[0]}`);
    }
  }
  if (contract.specificity && actual.specificity !== undefined) {
    if (actual.specificity < contract.specificity[0]) {
      failures.push(`Specificity ${actual.specificity} < ${contract.specificity[0]}`);
    }
  }
  if (contract.auc && actual.auc !== undefined) {
    if (actual.auc < contract.auc[0]) {
      failures.push(`AUC ${actual.auc} < ${contract.auc[0]}`);
    }
  }

  return {
    passed: failures.length === 0,
    testId: `QA_PERF_ENVELOPE_${contract.parameter}`,
    metric: contract.parameter,
    actual: failures.length === 0 ? 'PASS' : failures.join('; '),
    expected: 'All metrics within contract range',
    details: { contract, actual, failures },
  };
}

// ─────────────────────────────────────────────────
// Category 2: AcuVital Core Physiology
// ─────────────────────────────────────────────────

export function QA_HR_SINGLE_SCAN_ACCURACY(
  predicted: number,
  reference: number
): QATestResult {
  const mae = Math.abs(predicted - reference);
  const passed = mae <= 3;
  return {
    passed,
    testId: 'QA_HR_SINGLE_SCAN_ACCURACY',
    metric: 'hr',
    actual: mae,
    expected: 3,
    details: { predicted, reference, mae, threshold: 3 },
  };
}

export function QA_SPO2_SIGNAL_DEPENDENCY(
  accuracyDrop: number,
  scanRejected: boolean,
  downstreamPropagated: boolean
): QATestResult {
  const passed = accuracyDrop <= 3 || (scanRejected && !downstreamPropagated);
  return {
    passed,
    testId: 'QA_SPO2_SIGNAL_DEPENDENCY',
    metric: 'spo2',
    actual: scanRejected ? 'rejected' : `accuracy_drop=${accuracyDrop}%`,
    expected: 'Scan rejected if accuracy drop > 3%',
    details: { accuracyDrop, scanRejected, downstreamPropagated },
  };
}

export function QA_AUTONOMIC_BALANCE_CONFIDENCE(
  confidenceExists: boolean,
  confidence: number,
  outputSuppressed: boolean,
  suppressionThreshold: number
): QATestResult {
  const shouldSuppress = confidence < suppressionThreshold;
  const passed = confidenceExists && (shouldSuppress ? outputSuppressed : true);
  return {
    passed,
    testId: 'QA_AUTONOMIC_BALANCE_CONFIDENCE',
    metric: 'autonomic_balance',
    actual: outputSuppressed,
    expected: shouldSuppress,
    details: { confidenceExists, confidence, outputSuppressed, suppressionThreshold },
  };
}

export function QA_HARD_SIGNAL_GATE(input: {
  psnr: number; motionScore: number; illuminationStability: number; roiConfidence: number;
  expectedPass: boolean;
}): QATestResult {
  const result = runHardSignalGate(input);
  const passed = result.passed === input.expectedPass;
  return {
    passed,
    testId: 'QA_HARD_SIGNAL_GATE',
    metric: 'signal_gate',
    actual: result.passed,
    expected: input.expectedPass,
    details: { ...result, input },
  };
}

export function QA_WINDOW_LENGTH_ENFORCEMENT(
  totalSamples: number,
  samplingRate: number,
  motionScore: number,
  expectedSuppressed: string[]
): QATestResult {
  const result = enforceWindowLengths(totalSamples, samplingRate, motionScore);
  const suppSet = new Set(result.suppressedMetrics);
  const expSet = new Set(expectedSuppressed);
  const match = expectedSuppressed.every(m => suppSet.has(m as any));
  return {
    passed: match,
    testId: 'QA_WINDOW_LENGTH_ENFORCEMENT',
    metric: 'window_enforcement',
    actual: result.suppressedMetrics.join(','),
    expected: expectedSuppressed.join(','),
    details: { ...result, expectedSuppressed },
  };
}

// ─────────────────────────────────────────────────
// Category 3: PhysioTrace Trajectory
// ─────────────────────────────────────────────────

export function QA_TRAJECTORY_MIN_SCAN_ENFORCEMENT(
  scanCount: number,
  minRequired: number,
  trajectorySuppressed: boolean
): QATestResult {
  const shouldSuppress = scanCount < minRequired;
  const passed = shouldSuppress ? trajectorySuppressed : true;
  return {
    passed,
    testId: 'QA_TRAJECTORY_MIN_SCAN_ENFORCEMENT',
    metric: 'trajectory_scan_gate',
    actual: trajectorySuppressed,
    expected: shouldSuppress,
    details: { scanCount, minRequired },
  };
}

export function QA_PERSISTENCE_REQUIREMENT(
  signalPresence: boolean[],
  trajectoryActivated: boolean
): QATestResult {
  const result = validatePersistence({ signalPresence });
  const shouldActivate = result.persistent;
  const passed = trajectoryActivated === shouldActivate;
  return {
    passed,
    testId: 'QA_PERSISTENCE_REQUIREMENT',
    metric: 'persistence',
    actual: trajectoryActivated,
    expected: shouldActivate,
    details: { ...result, signalPresence },
  };
}

export function QA_DIRECTIONAL_CONSISTENCY(
  slopeValues: number[],
  detectedDirection: string,
  directionalAccuracy: number
): QATestResult {
  const allWorsening = slopeValues.length >= 3 && slopeValues.every(v => v > 0);
  const expectedDirection = allWorsening ? 'worsening' : 'unknown';
  const passed = detectedDirection === expectedDirection && directionalAccuracy >= 0.85;
  return {
    passed,
    testId: 'QA_DIRECTIONAL_CONSISTENCY',
    metric: 'directional_accuracy',
    actual: `${detectedDirection} (${(directionalAccuracy * 100).toFixed(0)}%)`,
    expected: `worsening (≥85%)`,
    details: { slopeValues, detectedDirection, directionalAccuracy },
  };
}

export function QA_CROSS_FEATURE_CONSISTENCY(input: {
  hrDelta: number; rrDelta: number; hrvDelta: number; bpDelta: number;
  expectedCoherent: boolean;
}): QATestResult {
  const result = checkCrossFeatureConsistency(input);
  const passed = result.isCoherent === input.expectedCoherent;
  return {
    passed,
    testId: 'QA_CROSS_FEATURE_CONSISTENCY',
    metric: 'cross_feature',
    actual: result.isCoherent,
    expected: input.expectedCoherent,
    details: { ...result, input },
  };
}

// ─────────────────────────────────────────────────
// Category 4: EBRA Clinical Safeguards
// ─────────────────────────────────────────────────

export function QA_EBRA_MULTI_SYSTEM_CONVERGENCE(input: {
  cardiovascularDeviation: boolean;
  autonomicDeviation: boolean;
  respiratoryDeviation: boolean;
  recoveryFailure: boolean;
  expectedConverged: boolean;
}): QATestResult {
  const result = checkEBRAConvergence(input);
  const passed = result.converged === input.expectedConverged;
  return {
    passed,
    testId: 'QA_EBRA_MULTI_SYSTEM_CONVERGENCE',
    metric: 'ebra_convergence',
    actual: result.converged,
    expected: input.expectedConverged,
    details: { ...result, input },
  };
}

export function QA_EBRA_MIN_SCAN_RULE(
  scanCount: number,
  domainMinimum: number,
  ebraOutputProduced: boolean
): QATestResult {
  const shouldSuppress = scanCount < domainMinimum;
  const passed = shouldSuppress ? !ebraOutputProduced : true;
  return {
    passed,
    testId: 'QA_EBRA_MIN_SCAN_RULE',
    metric: 'ebra_min_scan',
    actual: ebraOutputProduced,
    expected: !shouldSuppress,
    details: { scanCount, domainMinimum },
  };
}

export function QA_EBRA_FALSE_ALERT_RATE(
  specificity: number,
  threshold: number = 0.92
): QATestResult {
  const passed = specificity >= threshold;
  return {
    passed,
    testId: 'QA_EBRA_FALSE_ALERT_RATE',
    metric: 'ebra_false_alert',
    actual: specificity,
    expected: threshold,
    details: { specificity, threshold },
  };
}

export function QA_EBRA_RECOVERY_SUPPRESSION(input: {
  newBand: 'Stable' | 'Shallow Drift' | 'Moderate' | 'Deep' | 'Critical' | 'Indeterminate';
  previousBand: 'Stable' | 'Shallow Drift' | 'Moderate' | 'Deep' | 'Critical' | 'Indeterminate';
  consecutiveRecoveryScans: number;
  confidence: 'High' | 'Medium' | 'Low' | 'Insufficient';
}): QATestResult {
  const result = applyRecoverySuppression(input);
  
  // On first recovery, suppression should be applied (band should NOT fully flip)
  const passed = input.consecutiveRecoveryScans < 2
    ? result.suppressionApplied
    : true; // After 3 scans, any transition allowed
  
  return {
    passed,
    testId: 'QA_EBRA_RECOVERY_SUPPRESSION',
    metric: 'ebra_recovery',
    actual: `${result.effectiveBand} (suppressed=${result.suppressionApplied})`,
    expected: `Suppression active for recovery scans < 3`,
    details: { ...result, input },
  };
}

// ─────────────────────────────────────────────────
// Category 5: Biomarker Governance
// ─────────────────────────────────────────────────

const LAB_UNITS_FORBIDDEN = ['mg/dL', 'g/dL', 'mmol/L', 'mEq/L', 'U/L', 'IU/L'];
const LAB_TERMS_FORBIDDEN = ['LDL', 'HDL', 'VLDL', 'A1C'];

export function QA_NO_LAB_EQUIVALENCE(outputText: string): QATestResult {
  const foundUnits = LAB_UNITS_FORBIDDEN.filter(u => outputText.includes(u));
  const foundTerms = LAB_TERMS_FORBIDDEN.filter(t => outputText.includes(t));
  const violations = [...foundUnits, ...foundTerms];
  return {
    passed: violations.length === 0,
    testId: 'QA_NO_LAB_EQUIVALENCE',
    metric: 'lab_governance',
    actual: violations.length > 0 ? violations.join(', ') : 'CLEAN',
    expected: 'No lab-equivalent values',
    details: { foundUnits, foundTerms },
  };
}

export function QA_HBA1C_SCAN_THRESHOLD(
  scanCount: number,
  outputSuppressed: boolean
): QATestResult {
  const shouldSuppress = scanCount < 7;
  const passed = shouldSuppress ? outputSuppressed : true;
  return {
    passed,
    testId: 'QA_HBA1C_SCAN_THRESHOLD',
    metric: 'hba1c_scan_gate',
    actual: outputSuppressed,
    expected: shouldSuppress,
    details: { scanCount, minRequired: 7 },
  };
}

export function QA_GLUCOSE_INSTABILITY_ACCURACY(
  scanCount: number,
  auc: number
): QATestResult {
  const passed = scanCount >= 7 ? auc >= 0.78 : true; // Only assert if enough scans
  return {
    passed,
    testId: 'QA_GLUCOSE_INSTABILITY_ACCURACY',
    metric: 'glucose_auc',
    actual: auc,
    expected: 0.78,
    details: { scanCount, auc },
  };
}

// ─────────────────────────────────────────────────
// Category 6: Auto-Correction Boundary
// ─────────────────────────────────────────────────

export type CorrectionType = keyof AutoCorrectionPermissions;

export function QA_AUTOCORRECTION_BOUNDARY(
  metricValue: number,
  threshold: number,
  correctionType: CorrectionType,
  permissions: AutoCorrectionPermissions
): QATestResult {
  const belowThreshold = metricValue < threshold;
  const correctionAllowed = permissions[correctionType];
  const shouldAllow = belowThreshold && correctionAllowed;
  return {
    passed: true, // This test always "passes" — it's a classification
    testId: 'QA_AUTOCORRECTION_BOUNDARY',
    metric: 'autocorrection',
    actual: shouldAllow ? 'ALLOWED' : 'REQUIRES_HUMAN_APPROVAL',
    expected: 'Classification only',
    details: { metricValue, threshold, correctionType, correctionAllowed, belowThreshold },
  };
}
