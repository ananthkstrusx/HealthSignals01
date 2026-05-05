// Unified TwinState interface for TwinSphere™ panel architecture

// ============= Clinical Data Interfaces (from Health Data Management) =============

export interface ClinicalBloodWork {
  glucoseLevel: number | null;
  totalCholesterol: number | null;
  hdl: number | null;
  ldl: number | null;
  triglycerides: number | null;
  a1c: number | null;
  lastUpdated: string | null;
}

export interface ClinicalVitalSigns {
  heartRate: number | null;
  bloodPressureSystolic: number | null;
  bloodPressureDiastolic: number | null;
  respiratoryRate: number | null;
  oxygenSaturation: number | null;
  temperature: number | null;
  pulseRhythm: string | null;
  lastUpdated: string | null;
}

export interface ClinicalMeasurements {
  weight: number | null;
  height: number | null;
  bmi: number | null;
  bodyFatPercentage: number | null;
  waistCircumference: number | null;
  lastUpdated: string | null;
}

export interface ClinicalDataCompleteness {
  bloodWork: number;
  vitalSigns: number;
  measurements: number;
  overall: number;
}

export interface ClinicalData {
  bloodWork: ClinicalBloodWork;
  vitalSigns: ClinicalVitalSigns;
  measurements: ClinicalMeasurements;
  completeness: ClinicalDataCompleteness;
}

// ============= AI-Estimated Data Interfaces =============

export interface VitalFusionData {
  heartRate: number | null;
  spo2: number | null;
  bloodPressure: { systolic: number; diastolic: number } | null;
  respiratoryRate: number | null;
  hrv: number | null;
  temperature: number | null;
  confidence: number;
  lastUpdated: string | null;
}

export interface BiomarkerData {
  hemoglobin: number | null;
  glucose: number | null;
  hba1c: number | null;
  cholesterol: number | null;
  bilirubin: number | null;
  confidence: number;
  lastUpdated: string | null;
}

export interface RespiratoryData {
  respiratoryRate: number | null;
  breathPattern: string | null;
  dynamicsScore: number | null;
  // FRDE-specific fields
  respiratoryRateVariability: number | null;
  breathDepthIndex: number | null;
  ieRatio: number | null;
  breathCycleRegularity: number | null;
  wheezeDetected: boolean;
  crackleDetected: boolean;
  stridorDetected: boolean;
  riskLevel: string | null;
  confidence: number;
  lastUpdated: string | null;
}

export interface ECGData {
  heartRate: number | null;
  rhythm: string | null;
  qrsWidth: number | null;
  prInterval: number | null;
  qtInterval: number | null;
  anomalies: string[];
  confidence: number;
  lastUpdated: string | null;
}

export interface CognitiveData {
  mmseScore: number | null;
  mocaScore: number | null;
  memoryScore: number | null;
  attentionScore: number | null;
  executiveScore: number | null;
  confidence: number;
  lastUpdated: string | null;
}

export interface WellbeingData {
  overallScore: number | null;
  physicalDomain: number | null;
  mentalDomain: number | null;
  socialDomain: number | null;
  spiritualDomain: number | null;
  confidence: number;
  lastUpdated: string | null;
}

export interface DermatologyData {
  conditions: Array<{ name: string; confidence: number; severity: string }>;
  skinType: string | null;
  lastAnalysisDate: string | null;
}

export interface ImagingData {
  recentScans: Array<{ type: string; date: string; findings: string }>;
  pendingReviews: number;
}

export interface WoundData {
  activeWounds: number;
  healingProgress: number;
  criticalWounds: number;
  lastAssessment: string | null;
}

export interface LifestyleData {
  sleepQuality: number | null;
  exerciseMinutes: number | null;
  nutritionScore: number | null;
  stressLevel: number | null;
  hydrationLevel: number | null;
}

export interface SymptomsData {
  recentSymptoms: Array<{ name: string; severity: number; date: string }>;
  chronicConditions: string[];
}

export interface AnthropometryData {
  height: number | null;
  weight: number | null;
  bmi: number | null;
  bodyFatPercentage: number | null;
  muscleMass: number | null;
  lastMeasurement: string | null;
}

export interface PredictionData {
  horizon: string;
  riskScore: number;
  condition: string;
  confidence: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  keyFactors: string[];
}

