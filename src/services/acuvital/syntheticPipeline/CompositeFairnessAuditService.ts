/**
 * Composite Fairness Audit Service
 * Healthcare-Grade Multi-Metric Fairness Evaluation
 * 
 * 4 Metrics:
 * 1. Error Delta (weight: 0.40) — |E_groupA - E_groupB|
 * 2. Relative Error Ratio (weight: 0.20) — max(E) / (min(E) + ε)
 * 3. Calibration Gap (weight: 0.20) — |predicted_risk - actual_outcome| gap across groups
 * 4. Outcome Consistency (weight: 0.20) — P(risk=high | same signals, different group) equality
 * 
 * Edge cases: NaN/Infinity → FAIL, delta=0 → WARN (over-normalization), missing groups → FAIL
 */

import { supabase } from '@/integrations/supabase/client';
import type {
  FairnessReport,
  SubgroupMetrics,
  FitzpatrickType,
  SyntheticRegion,
  BiologicalSex,
  BMICategory,
  ClinicalCondition,
} from '@/types/syntheticPipelineTypes';

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

const EPS = 1e-6;

export type CompositeVerdict = 'PASS' | 'WARN' | 'FAIL';

export interface MetricResult {
  metric: string;
  groupAxis: string;
  groupA: string;
  groupB: string;
  delta: number;
  threshold: number;
  status: CompositeVerdict;
  notes?: string;
}

export interface CompositeMetricScores {
  errorDeltaScore: number;
  relativeErrorRatioScore: number;
  calibrationGapScore: number;
  outcomeConsistencyScore: number;
}

export interface CompositeFairnessResult {
  compositeScore: number;
  compositeVerdict: CompositeVerdict;
  metricScores: CompositeMetricScores;
  metricResults: MetricResult[];
  sampleSizeWarnings: string[];
  overNormalizationWarnings: string[];
  relativeErrorRatio: number;
  calibrationGap: number;
  outcomeConsistency: number;
}

// ═══════════════════════════════════════════════════════════════
// Thresholds & Weights
// ═══════════════════════════════════════════════════════════════

export const COMPOSITE_THRESHOLDS = {
  errorDelta: 0.03,          // ≤ 3%
  relativeErrorRatio: 1.20,  // ≤ 1.20x
  calibrationGap: 0.05,      // ≤ 5%
  outcomeConsistency: 0.05,  // ≤ 5%
  compositePassThreshold: 0.85,
} as const;

export const COMPOSITE_WEIGHTS = {
  errorDelta: 0.40,
  relativeErrorRatio: 0.20,
  calibrationGap: 0.20,
  outcomeConsistency: 0.20,
} as const;

const MIN_GROUP_FRACTION = 0.05; // 5% minimum representation

// ═══════════════════════════════════════════════════════════════
// Core Functions
// ═══════════════════════════════════════════════════════════════

export function computeDelta(a: number, b: number): number {
  if (!isFinite(a) || !isFinite(b)) return Infinity;
  return Math.abs(a - b);
}

export function normalizePercent(value: number): number {
  return value > 1 ? value / 100 : value;
}

function computeRelativeErrorRatio(errors: number[]): number {
  const valid = errors.filter(e => isFinite(e) && e >= 0);
  if (valid.length < 2) return 1.0;
  const maxE = Math.max(...valid);
  const minE = Math.min(...valid);
  return maxE / (minE + EPS);
}

function computeCalibrationGap(
  groups: Record<string, SubgroupMetrics>
): number {
  const values = Object.values(groups).filter(g => g.count > 0);
  if (values.length < 2) return 0;

  // Use p95Error as a proxy for calibration (deviation between predicted and actual)
  const calibrations = values.map(g => g.p95Error);
  const maxCal = Math.max(...calibrations);
  const minCal = Math.min(...calibrations);
  return computeDelta(maxCal, minCal);
}

function computeOutcomeConsistency(
  groups: Record<string, SubgroupMetrics>
): number {
  const values = Object.values(groups).filter(g => g.count > 0);
  if (values.length < 2) return 0;

  // Use SQI as proxy for outcome consistency (signal quality → outcome reliability)
  const sqis = values.map(g => g.sqi);
  const maxSqi = Math.max(...sqis);
  const minSqi = Math.min(...sqis);
  return computeDelta(maxSqi, minSqi);
}

