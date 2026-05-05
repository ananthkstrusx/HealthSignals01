/**
 * VitalFusion Clinical Feedback Loop
 * 
 * Layer 10 compliance: Clinical Validation & Learning Loop
 * - Consume validation results
 * - Flag degrading biomarker performance
 * - Suggest recalibration or retraining
 * - Enforce fairness thresholds before deployment
 */

import { secureLog } from '@/utils/secureLogger';

/** Performance threshold configuration */
export interface PerformanceThresholds {
  rmseMaxDelta: number;        // Max RMSE increase vs baseline
  sensitivityMin: number;       // Minimum sensitivity (target: ≥90%)
  specificityMin: number;       // Minimum specificity (target: ≥90%)
  biasMaxDelta: number;        // Max bias delta across cohorts (target: ≤5%)
  failureRateMax: number;      // Max quality-gated failure rate (target: <5%)
}

/** Default thresholds per governance spec */
export const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  rmseMaxDelta: 0.30,          // 30% RMSE reduction target
  sensitivityMin: 0.90,         // 90% minimum
  specificityMin: 0.90,         // 90% minimum
  biasMaxDelta: 0.05,          // 5% max delta
  failureRateMax: 0.05         // 5% max failure rate
};

/** Biomarker performance record */
export interface BiomarkerPerformance {
  biomarker: string;
  rmse: number;
  rmseBaseline: number;
  rmseDelta: number;           // (rmse - baseline) / baseline
  sensitivity: number;
  specificity: number;
  sampleCount: number;
  lastUpdated: string;
}

/** Cohort bias record */
export interface CohortBiasRecord {
  cohortId: string;
  cohortDescription: string;   // e.g., "Age 18-30", "Female", "Fitzpatrick V-VI"
  biomarker: string;
  meanError: number;
  stdError: number;
  sampleCount: number;
}

/** Fairness audit result */
export interface FairnessAudit {
  biomarker: string;
  cohortBias: CohortBiasRecord[];
  maxBiasDelta: number;
  passesFairnessCheck: boolean;
  recommendations: string[];
  auditTimestamp: string;
}

/** Feedback loop action */
export interface FeedbackAction {
  actionType: 'recalibrate' | 'retrain' | 'alert' | 'block_deployment' | 'none';
  biomarker: string;
  severity: 'critical' | 'warning' | 'info';
  reason: string;
  recommendation: string;
  timestamp: string;
}

/** Learning loop state */
export interface LearningLoopState {
  biomarkerPerformance: Record<string, BiomarkerPerformance>;
  fairnessAudits: FairnessAudit[];
  pendingActions: FeedbackAction[];
  lastEvaluationAt: string | null;
  deploymentBlocked: boolean;
  blockReason: string | null;
}

const STORAGE_KEY = 'vf_clinical_feedback_loop';

/**
 * Get learning loop state
 */
export function getLearningLoopState(): LearningLoopState {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return {
    biomarkerPerformance: {},
    fairnessAudits: [],
    pendingActions: [],
    lastEvaluationAt: null,
    deploymentBlocked: false,
    blockReason: null
  };
}

/**
 * Store learning loop state
 */