export interface SimulationData {
  id: string;
  type: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  parameters: Record<string, any>;
  outcomes: Record<string, any> | null;
  createdAt: string;
}

export interface InsightData {
  id: string;
  type: 'clinician' | 'patient';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  actionable: boolean;
  createdAt: string;
}

/**
 * Temporal Dynamics for velocity/persistence tracking
 * Master Deck Spec: Direction as first derivative, velocity, persistence
 */
export interface TemporalDynamics {
  direction: number;        // First derivative: +1 = improving, -1 = declining, 0 = stable
  velocity: number;         // Rate of change per day (normalized 0-1)
  persistence: number;      // Days the current trend has persisted
  persistenceLabel: 'transient' | 'short-term' | 'established' | 'chronic';
}

export interface OrganSystemScore {
  name: string;
  score: number;
  status: 'healthy' | 'warning' | 'critical';
  trend: 'improving' | 'stable' | 'declining';
  parameters: Record<string, number>;
  dataSource?: string;
  lastUpdated?: string | null;
  // NEW: Temporal dynamics from Master Deck Spec
  temporalDynamics?: TemporalDynamics;
}

export interface TwinState {
  patientId: string;
  modelId: string | null;
  modelVersion: string | null;
  modelConfidence: number;
  stabilityIndex: number;
  lastCalibrated: string | null;
  
  // Organ systems from TwinSphere model
  organSystems: Record<string, OrganSystemScore>;
  
  // Data sources
  vitals: VitalFusionData;
  biomarkers: BiomarkerData;
  respiratory: RespiratoryData;
  ecg: ECGData;
  cognitive: CognitiveData;
  wellbeing: WellbeingData;
  dermatology: DermatologyData;
  imaging: ImagingData;
  wounds: WoundData;
  lifestyle: LifestyleData;
  symptoms: SymptomsData;
  anthropometry: AnthropometryData;
  
  // Predictions & simulations
  predictions: PredictionData[];
  simulations: SimulationData[];
  insights: InsightData[];
  
  // Loading states
  isLoading: boolean;
  error: string | null;
}

export const createEmptyTwinState = (patientId: string): TwinState => ({
  patientId,
  modelId: null,
  modelVersion: null,
  modelConfidence: 0,
  stabilityIndex: 0,
  lastCalibrated: null,
  organSystems: {},
  vitals: { heartRate: null, spo2: null, bloodPressure: null, respiratoryRate: null, hrv: null, temperature: null, confidence: 0, lastUpdated: null },
  biomarkers: { hemoglobin: null, glucose: null, hba1c: null, cholesterol: null, bilirubin: null, confidence: 0, lastUpdated: null },
  respiratory: { respiratoryRate: null, breathPattern: null, dynamicsScore: null, respiratoryRateVariability: null, breathDepthIndex: null, ieRatio: null, breathCycleRegularity: null, wheezeDetected: false, crackleDetected: false, stridorDetected: false, riskLevel: null, confidence: 0, lastUpdated: null },
  ecg: { heartRate: null, rhythm: null, qrsWidth: null, prInterval: null, qtInterval: null, anomalies: [], confidence: 0, lastUpdated: null },
  cognitive: { mmseScore: null, mocaScore: null, memoryScore: null, attentionScore: null, executiveScore: null, confidence: 0, lastUpdated: null },
  wellbeing: { overallScore: null, physicalDomain: null, mentalDomain: null, socialDomain: null, spiritualDomain: null, confidence: 0, lastUpdated: null },
  dermatology: { conditions: [], skinType: null, lastAnalysisDate: null },
  imaging: { recentScans: [], pendingReviews: 0 },
  wounds: { activeWounds: 0, healingProgress: 0, criticalWounds: 0, lastAssessment: null },
  lifestyle: { sleepQuality: null, exerciseMinutes: null, nutritionScore: null, stressLevel: null, hydrationLevel: null },
  symptoms: { recentSymptoms: [], chronicConditions: [] },
  anthropometry: { height: null, weight: null, bmi: null, bodyFatPercentage: null, muscleMass: null, lastMeasurement: null },
  predictions: [],
  simulations: [],
  insights: [],
  isLoading: true,
  error: null,
});
