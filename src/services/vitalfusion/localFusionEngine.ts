/**
 * Local Fusion Engine
 * Client-side implementation of fusion engine for offline/air-gapped deployments
 * Mirrors the server-side vitalfusion-fusion-engine functionality
 */

import { offlineStorage } from '@/services/offlineStorageService';

// Types
export interface FusionInput {
  patientId: string;
  admissionId?: string;
  deviceObservations: DeviceObservation[];
  vitalfusionScreening?: VitalFusionScreening;
  computeStabilityIndex?: boolean;
  generateInsights?: boolean;
}

export interface DeviceObservation {
  id?: string;
  parameter_code: string;
  loinc_code?: string;
  value: number | string;
  timestamp?: string;
}

export interface VitalFusionScreening {
  id?: string;
  vitals?: {
    heartRate?: number;
    spo2?: number;
    bloodPressure?: { systolic: number; diastolic: number };
    respiratoryRate?: number;
    temperature?: number;
  };
  biomarkers?: {
    bloodGlucose?: number;
    hemoglobin?: number;
    cholesterol?: number;
    hba1c?: number;
  };
}

export interface FusedState {
  heartRate: { value: number; confidence: number; source: string };
  spo2: { value: number; confidence: number; source: string };
  bloodPressure: { systolic: number; diastolic: number; confidence: number; source: string };
  respiratoryRate: { value: number; confidence: number; source: string };
  temperature: { value: number; confidence: number; source: string };
  glucose: { value: number; confidence: number; source: string };
}

export interface StabilityData {
  stabilityScore: number;
  vitalsStabilityScore: number;
  biomarkerTrendScore: number;
  validationConcordanceScore: number;
  deviceReliabilityScore: number;
  baselineDeviationPenalty: number;
  trendDirection: string;
  riskLevel: string;
  contributingFactors: {
    lowSpO2: boolean;
    abnormalHR: boolean;
    highBP: boolean;
    lowConcordance: boolean;
  };
}

export interface InsightMoment {
  title: string;
  description: string;
  insightType: 'anomaly' | 'trend' | 'prediction';
  supportingSignals: Array<{ parameter: string; value: unknown; trend: string }>;
  severity: 'info' | 'warning' | 'critical';
  recommendedAction: string;
}

export interface FusionResult {
  fusedState: FusedState;
  concordanceScores: Record<string, number>;
  stabilityData?: StabilityData;
  insights: InsightMoment[];
  processingTimeMs: number;
}

// IndexedDB store names for local persistence
const STORES = {
  FUSION_RESULTS: 'local_fusion_results',
  STABILITY_INDEX: 'local_stability_index',
  INSIGHT_MOMENTS: 'local_insight_moments',
  BASELINES: 'local_baselines',
};

/**
 * Temporal smoothing using exponential moving average
 */
function temporalSmooth(values: number[], alpha: number = 0.3): number {
  if (values.length === 0) return 0;
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = alpha * values[i] + (1 - alpha) * ema;
  }
  return ema;
}

/**
 * Compute concordance score between device and AI values
 */
function computeConcordance(deviceValue: number, aiValue: number, tolerance: number): number {
  if (!deviceValue || !aiValue) return 0.5;
  const diff = Math.abs(deviceValue - aiValue);
  const normalizedDiff = diff / tolerance;
  return Math.max(0, 1 - normalizedDiff);
}

/**
 * Detect drift in device readings
 */
function detectDrift(recentValues: number[], baselineValue: number): { hasDrift: boolean; coefficient: number } {
  if (recentValues.length < 3) return { hasDrift: false, coefficient: 0 };
  const avgRecent = recentValues.reduce((a, b) => a + b, 0) / recentValues.length;
  const drift = (avgRecent - baselineValue) / baselineValue;
  return { hasDrift: Math.abs(drift) > 0.1, coefficient: drift };
}

/**
 * Fuse device observations with VitalFusion AI screening
 */
