export interface BiomarkerVitals {
  heartRate?: number;
  respirationRate?: number;
  oxygenSaturation?: number;
  systolicBP?: number;
  diastolicBP?: number;
  temperature?: number;
  hrv?: number;
}

export interface BiomarkerValues {
  hemoglobin?: number;
  hematocrit?: number;
  bloodGlucose?: number;
  totalCholesterol?: number;
  hbA1c?: number;
  bilirubin?: number;
  stpi?: number;
  triglycerides?: number;
}

export interface BiomarkerReading {
  id: string;
  userId: string;
  scanDate: string;
  scanType: string;
  vitals: BiomarkerVitals;
  biomarkers: BiomarkerValues;
  riskScores: Record<string, number>;
  confidenceScore: number;
}

export interface BiomarkerPanelState {
  activePanel: string;
  latestReading: BiomarkerReading | null;
  historicalReadings: BiomarkerReading[];
  isLoading: boolean;
  isSuperUser: boolean;
}

export type BiomarkerPanel = 
  | 'overview'
  | 'single-scan'
  | 'multi-scan'
  | 'research'
  | 'circadian'
  | 'hrv'
  | 'ai-interpretation'
  | 'health-alerts'
  | 'goals-tracker'
  | 'bland-altman'
  | 'layered-correction'
  | 'sqi'
  | 'hrv-ml'
  | 'comprehensive-ml'
  | 'accuracy'
  | 'fda-validation'
  | 'ml-training'
  | 'rai-finetuning'
  | 'llm-interpretation';
