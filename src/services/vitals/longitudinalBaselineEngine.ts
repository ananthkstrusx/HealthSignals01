/**
 * Longitudinal Physiological Baseline Engine
 * Learns each user's physiological baseline over time and detects deviations/patterns.
 * Reads from acuvital_scans + acuvital_outputs — no new tables required.
 */

import { supabase } from '@/integrations/supabase/client';

// ─── Types ───────────────────────────────────────────────────────────────────

export type BaselineStatus = 'initializing' | 'established' | 'mature';
export type TrendDirection = 'rising' | 'stable' | 'falling';
export type DeviationSeverity = 'normal' | 'notable' | 'significant' | 'critical';

export interface MetricBaseline {
  mean: number;
  std: number;
  min: number;
  max: number;
  sampleCount: number;
  ewmaMean: number;
}

export interface TrendIndicator {
  metric: string;
  direction: TrendDirection;
  slope: number;
  magnitude: number; // abs(slope) normalized
}

export interface DeviationResult {
  metric: string;
  currentValue: number;
  baselineMean: number;
  baselineStd: number;
  zScore: number;
  severity: DeviationSeverity;
}

export interface DetectedPattern {
  pattern: string;
  label: string;
  confidence: number;
  contributingMetrics: string[];
  description: string;
}

export interface BaselineComparison {
  metric: string;
  current: number;
  baselineMean: number;
  percentChange: number;
}

export interface LongitudinalBaselineResult {
  healthDeviationScore: number; // 0-100
  trendIndicators: TrendIndicator[];
  personalizedInsights: string[];
  baselineComparison: BaselineComparison[];
  detectedPatterns: DetectedPattern[];
  baselineStatus: BaselineStatus;
  deviations: DeviationResult[];
  baselines: Record<string, MetricBaseline>;
  scanCount: number;
  windowDays: number;
  /** Raw metric time-series arrays from the scan window, keyed by metric name */
  metricTimeSeries: Record<string, number[]>;
}

interface ScanMetrics {
  timestamp: string;
  heart_rate: number | null;
  hrv_sdnn: number | null;
  hrv_rmssd: number | null;
  respiratory_rate: number | null;
  pulse_amplitude: number | null;
  stress_index: number | null;
  pnn50: number | null;
  respiration_variability: number | null;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const TRACKED_METRICS = [
  'heart_rate', 'hrv_sdnn', 'hrv_rmssd', 'respiratory_rate',
  'pulse_amplitude', 'stress_index', 'pnn50', 'respiration_variability',
] as const;

type TrackedMetric = typeof TRACKED_METRICS[number];

const METRIC_LABELS: Record<TrackedMetric, string> = {
  heart_rate: 'Resting Heart Rate',
  hrv_sdnn: 'HRV (SDNN)',
  hrv_rmssd: 'HRV (RMSSD)',
  respiratory_rate: 'Respiratory Rate',
  pulse_amplitude: 'Pulse Amplitude',
  stress_index: 'Stress Index',
  pnn50: 'Pulse Irregularity (pNN50)',
  respiration_variability: 'Respiration Variability',
};

const METRIC_TYPE_MAP: Record<TrackedMetric, string> = {
  heart_rate: 'heart_rate',
  hrv_sdnn: 'hrv_sdnn',
  hrv_rmssd: 'hrv_rmssd',
  respiratory_rate: 'respiratory_rate',
  pulse_amplitude: 'pulse_amplitude',
  stress_index: 'stress_index',
  pnn50: 'pnn50',
  respiration_variability: 'respiration_variability',
};

const EWMA_ALPHA = 0.15;
const WINDOW_DAYS = 14;
const MIN_SCANS_ESTABLISHED = 5;
const MIN_SCANS_MATURE = 20;

// ─── Engine ──────────────────────────────────────────────────────────────────

export class LongitudinalBaselineEngine {