function fuseObservations(
  deviceObs: DeviceObservation[],
  aiScreening?: VitalFusionScreening
): { fusedState: FusedState; concordanceScores: Record<string, number> } {
  const fusedState: FusedState = {
    heartRate: { value: 0, confidence: 0, source: 'none' },
    spo2: { value: 0, confidence: 0, source: 'none' },
    bloodPressure: { systolic: 0, diastolic: 0, confidence: 0, source: 'none' },
    respiratoryRate: { value: 0, confidence: 0, source: 'none' },
    temperature: { value: 0, confidence: 0, source: 'none' },
    glucose: { value: 0, confidence: 0, source: 'none' },
  };

  const concordanceScores: Record<string, number> = {};

  // Map device observations by parameter
  const deviceValues: Record<string, number[]> = {};
  for (const obs of deviceObs) {
    const param = obs.parameter_code || obs.loinc_code || '';
    if (!deviceValues[param]) deviceValues[param] = [];
    deviceValues[param].push(parseFloat(String(obs.value)));
  }

  // Get AI screening values
  const aiVitals = aiScreening?.vitals || {};

  // Fuse heart rate
  const hrDevice = deviceValues['8867-4'] || deviceValues['heart_rate'] || [];
  const hrAI = aiVitals.heartRate;
  if (hrDevice.length > 0 && hrAI) {
    const deviceHR = temporalSmooth(hrDevice);
    const concordance = computeConcordance(deviceHR, hrAI, 10);
    concordanceScores.heartRate = concordance;
    const weight = concordance > 0.8 ? 0.7 : 0.5;
    fusedState.heartRate = {
      value: Math.round(weight * deviceHR + (1 - weight) * hrAI),
      confidence: concordance,
      source: concordance > 0.8 ? 'device' : 'fused',
    };
  } else if (hrDevice.length > 0) {
    fusedState.heartRate = { value: Math.round(temporalSmooth(hrDevice)), confidence: 0.9, source: 'device' };
  } else if (hrAI) {
    fusedState.heartRate = { value: Math.round(hrAI), confidence: 0.7, source: 'ai' };
  }

  // Fuse SpO2
  const spo2Device = deviceValues['59408-5'] || deviceValues['spo2'] || [];
  const spo2AI = aiVitals.spo2;
  if (spo2Device.length > 0 && spo2AI) {
    const deviceSpO2 = temporalSmooth(spo2Device);
    const concordance = computeConcordance(deviceSpO2, spo2AI, 3);
    concordanceScores.spo2 = concordance;
    const weight = concordance > 0.8 ? 0.8 : 0.5;
    fusedState.spo2 = {
      value: Math.round(weight * deviceSpO2 + (1 - weight) * spo2AI),
      confidence: concordance,
      source: concordance > 0.8 ? 'device' : 'fused',
    };
  } else if (spo2Device.length > 0) {
    fusedState.spo2 = { value: Math.round(temporalSmooth(spo2Device)), confidence: 0.95, source: 'device' };
  } else if (spo2AI) {
    fusedState.spo2 = { value: Math.round(spo2AI), confidence: 0.7, source: 'ai' };
  }

  // Fuse Blood Pressure
  const bpSysDevice = deviceValues['8480-6'] || deviceValues['systolic'] || [];
  const bpDiaDevice = deviceValues['8462-4'] || deviceValues['diastolic'] || [];
  const bpAI = aiVitals.bloodPressure;
  if (bpSysDevice.length > 0 && bpDiaDevice.length > 0) {
    fusedState.bloodPressure = {
      systolic: Math.round(temporalSmooth(bpSysDevice)),
      diastolic: Math.round(temporalSmooth(bpDiaDevice)),
      confidence: 0.9,
      source: 'device',
    };
    if (bpAI) {
      concordanceScores.bloodPressure = computeConcordance(fusedState.bloodPressure.systolic, bpAI.systolic, 15);
    }
  } else if (bpAI) {
    fusedState.bloodPressure = {
      systolic: Math.round(bpAI.systolic),
      diastolic: Math.round(bpAI.diastolic),
      confidence: 0.65,
      source: 'ai',
    };
  }

  // Fuse Respiratory Rate
  const rrDevice = deviceValues['9279-1'] || deviceValues['respiratory_rate'] || [];
  const rrAI = aiVitals.respiratoryRate;
  if (rrDevice.length > 0) {
    fusedState.respiratoryRate = { value: Math.round(temporalSmooth(rrDevice)), confidence: 0.9, source: 'device' };
  } else if (rrAI) {
    fusedState.respiratoryRate = { value: Math.round(rrAI), confidence: 0.6, source: 'ai' };
  }

  // Temperature
  const tempDevice = deviceValues['8310-5'] || deviceValues['temperature'] || [];
  if (tempDevice.length > 0) {
    fusedState.temperature = { value: parseFloat(temporalSmooth(tempDevice).toFixed(1)), confidence: 0.95, source: 'device' };
  }

  // Glucose
  const glucoseDevice = deviceValues['2339-0'] || deviceValues['glucose'] || [];
  const glucoseAI = aiScreening?.biomarkers?.bloodGlucose;
  if (glucoseDevice.length > 0) {
    fusedState.glucose = { value: Math.round(temporalSmooth(glucoseDevice)), confidence: 0.95, source: 'device' };
  } else if (glucoseAI) {
    fusedState.glucose = { value: Math.round(glucoseAI), confidence: 0.5, source: 'ai' };
  }

  return { fusedState, concordanceScores };
}

