/**
 * VitalFusion Success Metrics Tracker
 * 
 * Tracks KPIs per governance spec:
 * - RMSE reduction target: ≥30% versus baseline
 * - Sensitivity/specificity targets: ≥90% post-calibration
 * - Quality-gated inference failure rate: <5%
 * - End-to-end inference latency: ≤150 ms
 * - Bias delta across demographic cohorts: ≤5%
 */

import { secureLog } from '@/utils/secureLogger';

/** Success metric types */
export type MetricType = 
  | 'rmse_reduction'
  | 'sensitivity'
  | 'specificity'
  | 'failure_rate'
  | 'latency'
  | 'bias_delta';

/** Target thresholds per governance spec */
export const SUCCESS_TARGETS: Record<MetricType, { target: number; operator: 'gte' | 'lte' }> = {
  rmse_reduction: { target: 0.30, operator: 'gte' },      // ≥30% reduction
  sensitivity: { target: 0.90, operator: 'gte' },          // ≥90%
  specificity: { target: 0.90, operator: 'gte' },          // ≥90%
  failure_rate: { target: 0.05, operator: 'lte' },         // <5%
  latency: { target: 150, operator: 'lte' },               // ≤150ms
  bias_delta: { target: 0.05, operator: 'lte' }            // ≤5%
};

