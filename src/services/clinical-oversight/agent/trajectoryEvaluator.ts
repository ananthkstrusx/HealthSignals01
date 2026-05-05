/**
 * Trajectory Evaluator — Dimension 4
 * Evaluates PhysioTrace trajectory alignment using DB-loaded thresholds
 * 
 * DB-DRIVEN: Thresholds loaded from acuvital_coefficient_defaults (domain='trajectory')
 */

import { PhysioTraceState, AcuVitalEstimates, ChecklistItem, AGENT_VERSION } from './types';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

export function evaluatePhysioTraceAlignment(
  physioTrace: PhysioTraceState,
  estimates: AcuVitalEstimates
): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'PhysioTrace Trajectory Alignment',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  // Load thresholds from DB
  const thresholds = coefficientLoaderService.getTrajectoryThresholds();
  const HR_HARD_DELTA = thresholds.hr_hard_delta || 25;
  const HR_SOFT_DELTA = thresholds.hr_soft_delta || 15;
  const SYS_HARD_DELTA = thresholds.sys_hard_delta || 25;
  const SYS_SOFT_DELTA = thresholds.sys_soft_delta || 15;
  const DIA_HARD_DELTA = thresholds.dia_hard_delta || 18;
  const DIA_SOFT_DELTA = thresholds.dia_soft_delta || 10;
  const TRAJECTORY_CONFIDENCE_BYPASS = thresholds.confidence_bypass || 0.50;

  // No trajectory data available — bypass
  if (
    physioTrace.hrMedian === undefined &&
    physioTrace.systolicMedian === undefined
  ) {
    return {
      ...base,
      status: 'validated',
      explanation: 'No PhysioTrace trajectory data available; alignment check bypassed. Longitudinal data will improve this dimension.',
    };
  }

  // If PhysioTrace is unstable, downgrade conservatively (IT-03)
  if (physioTrace.isUnstable) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: 'PhysioTrace reports an unstable physiological trajectory; estimation is accepted with reduced confidence pending trend stabilization.',
    };
  }

  const violations: string[] = [];
  const hardViolations: string[] = [];

  // HR alignment (UT-04)
  if (
    physioTrace.hrMedian !== undefined &&
    estimates.heartRate !== undefined &&
    (physioTrace.hrTrajectoryConfidence ?? 1) >= TRAJECTORY_CONFIDENCE_BYPASS
  ) {
    const delta = Math.abs(estimates.heartRate - physioTrace.hrMedian);
    if (delta > HR_HARD_DELTA) {
      hardViolations.push(`HR spike: ${estimates.heartRate} bpm vs trajectory median ${physioTrace.hrMedian} bpm (Δ${delta.toFixed(0)} bpm)`);
    } else if (delta > HR_SOFT_DELTA) {
      violations.push(`HR deviation: Δ${delta.toFixed(0)} bpm from trajectory median`);
    }
  }

  // Systolic BP alignment
  if (
    physioTrace.systolicMedian !== undefined &&
    estimates.systolicBP !== undefined &&
    (physioTrace.bpTrajectoryConfidence ?? 1) >= TRAJECTORY_CONFIDENCE_BYPASS
  ) {
    const delta = Math.abs(estimates.systolicBP - physioTrace.systolicMedian);
    if (delta > SYS_HARD_DELTA) {
      hardViolations.push(`Systolic BP spike: ${estimates.systolicBP} mmHg vs trajectory median ${physioTrace.systolicMedian} mmHg (Δ${delta.toFixed(0)} mmHg)`);
    } else if (delta > SYS_SOFT_DELTA) {
      violations.push(`Systolic BP deviation: Δ${delta.toFixed(0)} mmHg from trajectory median`);
    }
  }

  // Diastolic BP alignment
  if (
    physioTrace.diastolicMedian !== undefined &&
    estimates.diastolicBP !== undefined &&
    (physioTrace.bpTrajectoryConfidence ?? 1) >= TRAJECTORY_CONFIDENCE_BYPASS
  ) {
    const delta = Math.abs(estimates.diastolicBP - physioTrace.diastolicMedian);
    if (delta > DIA_HARD_DELTA) {
      hardViolations.push(`Diastolic BP spike: Δ${delta.toFixed(0)} mmHg from trajectory median`);
    } else if (delta > DIA_SOFT_DELTA) {
      violations.push(`Diastolic BP deviation: Δ${delta.toFixed(0)} mmHg from trajectory median`);
    }
  }

  if (hardViolations.length > 0) {
    return {
      ...base,
      status: 'not_validated',
      explanation: `Trajectory violation detected: ${hardViolations[0]}. This estimation cannot be confirmed against longitudinal trend.`,
    };
  }

  if (violations.length > 0) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: `Estimation deviates from PhysioTrace trajectory: ${violations[0]}. Accepted with reduced confidence.`,
    };
  }

  return {
    ...base,
    status: 'validated',
    explanation: 'Estimation is consistent with the PhysioTrace longitudinal trajectory for all measured parameters.',
  };
}