/**
 * Calculate stability index (0-100)
 */
function calculateStabilityIndex(
  fusedState: FusedState,
  concordanceScores: Record<string, number>,
  baselineVitals?: Record<string, number>
): StabilityData {
  const weights = {
    vitals: 0.30,
    biomarker: 0.25,
    concordance: 0.20,
    deviceReliability: 0.15,
    baselineDeviation: 0.10,
  };

  // Vitals stability score
  let vitalsScore = 100;
  if (fusedState.heartRate.value < 50 || fusedState.heartRate.value > 120) vitalsScore -= 20;
  if (fusedState.spo2.value < 92) vitalsScore -= 30;
  if (fusedState.bloodPressure.systolic > 160 || fusedState.bloodPressure.systolic < 90) vitalsScore -= 15;
  if (fusedState.respiratoryRate.value > 24 || fusedState.respiratoryRate.value < 10) vitalsScore -= 15;
  vitalsScore = Math.max(0, vitalsScore);

  // Biomarker trend score (simplified)
  const biomarkerScore = fusedState.glucose.value > 0 && fusedState.glucose.value < 200 ? 85 : 60;

  // Concordance score (average of all concordances)
  const concordanceValues = Object.values(concordanceScores).filter((v) => typeof v === 'number') as number[];
  const avgConcordance =
    concordanceValues.length > 0
      ? (concordanceValues.reduce((a, b) => a + b, 0) / concordanceValues.length) * 100
      : 70;

  // Device reliability (based on confidence scores)
  const confidences = [fusedState.heartRate.confidence, fusedState.spo2.confidence, fusedState.bloodPressure.confidence].filter(
    (c) => c > 0
  );
  const deviceReliability = confidences.length > 0 ? (confidences.reduce((a, b) => a + b, 0) / confidences.length) * 100 : 70;

  // Baseline deviation penalty
  let baselineDeviation = 0;
  if (baselineVitals) {
    if (fusedState.heartRate.value && baselineVitals.heartRate) {
      const hrDev = Math.abs(fusedState.heartRate.value - baselineVitals.heartRate) / baselineVitals.heartRate;
      if (hrDev > 0.2) baselineDeviation += 20;
    }
  }
  const baselineScore = Math.max(0, 100 - baselineDeviation);

  // Weighted stability index
  const stabilityIndex =
    weights.vitals * vitalsScore +
    weights.biomarker * biomarkerScore +
    weights.concordance * avgConcordance +
    weights.deviceReliability * deviceReliability +
    weights.baselineDeviation * baselineScore;

  // Determine trend and risk level
  const trendDirection = 'stable';
  let riskLevel = 'low';
  if (stabilityIndex < 40) riskLevel = 'critical';
  else if (stabilityIndex < 60) riskLevel = 'high';
  else if (stabilityIndex < 75) riskLevel = 'moderate';

  return {
    stabilityScore: Math.round(stabilityIndex * 10) / 10,
    vitalsStabilityScore: vitalsScore,
    biomarkerTrendScore: biomarkerScore,
    validationConcordanceScore: avgConcordance,
    deviceReliabilityScore: deviceReliability,
    baselineDeviationPenalty: baselineDeviation,
    trendDirection,
    riskLevel,
    contributingFactors: {
      lowSpO2: fusedState.spo2.value < 92,
      abnormalHR: fusedState.heartRate.value < 50 || fusedState.heartRate.value > 120,
      highBP: fusedState.bloodPressure.systolic > 160,
      lowConcordance: avgConcordance < 70,
    },
  };
}

/**
 * Generate insight moments
 */
