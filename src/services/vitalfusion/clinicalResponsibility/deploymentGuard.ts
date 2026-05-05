/**
 * Principle #10: QA Twin & Deployment Enforcement
 * 
 * Before deployment:
 * - Compare metrics to last validated baseline
 * - Block release if R² degrades, coverage drops, or confidence inflation detected
 * - Log all decisions for auditability
 */

import type {
  DeploymentEnforcementResult,
  DeploymentDecision,
  BaselineComparison,
  DeploymentConfig
} from '@/types/clinicalResponsibility';

// Default deployment configuration
export const DEFAULT_DEPLOYMENT_CONFIG: DeploymentConfig = {
  r2DegradationThreshold: 0.05, // Max 5% R² drop allowed
  coverageDropThreshold: 10, // Max 10 percentage points drop
  confidenceInflationThreshold: 0.15, // Max 15% confidence increase
  requireManualReviewOnBlock: true
};

// HR Governance deployment thresholds
export const HR_GOVERNANCE_THRESHOLDS = {
  rrHarmonicRejectionRate: 1.0, // Must be 100%
  baselineBandEnforcementRate: 1.0, // Must be 100%
  temporalCoherenceEnforcementRate: 1.0, // Must be 100%
  preFormulaGuardActivationRate: 1.0 // Must be 100%
};

/**
 * Check HR governance metrics for deployment readiness
 */
export function checkHRGovernanceMetrics(
  metrics: Record<string, number>
): { passed: boolean; violations: string[] } {
  const violations: string[] = [];
  
  const rrRejectionRate = metrics['hr_governance_rr_harmonic_rejection_rate'];
  const bandEnforcementRate = metrics['hr_governance_baseline_band_enforcement_rate'];
  const temporalEnforcementRate = metrics['hr_governance_temporal_coherence_rate'];
  const guardActivationRate = metrics['hr_governance_pre_formula_guard_rate'];
  
  if (rrRejectionRate !== undefined && rrRejectionRate < HR_GOVERNANCE_THRESHOLDS.rrHarmonicRejectionRate) {
    violations.push(`RR harmonic rejection rate ${(rrRejectionRate * 100).toFixed(1)}% (must be 100%)`);
  }
  
  if (bandEnforcementRate !== undefined && bandEnforcementRate < HR_GOVERNANCE_THRESHOLDS.baselineBandEnforcementRate) {
    violations.push(`Baseline band enforcement rate ${(bandEnforcementRate * 100).toFixed(1)}% (must be 100%)`);
  }
  
  if (temporalEnforcementRate !== undefined && temporalEnforcementRate < HR_GOVERNANCE_THRESHOLDS.temporalCoherenceEnforcementRate) {
    violations.push(`Temporal coherence enforcement rate ${(temporalEnforcementRate * 100).toFixed(1)}% (must be 100%)`);
  }
  
  if (guardActivationRate !== undefined && guardActivationRate < HR_GOVERNANCE_THRESHOLDS.preFormulaGuardActivationRate) {
    violations.push(`Pre-formula guard activation rate ${(guardActivationRate * 100).toFixed(1)}% (must be 100%)`);
  }
  
  return {
    passed: violations.length === 0,
    violations
  };
}

// In-memory baseline storage (in production, persisted to database)
interface ValidationBaseline {
  timestamp: Date;
  metrics: Record<string, number>;
  version: string;
  approvedBy: string;
}

let currentBaseline: ValidationBaseline | null = null;

/**
 * Set the validated baseline for comparison
 */
export function setValidatedBaseline(
  metrics: Record<string, number>,
  version: string,
  approvedBy: string
): void {
  currentBaseline = {
    timestamp: new Date(),
    metrics,
    version,
    approvedBy
  };
}

/**
 * Get the current validated baseline
 */
export function getValidatedBaseline(): ValidationBaseline | null {
  return currentBaseline;
}

/**
 * Clear the baseline (for testing)
 */
export function clearBaseline(): void {
  currentBaseline = null;
}

/**
 * Compare a single metric to baseline
 */