// ═══════════════════════════════════════════════════════════════
// Evaluation per metric pair
// ═══════════════════════════════════════════════════════════════

function evaluateErrorDelta(
  groupA: number,
  groupB: number,
  axis: string,
  nameA: string,
  nameB: string
): MetricResult {
  const threshold = COMPOSITE_THRESHOLDS.errorDelta;
  const delta = computeDelta(groupA, groupB);

  if (!isFinite(delta)) {
    return { metric: 'error_delta', groupAxis: axis, groupA: nameA, groupB: nameB, delta, threshold, status: 'FAIL', notes: 'Invalid delta (NaN/Infinity)' };
  }
  if (delta < EPS) {
    return { metric: 'error_delta', groupAxis: axis, groupA: nameA, groupB: nameB, delta, threshold, status: 'WARN', notes: 'Perfect parity — check for over-normalization' };
  }
  if (delta > threshold) {
    return { metric: 'error_delta', groupAxis: axis, groupA: nameA, groupB: nameB, delta, threshold, status: 'FAIL' };
  }
  return { metric: 'error_delta', groupAxis: axis, groupA: nameA, groupB: nameB, delta, threshold, status: 'PASS' };
}

// ═══════════════════════════════════════════════════════════════
// Main Composite Audit
// ═══════════════════════════════════════════════════════════════

export class CompositeFairnessAuditService {