function generateInsights(fusedState: FusedState, stabilityData: StabilityData): InsightMoment[] {
  const insights: InsightMoment[] = [];

  // SpO2 concerns
  if (fusedState.spo2.value > 0 && fusedState.spo2.value < 94) {
    insights.push({
      title: 'Oxygen Saturation Below Optimal',
      description: `SpO₂ is ${fusedState.spo2.value}%, which is below the normal range of 95-100%.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'spo2', value: fusedState.spo2.value, trend: 'low' }],
      severity: fusedState.spo2.value < 90 ? 'critical' : 'warning',
      recommendedAction: 'Consider supplemental oxygen assessment and respiratory evaluation.',
    });
  }

  // Heart rate concerns
  if (fusedState.heartRate.value > 110) {
    insights.push({
      title: 'Elevated Heart Rate Detected',
      description: `Heart rate is ${fusedState.heartRate.value} bpm, above normal resting range.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'heartRate', value: fusedState.heartRate.value, trend: 'high' }],
      severity: fusedState.heartRate.value > 130 ? 'critical' : 'warning',
      recommendedAction: 'Monitor for signs of distress. Consider ECG if persistent.',
    });
  } else if (fusedState.heartRate.value > 0 && fusedState.heartRate.value < 55) {
    insights.push({
      title: 'Low Heart Rate Noted',
      description: `Heart rate is ${fusedState.heartRate.value} bpm, below typical range.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'heartRate', value: fusedState.heartRate.value, trend: 'low' }],
      severity: fusedState.heartRate.value < 45 ? 'critical' : 'warning',
      recommendedAction: 'Verify with manual pulse check. Review medications.',
    });
  }

  // Blood pressure concerns
  if (fusedState.bloodPressure.systolic > 160) {
    insights.push({
      title: 'Hypertensive Reading',
      description: `Blood pressure ${fusedState.bloodPressure.systolic}/${fusedState.bloodPressure.diastolic} mmHg indicates elevated pressure.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'bloodPressure', value: fusedState.bloodPressure.systolic, trend: 'high' }],
      severity: fusedState.bloodPressure.systolic > 180 ? 'critical' : 'warning',
      recommendedAction: 'Re-measure after 5 minutes rest. Consider medication review.',
    });
  }

  // Stability trend insight
  if (stabilityData.riskLevel === 'high' || stabilityData.riskLevel === 'critical') {
    insights.push({
      title: 'Declining Stability Index',
      description: `Patient stability score is ${stabilityData.stabilityScore}/100, indicating ${stabilityData.riskLevel} risk.`,
      insightType: 'prediction',
      supportingSignals: Object.entries(stabilityData.contributingFactors)
        .filter(([_, v]) => v)
        .map(([k]) => ({ parameter: k, value: true, trend: 'concerning' })),
      severity: stabilityData.riskLevel === 'critical' ? 'critical' : 'warning',
      recommendedAction: 'Increase monitoring frequency. Consider clinical review.',
    });
  }

  // Positive insight if stable
  if (stabilityData.stabilityScore >= 85) {
    insights.push({
      title: 'Stable Vital Signs',
      description: 'All monitored parameters are within normal ranges with good device concordance.',
      insightType: 'trend',
      supportingSignals: [],
      severity: 'info',
      recommendedAction: 'Continue current monitoring schedule.',
    });
  }

  return insights;
}

/**
 * Store fusion result locally using the key-value storage
 */
async function storeFusionResultLocally(
  patientId: string,
  fusionResult: FusionResult,
  admissionId?: string
): Promise<void> {
  const entry = {
    id: crypto.randomUUID(),
    patient_id: patientId,
    admission_id: admissionId,
    fused_state: fusionResult.fusedState,
    concordance_scores: fusionResult.concordanceScores,
    processing_time_ms: fusionResult.processingTimeMs,
    created_at: new Date().toISOString(),
    synced: false,
  };

  // Get existing results and append
  const storageKey = `${STORES.FUSION_RESULTS}_${patientId}`;
  const existing = await offlineStorage.getItem<unknown[]>(storageKey) || [];
  existing.push(entry);
  // Keep only last 100 results
  const trimmed = existing.slice(-100);
  await offlineStorage.setItem(storageKey, trimmed);
}

/**
 * Store stability index locally
 */
async function storeStabilityLocally(patientId: string, stabilityData: StabilityData, admissionId?: string): Promise<void> {
  const entry = {
    id: crypto.randomUUID(),
    patient_id: patientId,
    admission_id: admissionId,
    ...stabilityData,
    created_at: new Date().toISOString(),
    synced: false,
  };

  const storageKey = `${STORES.STABILITY_INDEX}_${patientId}`;
  const existing = await offlineStorage.getItem<unknown[]>(storageKey) || [];
  existing.push(entry);
  const trimmed = existing.slice(-100);
  await offlineStorage.setItem(storageKey, trimmed);
}