function compareMetric(
  metricName: string,
  currentValue: number,
  baselineValue: number
): BaselineComparison {
  const delta = currentValue - baselineValue;
  const deltaPct = baselineValue !== 0 ? (delta / baselineValue) * 100 : 0;
  
  // Determine if degraded based on metric type
  let degraded = false;
  
  if (metricName.includes('r2') || metricName.includes('R2')) {
    // For R², lower is worse
    degraded = delta < 0;
  } else if (metricName.includes('coverage')) {
    // For coverage, lower is worse
    degraded = delta < 0;
  } else if (metricName.includes('confidence')) {
    // For confidence, higher might indicate inflation (which is bad)
    degraded = delta > 0 && deltaPct > 15;
  } else if (metricName.includes('error') || metricName.includes('mae') || metricName.includes('mape')) {
    // For errors, higher is worse
    degraded = delta > 0;
  }
  
  return {
    metric: metricName,
    baselineValue,
    currentValue,
    delta,
    deltaPct,
    degraded
  };
}

/**
 * Check for R² degradation
 */
function checkR2Degradation(
  comparisons: BaselineComparison[],
  threshold: number
): { degraded: boolean; details: string[] } {
  const r2Comparisons = comparisons.filter(c => 
    c.metric.toLowerCase().includes('r2') || c.metric.toLowerCase().includes('rsquared')
  );
  
  const details: string[] = [];
  let degraded = false;
  
  for (const comp of r2Comparisons) {
    if (comp.degraded && Math.abs(comp.deltaPct) > threshold * 100) {
      degraded = true;
      details.push(`${comp.metric}: ${comp.baselineValue.toFixed(3)} → ${comp.currentValue.toFixed(3)} (${comp.deltaPct.toFixed(1)}% drop)`);
    }
  }
  
  return { degraded, details };
}

/**
 * Check for coverage drop
 */
function checkCoverageDrop(
  comparisons: BaselineComparison[],
  threshold: number
): { dropped: boolean; details: string[] } {
  const coverageComparisons = comparisons.filter(c => 
    c.metric.toLowerCase().includes('coverage')
  );
  
  const details: string[] = [];
  let dropped = false;
  
  for (const comp of coverageComparisons) {
    if (comp.degraded && Math.abs(comp.delta) > threshold) {
      dropped = true;
      details.push(`${comp.metric}: ${(comp.baselineValue * 100).toFixed(1)}% → ${(comp.currentValue * 100).toFixed(1)}% (${comp.delta.toFixed(1)} pp drop)`);
    }
  }
  
  return { dropped, details };
}

/**
 * Check for confidence inflation
 */
function checkConfidenceInflation(
  comparisons: BaselineComparison[],
  threshold: number
): { inflated: boolean; details: string[] } {
  const confidenceComparisons = comparisons.filter(c => 
    c.metric.toLowerCase().includes('confidence') && !c.metric.toLowerCase().includes('interval')
  );
  
  const details: string[] = [];
  let inflated = false;
  
  for (const comp of confidenceComparisons) {
    if (comp.delta > 0 && comp.deltaPct > threshold * 100) {
      inflated = true;
      details.push(`${comp.metric}: ${comp.baselineValue.toFixed(3)} → ${comp.currentValue.toFixed(3)} (+${comp.deltaPct.toFixed(1)}% inflation)`);
    }
  }
  
  return { inflated, details };
}

/**
 * Determine deployment decision
 */
function determineDecision(
  r2Degraded: boolean,
  coverageDropped: boolean,
  confidenceInflated: boolean,
  config: DeploymentConfig
): DeploymentDecision {
  if (r2Degraded || coverageDropped || confidenceInflated) {
    return config.requireManualReviewOnBlock ? 'review' : 'block';
  }
  return 'allow';
}

interface DeploymentCheckInput {
  currentMetrics: Record<string, number>;
  version: string;
  actor: string;
}

/**
 * Main deployment enforcement check
 */