  /**
   * Run a full composite fairness audit on a FairnessReport
   */
  runCompositeAudit(report: FairnessReport): CompositeFairnessResult {
    const metricResults: MetricResult[] = [];
    const sampleSizeWarnings: string[] = [];
    const overNormalizationWarnings: string[] = [];

    // ── 1. Collect all subgroup error values across axes ──
    const allGroups: Record<string, SubgroupMetrics> = {
      ...report.fitzpatrickPerformance,
      ...report.regionPerformance,
      ...report.genderPerformance,
      ...(report.bmiPerformance || {}),
      ...(report.diseasePerformance || {}),
    };

    const totalCount = Object.values(allGroups).reduce((s, g) => s + g.count, 0);

    // Check sample size balance
    for (const [name, metrics] of Object.entries(allGroups)) {
      if (metrics.count > 0 && totalCount > 0 && metrics.count / totalCount < MIN_GROUP_FRACTION) {
        sampleSizeWarnings.push(`${name}: ${metrics.count} samples (${((metrics.count / totalCount) * 100).toFixed(1)}% < 5% threshold)`);
      }
    }

    // ── 2. Error Delta across all axis pairs ──
    this.evaluateAxisPairs(report.fitzpatrickPerformance, 'fitzpatrick', metricResults, overNormalizationWarnings);
    this.evaluateAxisPairs(report.regionPerformance, 'region', metricResults, overNormalizationWarnings);
    this.evaluateAxisPairs(report.genderPerformance, 'gender', metricResults, overNormalizationWarnings);
    if (report.bmiPerformance) {
      this.evaluateAxisPairs(report.bmiPerformance, 'bmi', metricResults, overNormalizationWarnings);
    }
    if (report.diseasePerformance) {
      this.evaluateAxisPairs(report.diseasePerformance, 'disease', metricResults, overNormalizationWarnings);
    }

    // ── 3. Relative Error Ratio ──
    const allHRErrors = Object.values(allGroups).filter(g => g.count > 0).map(g => g.hrError);
    const relativeErrorRatio = computeRelativeErrorRatio(allHRErrors);
    const ratioStatus: CompositeVerdict = relativeErrorRatio > COMPOSITE_THRESHOLDS.relativeErrorRatio ? 'FAIL' : 'PASS';
    metricResults.push({
      metric: 'relative_error_ratio',
      groupAxis: 'all',
      groupA: 'max_error_group',
      groupB: 'min_error_group',
      delta: relativeErrorRatio,
      threshold: COMPOSITE_THRESHOLDS.relativeErrorRatio,
      status: ratioStatus,
      notes: ratioStatus === 'FAIL' ? `Ratio ${relativeErrorRatio.toFixed(3)} exceeds 1.20` : undefined,
    });

    // ── 4. Calibration Gap ──
    const calibrationGap = computeCalibrationGap(allGroups);
    const calStatus: CompositeVerdict = calibrationGap > COMPOSITE_THRESHOLDS.calibrationGap ? 'FAIL' : 
      calibrationGap < EPS ? 'WARN' : 'PASS';
    metricResults.push({
      metric: 'calibration_gap',
      groupAxis: 'all',
      groupA: 'max_cal_group',
      groupB: 'min_cal_group',
      delta: calibrationGap,
      threshold: COMPOSITE_THRESHOLDS.calibrationGap,
      status: calStatus,
      notes: calStatus === 'WARN' ? 'Zero calibration gap — possible over-normalization' : undefined,
    });

    // ── 5. Outcome Consistency ──
    const outcomeConsistency = computeOutcomeConsistency(allGroups);
    const outStatus: CompositeVerdict = outcomeConsistency > COMPOSITE_THRESHOLDS.outcomeConsistency ? 'FAIL' :
      outcomeConsistency < EPS ? 'WARN' : 'PASS';
    metricResults.push({
      metric: 'outcome_consistency',
      groupAxis: 'all',
      groupA: 'max_sqi_group',
      groupB: 'min_sqi_group',
      delta: outcomeConsistency,
      threshold: COMPOSITE_THRESHOLDS.outcomeConsistency,
      status: outStatus,
      notes: outStatus === 'WARN' ? 'Identical outcomes — possible mode collapse' : undefined,
    });

    // ── 6. Compute per-metric scores (0-1, higher is better) ──
    const errorDeltaResults = metricResults.filter(r => r.metric === 'error_delta');
    const maxErrorDelta = errorDeltaResults.length > 0
      ? Math.max(...errorDeltaResults.map(r => r.delta).filter(isFinite))
      : 0;

    const errorDeltaScore = Math.max(0, 1 - (maxErrorDelta / COMPOSITE_THRESHOLDS.errorDelta));
    const relativeRatioScore = Math.max(0, 1 - ((relativeErrorRatio - 1) / (COMPOSITE_THRESHOLDS.relativeErrorRatio - 1)));
    const calibrationGapScore = Math.max(0, 1 - (calibrationGap / COMPOSITE_THRESHOLDS.calibrationGap));
    const outcomeConsistencyScore = Math.max(0, 1 - (outcomeConsistency / COMPOSITE_THRESHOLDS.outcomeConsistency));

    const metricScores: CompositeMetricScores = {
      errorDeltaScore: Math.min(1, errorDeltaScore),
      relativeErrorRatioScore: Math.min(1, relativeRatioScore),
      calibrationGapScore: Math.min(1, calibrationGapScore),
      outcomeConsistencyScore: Math.min(1, outcomeConsistencyScore),
    };

    // ── 7. Composite Score ──
    const compositeScore =
      COMPOSITE_WEIGHTS.errorDelta * metricScores.errorDeltaScore +
      COMPOSITE_WEIGHTS.relativeErrorRatio * metricScores.relativeErrorRatioScore +
      COMPOSITE_WEIGHTS.calibrationGap * metricScores.calibrationGapScore +
      COMPOSITE_WEIGHTS.outcomeConsistency * metricScores.outcomeConsistencyScore;

    // ── 8. Verdict: any FAIL → FAIL, score ≥ 0.85 → PASS, else WARN ──
    const anyFail = metricResults.some(r => r.status === 'FAIL');
    const missingGroups = Object.values(allGroups).filter(g => g.count === 0);
    const hasDataInsufficiency = missingGroups.length > 0;

    let compositeVerdict: CompositeVerdict;
    if (anyFail || hasDataInsufficiency) {
      compositeVerdict = 'FAIL';
      if (hasDataInsufficiency) {
        sampleSizeWarnings.push(`DATA_INSUFFICIENT: ${missingGroups.length} groups have zero samples`);
      }
    } else if (compositeScore >= COMPOSITE_THRESHOLDS.compositePassThreshold) {
      compositeVerdict = 'PASS';
    } else {
      compositeVerdict = 'WARN';
    }

    // Check low variance (mode collapse indicator)
    const hrErrors = Object.values(allGroups).filter(g => g.count > 0).map(g => g.hrError);
    if (hrErrors.length >= 2) {
      const mean = hrErrors.reduce((a, b) => a + b, 0) / hrErrors.length;
      const variance = hrErrors.reduce((s, v) => s + (v - mean) ** 2, 0) / hrErrors.length;
      if (variance < 0.0001) {
        overNormalizationWarnings.push('Low variance across groups — possible mode collapse');
      }
    }

    console.log(`📊 Composite Fairness Audit: ${compositeVerdict} (score: ${compositeScore.toFixed(3)})`);
    console.log(`   Error Delta: ${metricScores.errorDeltaScore.toFixed(3)}`);
    console.log(`   Relative Ratio: ${metricScores.relativeErrorRatioScore.toFixed(3)} (ratio: ${relativeErrorRatio.toFixed(3)})`);
    console.log(`   Calibration Gap: ${metricScores.calibrationGapScore.toFixed(3)} (gap: ${calibrationGap.toFixed(4)})`);
    console.log(`   Outcome Consistency: ${metricScores.outcomeConsistencyScore.toFixed(3)} (delta: ${outcomeConsistency.toFixed(4)})`);

    return {
      compositeScore,
      compositeVerdict,
      metricScores,
      metricResults,
      sampleSizeWarnings,
      overNormalizationWarnings,
      relativeErrorRatio,
      calibrationGap,
      outcomeConsistency,
    };
  }

