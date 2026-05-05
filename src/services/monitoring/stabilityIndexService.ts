/**
 * Stability Index Service
 * Calculates and manages patient stability scores (0-100)
 */

import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';

export interface StabilityIndexData {
  stabilityScore: number;
  vitalsStabilityScore: number;
  biomarkerTrendScore: number;
  validationConcordanceScore: number;
  deviceReliabilityScore: number;
  baselineDeviationPenalty: number;
  trendDirection: 'improving' | 'stable' | 'declining' | 'unknown';
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  contributingFactors: Record<string, boolean>;
}

export interface StabilityWeights {
  vitals: number;
  biomarker: number;
  concordance: number;
  deviceReliability: number;
  baselineDeviation: number;
}

const DEFAULT_WEIGHTS: StabilityWeights = {
  vitals: 0.30,
  biomarker: 0.25,
  concordance: 0.20,
  deviceReliability: 0.15,
  baselineDeviation: 0.10
};

// Normal ranges for vitals
interface VitalRange {
  min: number;
  max: number;
  criticalMin?: number;
  criticalMax?: number;
}

const VITAL_RANGES: Record<string, VitalRange> = {
  heartRate: { min: 60, max: 100, criticalMin: 40, criticalMax: 150 },
  spo2: { min: 95, max: 100, criticalMin: 88 },
  systolicBP: { min: 90, max: 140, criticalMin: 80, criticalMax: 180 },
  diastolicBP: { min: 60, max: 90, criticalMin: 50, criticalMax: 110 },
  respiratoryRate: { min: 12, max: 20, criticalMin: 8, criticalMax: 30 },
  temperature: { min: 36.1, max: 37.5, criticalMin: 35, criticalMax: 39.5 },
  glucose: { min: 70, max: 140, criticalMin: 50, criticalMax: 300 }
};

/**
 * Calculate vitals stability score based on deviation from normal ranges
 */
function calculateVitalsScore(vitals: Record<string, number>): { score: number; flags: Record<string, boolean> } {
  let score = 100;
  const flags: Record<string, boolean> = {};

  Object.entries(vitals).forEach(([key, value]) => {
    if (!value || !VITAL_RANGES[key]) return;
    
    const range = VITAL_RANGES[key];
    
    // Critical deviations
    if (range.criticalMin !== undefined && value < range.criticalMin) {
      score -= 30;
      flags[`critical_low_${key}`] = true;
    } else if (range.criticalMax !== undefined && value > range.criticalMax) {
      score -= 30;
      flags[`critical_high_${key}`] = true;
    } else if (value < range.min) {
      score -= 15;
      flags[`low_${key}`] = true;
    } else if (value > range.max) {
      score -= 15;
      flags[`high_${key}`] = true;
    }
  });

  return { score: Math.max(0, score), flags };
}

/**
 * Calculate trend score based on recent readings
 */
function calculateTrendScore(recentReadings: number[], baseline?: number): number {
  if (recentReadings.length < 2) return 80;
  
  // Calculate trend direction
  const changes = [];
  for (let i = 1; i < recentReadings.length; i++) {
    changes.push(recentReadings[i] - recentReadings[i - 1]);
  }
  
  const avgChange = changes.reduce((a, b) => a + b, 0) / changes.length;
  const volatility = Math.sqrt(changes.reduce((sum, c) => sum + Math.pow(c - avgChange, 2), 0) / changes.length);
  
  // Lower volatility = better score
  let score = 100 - Math.min(volatility * 2, 40);
  
  // Penalize if trending away from baseline
  if (baseline) {
    const lastValue = recentReadings[recentReadings.length - 1];
    const baselineDeviation = Math.abs(lastValue - baseline) / baseline;
    score -= Math.min(baselineDeviation * 30, 30);
  }
  
  return Math.max(0, score);
}

/**
 * Calculate concordance score between AI and device readings
 */