function storeLearningLoopState(state: LearningLoopState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Record biomarker performance from validation
 */
export function recordBiomarkerPerformance(
  biomarker: string,
  rmse: number,
  rmseBaseline: number,
  sensitivity: number,
  specificity: number,
  sampleCount: number
): BiomarkerPerformance {
  const state = getLearningLoopState();
  
  const rmseDelta = rmseBaseline > 0 
    ? (rmse - rmseBaseline) / rmseBaseline 
    : 0;
  
  const performance: BiomarkerPerformance = {
    biomarker,
    rmse,
    rmseBaseline,
    rmseDelta,
    sensitivity,
    specificity,
    sampleCount,
    lastUpdated: new Date().toISOString()
  };
  
  state.biomarkerPerformance[biomarker] = performance;
  storeLearningLoopState(state);
  
  secureLog.log('📊 VitalFusion Feedback: Performance recorded', {
    biomarker,
    rmse: rmse.toFixed(4),
    rmseDelta: (rmseDelta * 100).toFixed(2) + '%',
    sensitivity: (sensitivity * 100).toFixed(1) + '%',
    specificity: (specificity * 100).toFixed(1) + '%'
  });
  
  // Check for threshold violations
  checkPerformanceThresholds(biomarker, performance);
  
  return performance;
}

/**
 * Check performance against thresholds
 */
function checkPerformanceThresholds(
  biomarker: string,
  performance: BiomarkerPerformance,
  thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS
): void {
  const state = getLearningLoopState();
  
  // Check RMSE degradation
  if (performance.rmseDelta > 0) {
    // RMSE increased (bad) instead of decreased
    const action: FeedbackAction = {
      actionType: 'recalibrate',
      biomarker,
      severity: performance.rmseDelta > 0.20 ? 'critical' : 'warning',
      reason: `RMSE increased by ${(performance.rmseDelta * 100).toFixed(1)}% vs baseline`,
      recommendation: 'Consider recalibration with updated training data',
      timestamp: new Date().toISOString()
    };
    state.pendingActions.push(action);
  }
  
  // Check sensitivity
  if (performance.sensitivity < thresholds.sensitivityMin) {
    const action: FeedbackAction = {
      actionType: performance.sensitivity < 0.80 ? 'retrain' : 'recalibrate',
      biomarker,
      severity: performance.sensitivity < 0.80 ? 'critical' : 'warning',
      reason: `Sensitivity ${(performance.sensitivity * 100).toFixed(1)}% below target ${(thresholds.sensitivityMin * 100)}%`,
      recommendation: 'Review and retrain model with additional positive samples',
      timestamp: new Date().toISOString()
    };
    state.pendingActions.push(action);
  }
  
  // Check specificity
  if (performance.specificity < thresholds.specificityMin) {
    const action: FeedbackAction = {
      actionType: performance.specificity < 0.80 ? 'retrain' : 'recalibrate',
      biomarker,
      severity: performance.specificity < 0.80 ? 'critical' : 'warning',
      reason: `Specificity ${(performance.specificity * 100).toFixed(1)}% below target ${(thresholds.specificityMin * 100)}%`,
      recommendation: 'Review and retrain model with additional negative samples',
      timestamp: new Date().toISOString()
    };
    state.pendingActions.push(action);
  }
  
  state.lastEvaluationAt = new Date().toISOString();
  storeLearningLoopState(state);
}

/**
 * Record cohort-level bias data
 */
export function recordCohortBias(
  biomarker: string,
  cohortId: string,
  cohortDescription: string,
  meanError: number,
  stdError: number,
  sampleCount: number
): CohortBiasRecord {
  const record: CohortBiasRecord = {
    cohortId,
    cohortDescription,
    biomarker,
    meanError,
    stdError,
    sampleCount
  };
  
  secureLog.log('📊 VitalFusion Feedback: Cohort bias recorded', {
    biomarker,
    cohort: cohortDescription,
    meanError: meanError.toFixed(4),
    sampleCount
  });
  
  return record;
}

/**
 * Perform fairness audit for a biomarker across cohorts
 */
export function performFairnessAudit(
  biomarker: string,
  cohortBias: CohortBiasRecord[],
  thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS
): FairnessAudit {
  const state = getLearningLoopState();
  
  // Find max bias delta between cohorts
  let maxBiasDelta = 0;
  const meanErrors = cohortBias.map(c => c.meanError);
  
  if (meanErrors.length > 1) {
    const maxError = Math.max(...meanErrors);
    const minError = Math.min(...meanErrors);
    maxBiasDelta = Math.abs(maxError - minError);
  }
  
  const passesFairnessCheck = maxBiasDelta <= thresholds.biasMaxDelta;
  
  const recommendations: string[] = [];
  if (!passesFairnessCheck) {
    recommendations.push(`Bias delta ${(maxBiasDelta * 100).toFixed(1)}% exceeds ${(thresholds.biasMaxDelta * 100)}% threshold`);
    
    // Identify problematic cohorts
    const avgError = meanErrors.reduce((a, b) => a + b, 0) / meanErrors.length;
    for (const cohort of cohortBias) {
      if (Math.abs(cohort.meanError - avgError) > thresholds.biasMaxDelta / 2) {
        recommendations.push(`Cohort "${cohort.cohortDescription}" shows elevated bias - consider cohort-specific calibration`);
      }
    }
  }
  
  const audit: FairnessAudit = {
    biomarker,
    cohortBias,
    maxBiasDelta,
    passesFairnessCheck,
    recommendations,
    auditTimestamp: new Date().toISOString()
  };
  
  // Store audit
  state.fairnessAudits = state.fairnessAudits.filter(a => a.biomarker !== biomarker);
  state.fairnessAudits.push(audit);
  
  // Block deployment if fairness check fails
  if (!passesFairnessCheck) {
    state.deploymentBlocked = true;
    state.blockReason = `Fairness check failed for ${biomarker}: bias delta ${(maxBiasDelta * 100).toFixed(1)}%`;
    
    const action: FeedbackAction = {
      actionType: 'block_deployment',
      biomarker,
      severity: 'critical',
      reason: state.blockReason,
      recommendation: recommendations.join('; '),
      timestamp: new Date().toISOString()
    };
    state.pendingActions.push(action);
  }
  
  storeLearningLoopState(state);
  
  secureLog.log(passesFairnessCheck ? '✅' : '❌' + ' VitalFusion Fairness Audit', {
    biomarker,
    maxBiasDelta: (maxBiasDelta * 100).toFixed(2) + '%',
    threshold: (thresholds.biasMaxDelta * 100) + '%',
    passed: passesFairnessCheck,
    cohortCount: cohortBias.length
  });
  
  return audit;
}

/**
 * Get pending actions for a biomarker
 */
export function getPendingActions(biomarker?: string): FeedbackAction[] {
  const state = getLearningLoopState();
  
  if (biomarker) {
    return state.pendingActions.filter(a => a.biomarker === biomarker);
  }
  return state.pendingActions;
}

/**
 * Clear a pending action (mark as addressed)
 */
export function clearPendingAction(biomarker: string, actionType: string): void {
  const state = getLearningLoopState();
  state.pendingActions = state.pendingActions.filter(
    a => !(a.biomarker === biomarker && a.actionType === actionType)
  );
  storeLearningLoopState(state);
}

/**
 * Check if deployment is blocked
 */
export function isDeploymentBlocked(): { blocked: boolean; reason: string | null } {
  const state = getLearningLoopState();
  return {
    blocked: state.deploymentBlocked,
    reason: state.blockReason
  };
}

/**
 * Clear deployment block (after addressing issues)
 */
export function clearDeploymentBlock(): void {
  const state = getLearningLoopState();
  state.deploymentBlocked = false;
  state.blockReason = null;
  storeLearningLoopState(state);
  
  secureLog.log('✅ VitalFusion Feedback: Deployment block cleared');
}

/**
 * Get feedback loop summary
 */
export function getFeedbackLoopSummary(): {
  biomarkerCount: number;
  pendingActionCount: number;
  criticalCount: number;
  deploymentBlocked: boolean;
  lastEvaluationAt: string | null;
  fairnessAuditsPassed: number;
  fairnessAuditsFailed: number;
} {
  const state = getLearningLoopState();
  
  const criticalCount = state.pendingActions.filter(a => a.severity === 'critical').length;
  const fairnessPassed = state.fairnessAudits.filter(a => a.passesFairnessCheck).length;
  const fairnessFailed = state.fairnessAudits.filter(a => !a.passesFairnessCheck).length;
  
  return {
    biomarkerCount: Object.keys(state.biomarkerPerformance).length,
    pendingActionCount: state.pendingActions.length,
    criticalCount,
    deploymentBlocked: state.deploymentBlocked,
    lastEvaluationAt: state.lastEvaluationAt,
    fairnessAuditsPassed: fairnessPassed,
    fairnessAuditsFailed: fairnessFailed
  };
}

/**
 * Reset feedback loop state
 */
export function resetFeedbackLoop(): void {
  localStorage.removeItem(STORAGE_KEY);
  secureLog.log('🗑️ VitalFusion Feedback: Loop state reset');
}

/**
 * Generate fairness report
 */
export function generateFairnessReport(): {
  summary: string;
  details: FairnessAudit[];
  recommendations: string[];
  deploymentStatus: string;
} {
  const state = getLearningLoopState();
  
  const allRecommendations = state.fairnessAudits.flatMap(a => a.recommendations);
  const failedAudits = state.fairnessAudits.filter(a => !a.passesFairnessCheck);
  
  let summary = '';
  if (failedAudits.length === 0) {
    summary = `All ${state.fairnessAudits.length} fairness audits passed. No demographic bias exceeds threshold.`;
  } else {
    summary = `${failedAudits.length} of ${state.fairnessAudits.length} fairness audits failed. ` +
              `Affected biomarkers: ${failedAudits.map(a => a.biomarker).join(', ')}`;
  }
  
  return {
    summary,
    details: state.fairnessAudits,
    recommendations: [...new Set(allRecommendations)],
    deploymentStatus: state.deploymentBlocked 
      ? `BLOCKED: ${state.blockReason}` 
      : 'Ready for deployment'
  };
}