export function checkDeploymentReadiness(
  input: DeploymentCheckInput,
  config: DeploymentConfig = DEFAULT_DEPLOYMENT_CONFIG
): DeploymentEnforcementResult {
  const auditTrail: DeploymentEnforcementResult['auditTrail'] = [];
  const timestamp = new Date();
  
  auditTrail.push({
    timestamp,
    decision: 'review',
    reason: 'Deployment check initiated',
    actor: input.actor
  });
  
  // If no baseline, can't compare - require review
  if (!currentBaseline) {
    auditTrail.push({
      timestamp: new Date(),
      decision: 'review',
      reason: 'No validated baseline exists - manual review required',
      actor: input.actor
    });
    
    return {
      decision: 'review',
      baselineComparisons: [],
      blockingReasons: ['No validated baseline for comparison'],
      r2Degraded: false,
      coverageDrop: 0,
      confidenceInflationDetected: false,
      lastValidatedBaseline: null,
      auditTrail
    };
  }
  
  // Compare all metrics
  const comparisons: BaselineComparison[] = [];
  
  for (const [metricName, currentValue] of Object.entries(input.currentMetrics)) {
    const baselineValue = currentBaseline.metrics[metricName];
    if (baselineValue !== undefined) {
      comparisons.push(compareMetric(metricName, currentValue, baselineValue));
    }
  }
  
  // Check for degradation
  const r2Check = checkR2Degradation(comparisons, config.r2DegradationThreshold);
  const coverageCheck = checkCoverageDrop(comparisons, config.coverageDropThreshold);
  const confidenceCheck = checkConfidenceInflation(comparisons, config.confidenceInflationThreshold);
  
  // Collect blocking reasons
  const blockingReasons: string[] = [];
  if (r2Check.degraded) {
    blockingReasons.push(...r2Check.details);
  }
  if (coverageCheck.dropped) {
    blockingReasons.push(...coverageCheck.details);
  }
  if (confidenceCheck.inflated) {
    blockingReasons.push(...confidenceCheck.details);
  }
  
  // Determine decision
  const decision = determineDecision(
    r2Check.degraded,
    coverageCheck.dropped,
    confidenceCheck.inflated,
    config
  );
  
  // Calculate coverage drop (max across all coverage metrics)
  const coverageComparisons = comparisons.filter(c => c.metric.toLowerCase().includes('coverage'));
  const maxCoverageDrop = coverageComparisons.length > 0 
    ? Math.max(...coverageComparisons.filter(c => c.degraded).map(c => Math.abs(c.delta)))
    : 0;
  
  auditTrail.push({
    timestamp: new Date(),
    decision,
    reason: decision === 'allow' 
      ? 'All metrics within acceptable thresholds'
      : `Blocked due to: ${blockingReasons.join('; ')}`,
    actor: input.actor
  });
  
  return {
    decision,
    baselineComparisons: comparisons,
    blockingReasons,
    r2Degraded: r2Check.degraded,
    coverageDrop: maxCoverageDrop * 100, // Convert to percentage points
    confidenceInflationDetected: confidenceCheck.inflated,
    lastValidatedBaseline: currentBaseline.timestamp,
    auditTrail
  };
}

/**
 * Approve deployment after manual review
 */
export function approveDeploymentAfterReview(
  input: DeploymentCheckInput,
  reviewNotes: string
): DeploymentEnforcementResult {
  const result = checkDeploymentReadiness(input);
  
  if (result.decision === 'review') {
    result.auditTrail.push({
      timestamp: new Date(),
      decision: 'allow',
      reason: `Manually approved after review: ${reviewNotes}`,
      actor: input.actor
    });
    result.decision = 'allow';
  }
  
  return result;
}

/**
 * Get deployment readiness summary
 */
export function getDeploymentSummary(result: DeploymentEnforcementResult): string {
  if (result.decision === 'allow') {
    return '✅ Deployment approved - all metrics within thresholds';
  }
  
  if (result.decision === 'review') {
    return `⚠️ Manual review required - ${result.blockingReasons.length} concern(s) detected`;
  }
  
  return `❌ Deployment blocked - ${result.blockingReasons.length} threshold violation(s)`;
}
