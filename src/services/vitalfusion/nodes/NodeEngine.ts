/**
 * VitalFusion Node Engine
 * Base interfaces and types for the 13-node processing pipeline
 */

export interface ConfidenceWeights {
  w1: number; // SQI weight
  w2: number; // Temporal stability weight
  w3: number; // Physiological consistency weight
  w4: number; // Cross-ROI agreement weight
}

export interface NodeContext {
  sqiGlobal: number;
  sqiPerRoi: Record<string, number>;
  rppgFeatures: RPPGFeatures;
  calibrationState: CalibrationState;
  circadianDampening?: CircadianDampening;
  timestamp: number;
  scanDuration: number;
  userId?: string; // SpectraSense 2.0: User ID for baseline queries
}

export interface RPPGFeatures {
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  rr: number;
  spo2Proxy: number;
  perfusionIndex: number;
  pulseMorphology: number[];
  pulseAmplitude: number;
}

export interface CalibrationState {
  level: 'L0' | 'L1' | 'L2' | 'L3';
  demographics?: {
    age: number;
    sex: 'male' | 'female' | 'other';
    fitzpatrickType: number;
    height: number;
    weight: number;
  };
  labAnchors?: Record<string, { value: number; date?: string }>;
  referenceDevice?: Record<string, number>;
  // Population-level baselines (personal if available, otherwise population defaults)
  baselines?: {
    // Metabolic
    glucoseBaseline?: number;
    hba1cBaseline?: number;
    hemoglobinBaseline?: number;
    cholesterolBaseline?: number;
    // Vitals - CRITICAL for rPPGCoreNode anchoring
    hrBaseline?: number;
    bpSystolicBaseline?: number;
    bpDiastolicBaseline?: number;
    spo2Baseline?: number;
    rrBaseline?: number;
    // Electrolyte baselines
    sodiumBaseline?: number;
    potassiumBaseline?: number;
    chlorideBaseline?: number;
    calciumBaseline?: number;
    magnesiumBaseline?: number;
    // Renal baselines
    creatinineBaseline?: number;
    ureaBaseline?: number;
    egfrBaseline?: number;
  };
  // Calibration metadata
  hasLabCalibration?: boolean;
  calibrationConfidence?: number;
  calibrationSource?: 'lab' | 'personal' | 'demographics_population' | 'flat_population' | 'blood_work' | 'laboratory_results';
  // SpectraSense 2.0
  isDiabetic?: boolean;
  lastCalibrationDate?: string;
}

export interface CircadianDampening {
  stress: number;
  cognitive: number;
  cardiometabolic: number;
}

export interface NodeResult<T> {
  data: T;
  confidence: number;
  uncertainty: number;
  metadata: {
    processingTimeMs: number;
    signalQuality: number;
    suppressed: boolean;
    suppressionReason?: string;
    // SpectraSense 2.0 metadata
    spectraSenseVersion?: string;
    tiers?: Record<string, number | null>;
  };
}

export interface ProcessingNode<TInput, TOutput> {
  name: string;
  version: string;
  process(input: TInput, context: NodeContext): Promise<NodeResult<TOutput>>;
  getRequiredInputs(): string[];
  getConfidenceThreshold(): number;
}

export interface ROITimeSeries {
  forehead: number[][];
  cheeks: number[][];
  periorbital: number[][];
  timestamps: number[];
}

export interface FaceLandmarks {
  points: { x: number; y: number }[];
  confidence: number;
}

export interface MotionMetrics {
  stability: number;
  jitter: number;
  maxDisplacement: number;
}

export interface LightingMetrics {
  lux: number;
  uniformity: number;
  flicker: number;
  colorTemperature: number;
}

// Utility function for clamping values
export function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(max, value));
}

// Utility for computing standard deviation
export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

// Utility for coefficient of variation
export function coefficientOfVariation(values: number[]): number {
  if (values.length < 2) return 1;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (Math.abs(mean) < 0.001) return 1;
  return standardDeviation(values) / Math.abs(mean);
}