/**
 * Store insights locally
 */
async function storeInsightsLocally(patientId: string, insights: InsightMoment[], admissionId?: string): Promise<void> {
  const storageKey = `${STORES.INSIGHT_MOMENTS}_${patientId}`;
  const existing = await offlineStorage.getItem<unknown[]>(storageKey) || [];
  
  for (const insight of insights) {
    const entry = {
      id: crypto.randomUUID(),
      patient_id: patientId,
      admission_id: admissionId,
      ...insight,
      created_at: new Date().toISOString(),
      synced: false,
    };
    existing.push(entry);
  }
  
  const trimmed = existing.slice(-200);
  await offlineStorage.setItem(storageKey, trimmed);
}

/**
 * Get local baseline for patient
 */
async function getLocalBaseline(patientId: string): Promise<{ baselineVitals?: Record<string, number> } | null> {
  try {
    const storageKey = `${STORES.BASELINES}_${patientId}`;
    const baseline = await offlineStorage.getItem<{ baselineVitals?: Record<string, number> }>(storageKey);
    return baseline;
  } catch {
    return null;
  }
}

/**
 * Local Fusion Engine - Main Processing Function
 * Runs entirely on the client for offline/air-gapped deployments
 */
export async function processLocalFusion(input: FusionInput): Promise<FusionResult> {
  const startTime = performance.now();

  const { patientId, admissionId, deviceObservations, vitalfusionScreening, computeStabilityIndex = true, generateInsights: shouldGenerateInsights = true } =
    input;

  // Get local baseline if available
  const baseline = await getLocalBaseline(patientId);

  // Perform fusion
  const { fusedState, concordanceScores } = fuseObservations(deviceObservations, vitalfusionScreening);

  let stabilityData: StabilityData | undefined;
  let insights: InsightMoment[] = [];

  // Calculate stability index if requested
  if (computeStabilityIndex) {
    stabilityData = calculateStabilityIndex(fusedState, concordanceScores, baseline?.baselineVitals);
  }

  // Generate insights if requested
  if (shouldGenerateInsights && stabilityData) {
    insights = generateInsights(fusedState, stabilityData);
  }

  const processingTimeMs = Math.round(performance.now() - startTime);

  const result: FusionResult = {
    fusedState,
    concordanceScores,
    stabilityData,
    insights,
    processingTimeMs,
  };

  // Store results locally for offline access and potential sync
  try {
    await storeFusionResultLocally(patientId, result, admissionId);

    if (stabilityData) {
      await storeStabilityLocally(patientId, stabilityData, admissionId);
    }

    if (insights.length > 0) {
      await storeInsightsLocally(patientId, insights, admissionId);
    }
  } catch (error) {
    console.error('Failed to store local fusion results:', error);
    // Continue even if storage fails
  }

  return result;
}

/**
 * Get recent local fusion results
 */
export async function getLocalFusionResults(patientId: string, limit: number = 10): Promise<unknown[]> {
  try {
    const results = await offlineStorage.getItem<unknown[]>(`${STORES.FUSION_RESULTS}_${patientId}`);
    if (Array.isArray(results)) {
      return results.slice(-limit);
    }
    return results ? [results] : [];
  } catch {
    return [];
  }
}

/**
 * Get local stability history
 */
export async function getLocalStabilityHistory(patientId: string, limit: number = 20): Promise<unknown[]> {
  try {
    const results = await offlineStorage.getItem<unknown[]>(`${STORES.STABILITY_INDEX}_${patientId}`);
    if (Array.isArray(results)) {
      return results.slice(-limit);
    }
    return results ? [results] : [];
  } catch {
    return [];
  }
}

/**
 * Get local insights
 */
export async function getLocalInsights(patientId: string): Promise<InsightMoment[]> {
  try {
    const results = await offlineStorage.getItem<InsightMoment[]>(`${STORES.INSIGHT_MOMENTS}_${patientId}`);
    if (Array.isArray(results)) {
      return results;
    }
    return results ? [results as InsightMoment] : [];
  } catch {
    return [];
  }
}

// Export utility functions for testing
export { temporalSmooth, computeConcordance, detectDrift, fuseObservations, calculateStabilityIndex, generateInsights };
