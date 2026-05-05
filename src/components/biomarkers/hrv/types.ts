/**
 * HRV Module Types and Interfaces
 * Comprehensive HRV analysis with age-adjusted thresholds
 */

export interface HRVInput {
  rppgSignal: number[];
  samplingRate: number;
  age?: number;
  userEmail?: string;
  demographicData?: {
    gender?: 'male' | 'female';
    ethnicity?: string;
    fitnessLevel?: 'low' | 'medium' | 'high';
  };
}

export interface HRVMetrics {
  // Time-domain metrics
  sdnn: number;
  rmssd: number;
  pnn50: number;
  
  // Frequency-domain metrics
  lfPower?: number;
  hfPower?: number;
  lfHfRatio?: number;
  
  // Non-linear metrics
  sd1?: number;
  sd2?: number;
}

export interface HRVClassification {
  sdnnStatus: string;
  rmssdStatus: string;
  lfHfStatus: string;
  overallStatus: string;
  ageAdjustedPercentile?: number;
  ageGroup?: string;
}

export interface HRVAnalysisResult {
  id?: string;
  userId: string;
  scanDate: string;
  scanDuration: number;
  
  // Raw data
  rrIntervals: number[];
  samplingRate: number;
  
  // Metrics
  metrics: HRVMetrics;
  
  // Classification
  classification: HRVClassification;
  
  // Quality and confidence
  confidenceScore: number;
  signalQuality: number;
  
  // Clinical interpretation
  clinicalRecommendations: string[];
  patientSummary: string;
  
  // Processing metadata
  processingMetadata: {
    algorithmVersion: string;
    processedAt: string;
    peakDetectionMethod: string;
    artifactCorrectionApplied: boolean;
  };
}

export interface AgeSpecificThresholds {
  ageGroup: string;
  sdnn: {
    excellent: number;
    normal: number;
    low: number;
  };
  rmssd: {
    excellent: number;
    normal: number;
    low: number;
  };
}

export interface HRVTrainingData {
  id?: string;
  userId: string;
  age: number;
  gender: string;
  ethnicity: string;
  region: string;
  fitnessLevel: string;
  syntheticRrIntervals: number[];
  syntheticSdnn: number;
  syntheticRmssd: number;
  syntheticPnn50: number;
  syntheticLfHfRatio: number;
  groundTruthStatus: string;
  trainingLabels: Record<string, any>;
  modelVersion: string;
  trainingEpoch: number;
  trainingAccuracy?: number;
}

export interface HRVTrainingSession {
  id?: string;
  userId: string;
  sessionName: string;
  trainingConfig: Record<string, any>;
  demographicFilters: Record<string, any>;
  trainingStatus: 'pending' | 'running' | 'completed' | 'failed';
  currentEpoch: number;
  totalEpochs: number;
  trainingLoss?: number;
  validationLoss?: number;
  accuracy?: number;
  precisionMetrics?: Record<string, any>;
  recallMetrics?: Record<string, any>;
  totalSamples: number;
  demographicDistribution?: Record<string, any>;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}