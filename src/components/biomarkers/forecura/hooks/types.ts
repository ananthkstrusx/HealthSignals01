
export interface ScanState {
  progress: number;
  confidenceScore: number;
  currentPhase: 'idle' | 'scanning' | 'processing' | 'complete';
  faceDetected: boolean;
  positionGuidance: string;
}

export interface ODValues {
  R: number[];
  G: number[];
  B: number[];
  Y: number[];
}

export interface ScanData {
  confidence: number;
  odValues: ODValues;
  vitals: {
    heartRate: number;
    bloodPressure: {
      systolic: number;
      diastolic: number;
    };
    respiratoryRate: number;
    oxygenSaturation: number;
    temperature: number;
  };
  biomarkers: {
    hemoglobin: number;
    stress: number;
    hydration: number;
    fatigue: number;
    inflammation: number;
    hbA1c?: number;
    totalCholesterol?: number;
    bloodGlucose?: number;
    bilirubin?: number;
    hrv?: number;
    cardiacRisk?: string;
  };
}

export interface UseScanProcessProps {
  scanDuration: number;
  onScanComplete: (results: any) => void;
  onRealtimeUpdate?: (biomarkers: any) => void;
  captureFrame: () => void;
  stopCamera: () => void;
}

// Forecura SDK configuration removed - no longer needed