function calculateConcordanceScore(concordances: Record<string, number>): number {
  const values = Object.values(concordances).filter(v => typeof v === 'number' && !isNaN(v));
  if (values.length === 0) return 70; // Default when no concordance data
  
  return (values.reduce((a, b) => a + b, 0) / values.length) * 100;
}

/**
 * Calculate device reliability score
 */
function calculateDeviceReliabilityScore(
  confidences: number[],
  errorRate?: number,
  lastCalibration?: Date
): number {
  let score = 100;
  
  // Average confidence
  if (confidences.length > 0) {
    const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;
    score = avgConfidence * 100;
  }
  
  // Error rate penalty
  if (errorRate) {
    score -= errorRate * 100;
  }
  
  // Calibration staleness penalty
  if (lastCalibration) {
    const daysSinceCalibration = (Date.now() - lastCalibration.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceCalibration > 30) score -= 10;
    if (daysSinceCalibration > 90) score -= 20;
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * Calculate baseline deviation penalty
 */
function calculateBaselineDeviationPenalty(
  currentVitals: Record<string, number>,
  baseline: Record<string, number>
): number {
  let totalDeviation = 0;
  let count = 0;
  
  Object.entries(currentVitals).forEach(([key, value]) => {
    if (baseline[key] && value) {
      const deviation = Math.abs(value - baseline[key]) / baseline[key];
      totalDeviation += deviation;
      count++;
    }
  });
  
  if (count === 0) return 0;
  
  const avgDeviation = totalDeviation / count;
  // Penalty increases with deviation
  return Math.min(avgDeviation * 100, 50);
}

/**
 * Determine risk level based on stability score
 */
function determineRiskLevel(score: number): 'low' | 'moderate' | 'high' | 'critical' {
  if (score >= 80) return 'low';
  if (score >= 60) return 'moderate';
  if (score >= 40) return 'high';
  return 'critical';
}

/**
 * Determine trend direction based on recent scores
 */
function determineTrendDirection(recentScores: number[]): 'improving' | 'stable' | 'declining' | 'unknown' {
  if (recentScores.length < 2) return 'unknown';
  
  const recent = recentScores.slice(-5);
  const firstHalf = recent.slice(0, Math.floor(recent.length / 2));
  const secondHalf = recent.slice(Math.floor(recent.length / 2));
  
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  
  const change = secondAvg - firstAvg;
  
  if (change > 5) return 'improving';
  if (change < -5) return 'declining';
  return 'stable';
}

export const stabilityIndexService = {
  /**
   * Calculate full stability index for a patient
   */
  async calculateStabilityIndex(
    patientId: string,
    currentVitals: Record<string, number>,
    concordanceScores?: Record<string, number>,
    deviceConfidences?: number[],
    weights: StabilityWeights = DEFAULT_WEIGHTS
  ): Promise<StabilityIndexData> {
    try {
      // Fetch patient baseline from acuvital_calibrations
      const { data: calibData } = await supabase
        .from('acuvital_calibrations')
        .select('reference_value, metric_type')
        .eq('user_id', patientId)
        .eq('source', 'baseline');
      
      const baseline: Record<string, number> = {};
      (calibData || []).forEach(c => {
        if (c.reference_value !== null) {
          baseline[c.metric_type] = c.reference_value;
        }
      });
      
      // Fetch recent stability scores for trend
      const { data: recentIndexes } = await supabase
        .from('monitoring_stability_index')
        .select('stability_score')
        .eq('patient_id', patientId)
        .order('calculated_at', { ascending: false })
        .limit(10);
      
      const recentScores = recentIndexes?.map(r => Number(r.stability_score)) || [];
      
      // Calculate component scores
      const { score: vitalsScore, flags } = calculateVitalsScore(currentVitals);
      const biomarkerScore = calculateTrendScore(recentScores, 80);
      const concordanceScore = calculateConcordanceScore(concordanceScores || {});
      const deviceScore = calculateDeviceReliabilityScore(deviceConfidences || []);
      const baselinePenalty = calculateBaselineDeviationPenalty(currentVitals, baseline);
      
      // Calculate weighted total
      const totalScore = 
        weights.vitals * vitalsScore +
        weights.biomarker * biomarkerScore +
        weights.concordance * concordanceScore +
        weights.deviceReliability * deviceScore -
        weights.baselineDeviation * baselinePenalty;
      
      const stabilityScore = Math.max(0, Math.min(100, totalScore));
      const riskLevel = determineRiskLevel(stabilityScore);
      const trendDirection = determineTrendDirection([...recentScores, stabilityScore]);
      
      return {
        stabilityScore: Math.round(stabilityScore * 10) / 10,
        vitalsStabilityScore: vitalsScore,
        biomarkerTrendScore: biomarkerScore,
        validationConcordanceScore: concordanceScore,
        deviceReliabilityScore: deviceScore,
        baselineDeviationPenalty: baselinePenalty,
        trendDirection,
        riskLevel,
        contributingFactors: flags
      };
    } catch (error) {
      secureLog.error('Error calculating stability index:', error);
      throw error;
    }
  },

  /**
   * Store stability index in database
   */
  async storeStabilityIndex(
    patientId: string,
    admissionId: string | null,
    data: StabilityIndexData
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('monitoring_stability_index')
        .insert({
          patient_id: patientId,
          admission_id: admissionId,
          stability_score: data.stabilityScore,
          vitals_stability_score: data.vitalsStabilityScore,
          biomarker_trend_score: data.biomarkerTrendScore,
          validation_concordance_score: data.validationConcordanceScore,
          device_reliability_score: data.deviceReliabilityScore,
          baseline_deviation_penalty: data.baselineDeviationPenalty,
          contributing_factors: data.contributingFactors,
          trend_direction: data.trendDirection,
          risk_level: data.riskLevel
        });
      
      if (error) throw error;
    } catch (error) {
      secureLog.error('Error storing stability index:', error);
      throw error;
    }
  },

  /**
   * Get latest stability index for a patient
   */
  async getLatestStabilityIndex(patientId: string): Promise<StabilityIndexData | null> {
    try {
      const { data, error } = await supabase
        .from('monitoring_stability_index')
        .select('*')
        .eq('patient_id', patientId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();
      
      if (error || !data) return null;
      
      return {
        stabilityScore: Number(data.stability_score),
        vitalsStabilityScore: Number(data.vitals_stability_score),
        biomarkerTrendScore: Number(data.biomarker_trend_score),
        validationConcordanceScore: Number(data.validation_concordance_score),
        deviceReliabilityScore: Number(data.device_reliability_score),
        baselineDeviationPenalty: Number(data.baseline_deviation_penalty),
        trendDirection: data.trend_direction as any,
        riskLevel: data.risk_level as any,
        contributingFactors: data.contributing_factors as Record<string, boolean>
      };
    } catch (error) {
      secureLog.error('Error fetching stability index:', error);
      return null;
    }
  },

  /**
   * Get stability index history for trending
   */
  async getStabilityHistory(patientId: string, days: number = 7): Promise<Array<{ timestamp: string; score: number; riskLevel: string }>> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      const { data, error } = await supabase
        .from('monitoring_stability_index')
        .select('calculated_at, stability_score, risk_level')
        .eq('patient_id', patientId)
        .gte('calculated_at', startDate.toISOString())
        .order('calculated_at', { ascending: true });
      
      if (error) throw error;
      
      return (data || []).map(d => ({
        timestamp: d.calculated_at,
        score: Number(d.stability_score),
        riskLevel: d.risk_level || 'unknown'
      }));
    } catch (error) {
      secureLog.error('Error fetching stability history:', error);
      return [];
    }
  }
};

export default stabilityIndexService;