  async analyze(userId: string): Promise<LongitudinalBaselineResult> {
    const scanMetrics = await this.fetchScanMetrics(userId);
    const scanCount = scanMetrics.length;
    const baselineStatus = this.getBaselineStatus(scanCount);

    if (scanCount === 0) {
      return this.emptyResult(baselineStatus);
    }

    // Step 1+2: Compute baselines (rolling window + EWMA)
    const baselines = this.computeBaselines(scanMetrics);

    // Extract raw time-series for downstream consumers (PTI, etc.)
    const metricTimeSeries = this.extractTimeSeries(scanMetrics);

    // Step 3: Feature tracking (trend indicators)
    const trendIndicators = this.computeTrends(scanMetrics);

    // Step 4: Deviation detection
    const latestMetrics = scanMetrics[scanMetrics.length - 1];
    const deviations = this.computeDeviations(latestMetrics, baselines);

    // Step 5: Pattern recognition
    const detectedPatterns = this.detectPatterns(deviations, trendIndicators);

    // Step 6: Adaptive personalization
    const adjustedDeviations = this.applyPersonalization(deviations, baselines);

    // Step 7: Build output
    const healthDeviationScore = this.computeCompositeScore(adjustedDeviations);
    const baselineComparison = this.buildBaselineComparison(latestMetrics, baselines);
    const personalizedInsights = this.generateInsights(
      adjustedDeviations, trendIndicators, detectedPatterns, baselineStatus
    );

    return {
      healthDeviationScore,
      trendIndicators,
      personalizedInsights,
      baselineComparison,
      detectedPatterns,
      baselineStatus,
      deviations: adjustedDeviations,
      baselines,
      scanCount,
      windowDays: WINDOW_DAYS,
      metricTimeSeries,
    };
  }

  // ─── Data Fetch ──────────────────────────────────────────────────────────

  private async fetchScanMetrics(userId: string): Promise<ScanMetrics[]> {
    const windowStart = new Date();
    windowStart.setDate(windowStart.getDate() - WINDOW_DAYS);

    const { data: scans } = await supabase
      .from('acuvital_scans')
      .select('id, scan_timestamp')
      .eq('user_id', userId)
      .gte('scan_timestamp', windowStart.toISOString())
      .order('scan_timestamp', { ascending: true })
      .limit(200);

    if (!scans?.length) return [];

    const scanIds = scans.map(s => s.id);
    const { data: outputs } = await supabase
      .from('acuvital_outputs')
      .select('scan_id, metric_type, value')
      .in('scan_id', scanIds)
      .eq('is_suppressed', false);

    const outputMap = new Map<string, Map<string, number>>();
    for (const o of outputs || []) {
      if (o.value == null) continue;
      if (!outputMap.has(o.scan_id!)) outputMap.set(o.scan_id!, new Map());
      outputMap.get(o.scan_id!)!.set(o.metric_type, o.value);
    }

    return scans.map(s => {
      const m = outputMap.get(s.id) || new Map();
      return {
        timestamp: s.scan_timestamp,
        heart_rate: m.get('heart_rate') ?? null,
        hrv_sdnn: m.get('hrv_sdnn') ?? m.get('hrv') ?? null,
        hrv_rmssd: m.get('hrv_rmssd') ?? null,
        respiratory_rate: m.get('respiratory_rate') ?? null,
        pulse_amplitude: m.get('pulse_amplitude') ?? null,
        stress_index: m.get('stress_index') ?? null,
        pnn50: m.get('pnn50') ?? null,
        respiration_variability: m.get('respiration_variability') ?? null,
      };
    });
  }

  // ─── Step 1+2: Baseline Computation ──────────────────────────────────────

  private computeBaselines(scans: ScanMetrics[]): Record<string, MetricBaseline> {
    const baselines: Record<string, MetricBaseline> = {};

    for (const metric of TRACKED_METRICS) {
      const values = scans
        .map(s => s[metric])
        .filter((v): v is number => v != null);

      if (values.length < 2) continue;

      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / (values.length - 1);
      const std = Math.sqrt(variance);

      // EWMA
      let ewma = values[0];
      for (let i = 1; i < values.length; i++) {
        ewma = EWMA_ALPHA * values[i] + (1 - EWMA_ALPHA) * ewma;
      }

      baselines[metric] = {
        mean,
        std: Math.max(std, 0.001), // prevent division by zero
        min: Math.min(...values),
        max: Math.max(...values),
        sampleCount: values.length,
        ewmaMean: ewma,
      };
    }

    return baselines;
  }

  // ─── Step 3: Trend Indicators ────────────────────────────────────────────

  private computeTrends(scans: ScanMetrics[]): TrendIndicator[] {
    const trends: TrendIndicator[] = [];

    for (const metric of TRACKED_METRICS) {
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < scans.length; i++) {
        const v = scans[i][metric];
        if (v != null) points.push({ x: i, y: v });
      }
      if (points.length < 3) continue;

      const slope = this.linearRegressionSlope(points);
      const yRange = Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y));
      const magnitude = yRange > 0 ? Math.abs(slope * points.length) / yRange : 0;

      let direction: TrendDirection = 'stable';
      if (magnitude > 0.1) direction = slope > 0 ? 'rising' : 'falling';