/** Metric observation */
export interface MetricObservation {
  id: string;
  metricType: MetricType;
  value: number;
  biomarker?: string;
  cohort?: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

/** Aggregated metric statistics */
export interface MetricStats {
  metricType: MetricType;
  current: number;
  target: number;
  meetingTarget: boolean;
  trend: 'improving' | 'stable' | 'degrading';
  observations: number;
  lastUpdated: string;
  history: { value: number; timestamp: string }[];
}

/** Latency budget breakdown */
export interface LatencyBudget {
  layer: string;
  budgetMs: number;
  actualMs: number;
  withinBudget: boolean;
}

/** Full latency timing */
export interface LatencyTiming {
  scanId: string;
  totalMs: number;
  breakdown: LatencyBudget[];
  withinBudget: boolean;
  timestamp: string;
}

/** Overall success metrics state */
export interface SuccessMetricsState {
  metrics: Record<MetricType, MetricStats>;
  latencyTimings: LatencyTiming[];
  alerts: MetricAlert[];
  lastAuditAt: string | null;
}

/** Metric alert */
export interface MetricAlert {
  id: string;
  metricType: MetricType;
  severity: 'warning' | 'critical';
  message: string;
  value: number;
  target: number;
  timestamp: string;
  acknowledged: boolean;
}

const STORAGE_KEY = 'vf_success_metrics';
const MAX_HISTORY = 100;
const MAX_LATENCY_TIMINGS = 50;

// Latency budget allocation (total: 150ms)
const LATENCY_BUDGETS: Record<string, number> = {
  'signal_acquisition': 20,
  'quality_assessment': 15,
  'roi_extraction': 20,
  'feature_extraction': 25,
  'model_inference': 40,
  'calibration': 15,
  'output_formatting': 15
};

/**
 * Get success metrics state
 */
export function getSuccessMetricsState(): SuccessMetricsState {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  
  // Initialize empty state
  const initialMetrics: Record<MetricType, MetricStats> = {} as any;
  for (const metricType of Object.keys(SUCCESS_TARGETS) as MetricType[]) {
    initialMetrics[metricType] = {
      metricType,
      current: 0,
      target: SUCCESS_TARGETS[metricType].target,
      meetingTarget: false,
      trend: 'stable',
      observations: 0,
      lastUpdated: new Date().toISOString(),
      history: []
    };
  }
  
  return {
    metrics: initialMetrics,
    latencyTimings: [],
    alerts: [],
    lastAuditAt: null
  };
}

/**
 * Store success metrics state
 */
function storeSuccessMetricsState(state: SuccessMetricsState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Generate unique ID
 */
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Check if value meets target
 */
function meetsTarget(value: number, target: number, operator: 'gte' | 'lte'): boolean {
  return operator === 'gte' ? value >= target : value <= target;
}

/**
 * Compute trend from history
 */
function computeTrend(history: { value: number; timestamp: string }[]): 'improving' | 'stable' | 'degrading' {
  if (history.length < 3) return 'stable';
  
  const recent = history.slice(-5);
  const older = history.slice(-10, -5);
  
  if (older.length === 0) return 'stable';
  
  const recentAvg = recent.reduce((a, b) => a + b.value, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b.value, 0) / older.length;
  
  const change = recentAvg - olderAvg;
  const threshold = 0.02; // 2% change threshold
  
  if (Math.abs(change) < threshold) return 'stable';
  return change > 0 ? 'improving' : 'degrading';
}

/**
 * Record a metric observation
 */
export function recordMetric(
  metricType: MetricType,
  value: number,
  biomarker?: string,
  cohort?: string,
  context?: Record<string, unknown>
): MetricObservation {
  const state = getSuccessMetricsState();
  const targetConfig = SUCCESS_TARGETS[metricType];
  
  const observation: MetricObservation = {
    id: generateId(),
    metricType,
    value,
    biomarker,
    cohort,
    context,
    timestamp: new Date().toISOString()
  };
  
  // Update metric stats
  const stats = state.metrics[metricType];
  stats.current = value;
  stats.observations++;
  stats.lastUpdated = observation.timestamp;
  stats.meetingTarget = meetsTarget(value, targetConfig.target, targetConfig.operator);
  
  // Add to history
  stats.history.push({ value, timestamp: observation.timestamp });
  if (stats.history.length > MAX_HISTORY) {
    stats.history = stats.history.slice(-MAX_HISTORY);
  }
  
  // Compute trend
  stats.trend = computeTrend(stats.history);
  
  // Check for alerts
  if (!stats.meetingTarget) {
    const severity = determineSeverity(value, targetConfig.target, targetConfig.operator);
    
    const alert: MetricAlert = {
      id: generateId(),
      metricType,
      severity,
      message: `${metricType} is ${value.toFixed(3)} (target: ${targetConfig.operator === 'gte' ? '≥' : '≤'}${targetConfig.target})`,
      value,
      target: targetConfig.target,
      timestamp: observation.timestamp,
      acknowledged: false
    };
    
    state.alerts.push(alert);
    
    secureLog.log(`⚠️ VitalFusion Metrics: Alert - ${metricType}`, {
      value: value.toFixed(3),
      target: targetConfig.target,
      severity
    });
  }
  
  storeSuccessMetricsState(state);
  
  secureLog.log('📊 VitalFusion Metrics: Recorded', {
    metricType,
    value: value.toFixed(3),
    meetingTarget: stats.meetingTarget,
    trend: stats.trend
  });
  
  return observation;
}

/**
 * Determine alert severity
 */
function determineSeverity(value: number, target: number, operator: 'gte' | 'lte'): 'warning' | 'critical' {
  const delta = operator === 'gte' ? target - value : value - target;
  const threshold = target * 0.1; // 10% of target
  
  return delta > threshold ? 'critical' : 'warning';
}

/**
 * Record latency timing for a scan
 */
export function recordLatencyTiming(
  scanId: string,
  breakdown: Record<string, number>
): LatencyTiming {
  const state = getSuccessMetricsState();
  
  const budgets: LatencyBudget[] = [];
  let totalMs = 0;
  
  for (const [layer, actualMs] of Object.entries(breakdown)) {
    const budgetMs = LATENCY_BUDGETS[layer] || 20;
    totalMs += actualMs;
    
    budgets.push({
      layer,
      budgetMs,
      actualMs,
      withinBudget: actualMs <= budgetMs
    });
  }
  
  const timing: LatencyTiming = {
    scanId,
    totalMs,
    breakdown: budgets,
    withinBudget: totalMs <= 150,
    timestamp: new Date().toISOString()
  };
  
  state.latencyTimings.push(timing);
  if (state.latencyTimings.length > MAX_LATENCY_TIMINGS) {
    state.latencyTimings = state.latencyTimings.slice(-MAX_LATENCY_TIMINGS);
  }
  
  // Record as metric
  recordMetric('latency', totalMs);
  
  // Alert on budget violations
  if (!timing.withinBudget) {
    const violatingLayers = budgets.filter(b => !b.withinBudget);
    
    secureLog.log('⚠️ VitalFusion Metrics: Latency budget exceeded', {
      scanId,
      totalMs,
      budgetMs: 150,
      violations: violatingLayers.map(l => `${l.layer}: ${l.actualMs}ms > ${l.budgetMs}ms`)
    });
  }
  
  storeSuccessMetricsState(state);
  
  return timing;
}

/**
 * Get current status of all success metrics
 */
export function getMetricsDashboard(): {
  overallStatus: 'healthy' | 'warning' | 'critical';
  metrics: Record<MetricType, MetricStats>;
  activeAlerts: MetricAlert[];
  latencyP50: number;
  latencyP95: number;
  lastAudit: string | null;
} {
  const state = getSuccessMetricsState();
  
  // Calculate latency percentiles
  const latencies = state.latencyTimings.map(t => t.totalMs).sort((a, b) => a - b);
  const p50Index = Math.floor(latencies.length * 0.5);
  const p95Index = Math.floor(latencies.length * 0.95);
  
  const latencyP50 = latencies[p50Index] || 0;
  const latencyP95 = latencies[p95Index] || 0;
  
  // Active (unacknowledged) alerts
  const activeAlerts = state.alerts.filter(a => !a.acknowledged);
  
  // Determine overall status
  const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical');
  const warningAlerts = activeAlerts.filter(a => a.severity === 'warning');
  
  let overallStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
  if (criticalAlerts.length > 0) {
    overallStatus = 'critical';
  } else if (warningAlerts.length > 0) {
    overallStatus = 'warning';
  }
  
  return {
    overallStatus,
    metrics: state.metrics,
    activeAlerts,
    latencyP50,
    latencyP95,
    lastAudit: state.lastAuditAt
  };
}

/**
 * Record RMSE reduction
 */
export function recordRMSEReduction(
  biomarker: string,
  currentRMSE: number,
  baselineRMSE: number
): void {
  const reduction = baselineRMSE > 0 
    ? (baselineRMSE - currentRMSE) / baselineRMSE 
    : 0;
  
  recordMetric('rmse_reduction', reduction, biomarker);
}

/**
 * Record sensitivity/specificity
 */
export function recordSensitivitySpecificity(
  biomarker: string,
  sensitivity: number,
  specificity: number
): void {
  recordMetric('sensitivity', sensitivity, biomarker);
  recordMetric('specificity', specificity, biomarker);
}

/**
 * Record quality-gated failure rate
 */
export function recordFailureRate(failureRate: number): void {
  recordMetric('failure_rate', failureRate);
}

/**
 * Record bias delta for a cohort
 */
export function recordBiasDelta(
  biomarker: string,
  cohort: string,
  biasDelta: number
): void {
  recordMetric('bias_delta', biasDelta, biomarker, cohort);
}

/**
 * Acknowledge an alert
 */
export function acknowledgeAlert(alertId: string): void {
  const state = getSuccessMetricsState();
  const alert = state.alerts.find(a => a.id === alertId);
  if (alert) {
    alert.acknowledged = true;
    storeSuccessMetricsState(state);
  }
}

/**
 * Clear old alerts
 */
export function clearOldAlerts(daysOld: number = 7): void {
  const state = getSuccessMetricsState();
  const cutoff = Date.now() - daysOld * 24 * 60 * 60 * 1000;
  
  state.alerts = state.alerts.filter(a => 
    new Date(a.timestamp).getTime() > cutoff || !a.acknowledged
  );
  
  storeSuccessMetricsState(state);
}

/**
 * Run full metrics audit
 */
export function runMetricsAudit(): {
  passed: boolean;
  summary: string;
  details: Record<MetricType, { passed: boolean; current: number; target: number }>;
} {
  const state = getSuccessMetricsState();
  const details: Record<MetricType, { passed: boolean; current: number; target: number }> = {} as any;
  
  let allPassed = true;
  
  for (const metricType of Object.keys(SUCCESS_TARGETS) as MetricType[]) {
    const stats = state.metrics[metricType];
    const targetConfig = SUCCESS_TARGETS[metricType];
    const passed = meetsTarget(stats.current, targetConfig.target, targetConfig.operator);
    
    details[metricType] = {
      passed,
      current: stats.current,
      target: targetConfig.target
    };
    
    if (!passed) allPassed = false;
  }
  
  state.lastAuditAt = new Date().toISOString();
  storeSuccessMetricsState(state);
  
  const failedMetrics = Object.entries(details)
    .filter(([_, d]) => !d.passed)
    .map(([m, _]) => m);
  
  const summary = allPassed 
    ? 'All success metrics are within targets'
    : `${failedMetrics.length} metric(s) below target: ${failedMetrics.join(', ')}`;
  
  secureLog.log(allPassed ? '✅' : '⚠️' + ' VitalFusion Metrics Audit', {
    passed: allPassed,
    failedMetrics: failedMetrics.length
  });
  
  return { passed: allPassed, summary, details };
}

/**
 * Reset all metrics (for testing)
 */
export function resetSuccessMetrics(): void {
  localStorage.removeItem(STORAGE_KEY);
  secureLog.log('🗑️ VitalFusion Metrics: Reset');
}

/**
 * Get latency budget status
 */
export function getLatencyBudgetStatus(): {
  totalBudget: number;
  layerBudgets: Record<string, number>;
  recentViolations: { layer: string; count: number }[];
} {
  const state = getSuccessMetricsState();
  const totalBudget = Object.values(LATENCY_BUDGETS).reduce((a, b) => a + b, 0);
  
  // Count violations per layer
  const violationCounts: Record<string, number> = {};
  for (const timing of state.latencyTimings.slice(-20)) {
    for (const budget of timing.breakdown) {
      if (!budget.withinBudget) {
        violationCounts[budget.layer] = (violationCounts[budget.layer] || 0) + 1;
      }
    }
  }
  
  const recentViolations = Object.entries(violationCounts)
    .map(([layer, count]) => ({ layer, count }))
    .sort((a, b) => b.count - a.count);
  
  return {
    totalBudget,
    layerBudgets: LATENCY_BUDGETS,
    recentViolations
  };
}