  /**
   * Evaluate all pairwise error deltas within a demographic axis
   */
  private evaluateAxisPairs(
    groups: Record<string, SubgroupMetrics>,
    axis: string,
    results: MetricResult[],
    overNormWarnings: string[]
  ): void {
    const entries = Object.entries(groups).filter(([, g]) => g.count > 0);
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const [nameA, metricsA] = entries[i];
        const [nameB, metricsB] = entries[j];
        const result = evaluateErrorDelta(metricsA.hrError, metricsB.hrError, axis, nameA, nameB);
        results.push(result);
        if (result.status === 'WARN' && result.notes?.includes('over-normalization')) {
          overNormWarnings.push(`${axis}: ${nameA} vs ${nameB}`);
        }
      }
    }
  }

  /**
   * Persist all metric results to the fairness_audit_logs table
   */
  async persistAuditLogs(
    runId: string,
    modelVersion: string,
    result: CompositeFairnessResult
  ): Promise<boolean> {
    try {
      const rows = result.metricResults.map(r => ({
        run_id: runId,
        model_version: modelVersion,
        metric: r.metric,
        group_axis: r.groupAxis,
        group_a: r.groupA,
        group_b: r.groupB,
        delta: r.delta,
        threshold: r.threshold,
        status: r.status,
        notes: r.notes || null,
        composite_score: result.compositeScore,
      }));

      // Also log the composite result
      rows.push({
        run_id: runId,
        model_version: modelVersion,
        metric: 'composite',
        group_axis: 'all',
        group_a: null as any,
        group_b: null as any,
        delta: result.compositeScore,
        threshold: COMPOSITE_THRESHOLDS.compositePassThreshold,
        status: result.compositeVerdict,
        notes: [
          ...result.sampleSizeWarnings,
          ...result.overNormalizationWarnings,
        ].join('; ') || null,
        composite_score: result.compositeScore,
      });

      // Insert in batches of 50
      for (let i = 0; i < rows.length; i += 50) {
        const batch = rows.slice(i, i + 50);
        const { error } = await supabase
          .from('fairness_audit_logs' as any)
          .insert(batch as any);
        if (error) {
          console.error('Failed to persist fairness audit logs:', error);
          return false;
        }
      }

      console.log(`✅ Persisted ${rows.length} fairness audit log entries for run ${runId}`);
      return true;
    } catch (err) {
      console.error('Error persisting fairness audit logs:', err);
      return false;
    }
  }

  /**
   * Run composite audit with automatic correction loop on FAIL
   * Returns extended result with 'REGENERATED' status if correction succeeded
   */
  runAuditWithCorrection(
    report: import('@/types/syntheticPipelineTypes').FairnessReport
  ): CompositeFairnessResult & {
    correctionApplied: boolean;
    correctionResult?: import('./SyntheticCorrectionService').CorrectionResult;
    correctedReport?: import('@/types/syntheticPipelineTypes').FairnessReport;
  } {
    const initialResult = this.runCompositeAudit(report);

    if (initialResult.compositeVerdict !== 'FAIL') {
      return {
        ...initialResult,
        correctionApplied: false,
      };
    }

    // FAIL detected — run correction loop
    console.log('🔄 Composite audit FAIL — initiating correction loop...');
    const { SyntheticCorrectionService } = require('./SyntheticCorrectionService');
    const correctionService = new SyntheticCorrectionService(this);
    const correctionResult = correctionService.runCorrectionLoop(report, initialResult);

    if (correctionResult.finalVerdict !== 'FAIL') {
      // Correction succeeded — re-run audit on corrected data to get final scores
      const correctedReport = JSON.parse(JSON.stringify(report)) as import('@/types/syntheticPipelineTypes').FairnessReport;
      // Apply corrected metrics back to report axes
      for (const [name, metrics] of Object.entries(correctionResult.correctedMetrics)) {
        if (correctedReport.fitzpatrickPerformance[name]) correctedReport.fitzpatrickPerformance[name] = metrics as any;
        if (correctedReport.regionPerformance[name]) correctedReport.regionPerformance[name] = metrics as any;
        if (correctedReport.genderPerformance[name]) correctedReport.genderPerformance[name] = metrics as any;
        if (correctedReport.bmiPerformance?.[name]) correctedReport.bmiPerformance[name] = metrics as any;
        if (correctedReport.diseasePerformance?.[name]) correctedReport.diseasePerformance[name] = metrics as any;
      }

      const finalAudit = this.runCompositeAudit(correctedReport);
      console.log(`✅ Correction succeeded after ${correctionResult.iterations} iterations — verdict: ${finalAudit.compositeVerdict}`);

      return {
        ...finalAudit,
        // Override verdict to WARN if correction was needed (flagging)
        compositeVerdict: finalAudit.compositeVerdict === 'PASS' ? 'WARN' : finalAudit.compositeVerdict,
        correctionApplied: true,
        correctionResult,
        correctedReport,
      };
    }

    // Correction failed after max attempts
    console.error(`❌ Correction failed after ${correctionResult.iterations} attempts — verdict remains FAIL`);
    return {
      ...initialResult,
      correctionApplied: true,
      correctionResult,
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// Singleton
// ═══════════════════════════════════════════════════════════════

let _instance: CompositeFairnessAuditService | null = null;

export function getCompositeFairnessAuditService(): CompositeFairnessAuditService {
  if (!_instance) {
    _instance = new CompositeFairnessAuditService();
  }
  return _instance;
}

export function createCompositeFairnessAuditService(): CompositeFairnessAuditService {
  return new CompositeFairnessAuditService();
}

// ═══════════════════════════════════════════════════════════════
// Edge Function Caller (server-side audit + persistence)
// ═══════════════════════════════════════════════════════════════

export interface EdgeFunctionFairnessInput {
  groups: Array<{ name: string; value: number }>;
  threshold?: number;
  metric?: string;
  model_version?: string;
  run_id?: string;
  group_axis?: string;
}

export interface EdgeFunctionFairnessResponse {
  status: 'PASS' | 'WARN' | 'FAIL';
  comparisons: Array<{
    groupA: string;
    groupB: string;
    delta: number;
    status: string;
    notes: string;
  }>;
  persisted: boolean;
}

/**
 * Invoke the fairness-audit edge function for server-side audit validation
 * and DB persistence. Used during synthetic pipeline runs.
 */
export async function callFairnessAuditEdgeFunction(
  input: EdgeFunctionFairnessInput
): Promise<EdgeFunctionFairnessResponse> {
  const { data, error } = await supabase.functions.invoke('fairness-audit', {
    body: input,
  });

  if (error) {
    console.error('❌ Fairness audit edge function error:', error);
    // Fail-safe: treat edge function errors as FAIL
    return {
      status: 'FAIL',
      comparisons: [],
      persisted: false,
    };
  }

  return data as EdgeFunctionFairnessResponse;
}