      trends.push({ metric, direction, slope, magnitude });
    }

    return trends;
  }

  private linearRegressionSlope(points: { x: number; y: number }[]): number {
    const n = points.length;
    const sumX = points.reduce((a, p) => a + p.x, 0);
    const sumY = points.reduce((a, p) => a + p.y, 0);
    const sumXY = points.reduce((a, p) => a + p.x * p.y, 0);
    const sumX2 = points.reduce((a, p) => a + p.x * p.x, 0);
    const denom = n * sumX2 - sumX * sumX;
    return denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  }

  // ─── Step 4: Deviation Detection ─────────────────────────────────────────

  private computeDeviations(
    latest: ScanMetrics,
    baselines: Record<string, MetricBaseline>
  ): DeviationResult[] {
    const results: DeviationResult[] = [];

    for (const metric of TRACKED_METRICS) {
      const val = latest[metric];
      const bl = baselines[metric];
      if (val == null || !bl) continue;

      const z = (val - bl.ewmaMean) / bl.std;
      const absZ = Math.abs(z);

      let severity: DeviationSeverity = 'normal';
      if (absZ > 3.0) severity = 'critical';
      else if (absZ > 2.0) severity = 'significant';
      else if (absZ > 1.5) severity = 'notable';

      results.push({
        metric,
        currentValue: val,
        baselineMean: bl.ewmaMean,
        baselineStd: bl.std,
        zScore: z,
        severity,
      });
    }

    return results;
  }

  // ─── Step 5: Pattern Recognition ─────────────────────────────────────────

  private detectPatterns(
    deviations: DeviationResult[],
    trends: TrendIndicator[]
  ): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];
    const z = (m: string) => deviations.find(d => d.metric === m)?.zScore ?? 0;
    const trend = (m: string) => trends.find(t => t.metric === m)?.direction ?? 'stable';

    // Early infection: HR↑ + HRV↓ + RR↑
    if (z('heart_rate') > 1.5 && z('hrv_rmssd') < -1.5 && z('respiratory_rate') > 1.0) {
      patterns.push({
        pattern: 'early_infection',
        label: 'Early Infection Signal',
        confidence: Math.min(1, (z('heart_rate') + Math.abs(z('hrv_rmssd')) + z('respiratory_rate')) / 6),
        contributingMetrics: ['heart_rate', 'hrv_rmssd', 'respiratory_rate'],
        description: 'Elevated heart rate with suppressed HRV and increased respiratory rate may indicate early-stage illness.',
      });
    }

    // Fatigue: HRV suppressed + stress elevated
    if (z('hrv_rmssd') < -1.5 && z('stress_index') > 1.0) {
      patterns.push({
        pattern: 'fatigue',
        label: 'Fatigue Pattern',
        confidence: Math.min(1, (Math.abs(z('hrv_rmssd')) + z('stress_index')) / 4),
        contributingMetrics: ['hrv_rmssd', 'stress_index'],
        description: 'Suppressed HRV combined with elevated stress index suggests accumulated fatigue.',
      });
    }

    // Overtraining: resting HR rising + HRV falling (trend-based)
    if (trend('heart_rate') === 'rising' && trend('hrv_sdnn') === 'falling') {
      patterns.push({
        pattern: 'overtraining',
        label: 'Overtraining Risk',
        confidence: 0.6,
        contributingMetrics: ['heart_rate', 'hrv_sdnn'],
        description: 'Resting heart rate trending up while HRV trends down — possible overtraining.',
      });
    }

    // Recovery: HR normalizing + HRV improving
    if (trend('heart_rate') === 'falling' && trend('hrv_rmssd') === 'rising' && Math.abs(z('heart_rate')) < 1.0) {
      patterns.push({
        pattern: 'recovery',
        label: 'Recovery Detected',
        confidence: 0.7,
        contributingMetrics: ['heart_rate', 'hrv_rmssd'],
        description: 'Heart rate returning to baseline with improving HRV suggests healthy recovery.',
      });
    }

    return patterns;
  }

  // ─── Step 6: Adaptive Personalization ────────────────────────────────────

  private applyPersonalization(
    deviations: DeviationResult[],
    baselines: Record<string, MetricBaseline>
  ): DeviationResult[] {
    const hrBaseline = baselines['heart_rate'];
    const hrvBaseline = baselines['hrv_sdnn'];

    // Athlete profile: low resting HR → widen HR deviation band
    const isAthlete = hrBaseline && hrBaseline.mean < 55;
    // Elderly/low-fitness: low HRV → narrow HRV band
    const isLowHRV = hrvBaseline && hrvBaseline.mean < 30;

    return deviations.map(d => {
      let adjustedZ = d.zScore;

      if (isAthlete && d.metric === 'heart_rate') {
        // Widen band by dampening z-score by 20%
        adjustedZ *= 0.8;
      }

      if (isLowHRV && (d.metric === 'hrv_sdnn' || d.metric === 'hrv_rmssd')) {
        // Narrow band by amplifying z-score by 15%
        adjustedZ *= 1.15;
      }

      const absZ = Math.abs(adjustedZ);
      let severity: DeviationSeverity = 'normal';
      if (absZ > 3.0) severity = 'critical';
      else if (absZ > 2.0) severity = 'significant';
      else if (absZ > 1.5) severity = 'notable';

      return { ...d, zScore: adjustedZ, severity };
    });
  }

  // ─── Step 7: Output Helpers ──────────────────────────────────────────────

  private computeCompositeScore(deviations: DeviationResult[]): number {
    if (deviations.length === 0) return 0;
    const maxZ = Math.max(...deviations.map(d => Math.abs(d.zScore)));
    // Map max z-score to 0-100 (z=0 → 0, z=4 → 100)
    return Math.min(100, Math.round((maxZ / 4) * 100));
  }

  private buildBaselineComparison(
    latest: ScanMetrics,
    baselines: Record<string, MetricBaseline>
  ): BaselineComparison[] {
    const comparisons: BaselineComparison[] = [];
    for (const metric of TRACKED_METRICS) {
      const val = latest[metric];
      const bl = baselines[metric];
      if (val == null || !bl) continue;

      const pctChange = bl.ewmaMean !== 0
        ? ((val - bl.ewmaMean) / bl.ewmaMean) * 100
        : 0;

      comparisons.push({
        metric,
        current: val,
        baselineMean: bl.ewmaMean,
        percentChange: Math.round(pctChange * 10) / 10,
      });
    }
    return comparisons;
  }

  private generateInsights(
    deviations: DeviationResult[],
    trends: TrendIndicator[],
    patterns: DetectedPattern[],
    status: BaselineStatus
  ): string[] {
    const insights: string[] = [];

    if (status === 'initializing') {
      insights.push('Baseline is still being established. Continue scanning regularly for personalized insights.');
      return insights;
    }

    // Pattern insights first
    for (const p of patterns) {
      insights.push(p.description);
    }

    // Deviation insights
    for (const d of deviations) {
      if (d.severity === 'critical') {
        const label = METRIC_LABELS[d.metric as TrackedMetric] || d.metric;
        const dir = d.zScore > 0 ? 'significantly above' : 'significantly below';
        const pct = d.baselineMean !== 0 ? Math.round(((d.currentValue - d.baselineMean) / d.baselineMean) * 100) : 0;
        insights.push(`${label} is ${dir} your personal baseline (${pct}% change).`);
      }
    }

    // Trend insights
    for (const t of trends) {
      if (t.magnitude > 0.3) {
        const label = METRIC_LABELS[t.metric as TrackedMetric] || t.metric;
        insights.push(`${label} has been ${t.direction} over your recent scans.`);
      }
    }

    if (insights.length === 0) {
      insights.push('All metrics are within your normal baseline range. Keep it up!');
    }

    return insights;
  }

  private getBaselineStatus(scanCount: number): BaselineStatus {
    if (scanCount >= MIN_SCANS_MATURE) return 'mature';
    if (scanCount >= MIN_SCANS_ESTABLISHED) return 'established';
    return 'initializing';
  }

  /** Extract raw time-series arrays for each tracked metric */
  private extractTimeSeries(scans: ScanMetrics[]): Record<string, number[]> {
    const series: Record<string, number[]> = {};
    for (const metric of TRACKED_METRICS) {
      const values = scans.map(s => s[metric]).filter((v): v is number => v != null);
      if (values.length > 0) series[metric] = values;
    }
    return series;
  }

  private emptyResult(status: BaselineStatus): LongitudinalBaselineResult {
    return {
      healthDeviationScore: 0,
      trendIndicators: [],
      personalizedInsights: ['No scan data available yet. Complete your first scan to begin baseline tracking.'],
      baselineComparison: [],
      detectedPatterns: [],
      baselineStatus: status,
      deviations: [],
      baselines: {},
      scanCount: 0,
      windowDays: WINDOW_DAYS,
      metricTimeSeries: {},
    };
  }
}
