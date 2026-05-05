/**
 * VitalFusion AI - Global Synthetic Training Data Types
 * 8 Countries: India, Malaysia, Singapore, Thailand, Vietnam, USA, UAE, Saudi Arabia
 * Region Expansion Packs: Africa, LATAM, Europe
 */

// Country codes for the 8 primary regions
export type CountryCode = 'IN' | 'MY' | 'SG' | 'TH' | 'VN' | 'US' | 'AE' | 'SA';

// Expansion pack country codes
export type ExpansionCountryCode = 
  | 'NG' | 'KE' | 'ZA'  // Africa
  | 'BR' | 'MX'          // LATAM
  | 'GB' | 'DE';         // Europe

export type AllCountryCode = CountryCode | ExpansionCountryCode;

// Age bands consistent with India generator
export type AgeBand = '18-30' | '31-45' | '46-60' | '61-75' | '76+';

// Gender distribution
export type Gender = 'male' | 'female';

// Fitzpatrick skin type scale
export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

// Risk proxy types from rPPG analysis
export type RiskProxyType = 
  | 'vascular_stiffness'
  | 'microvascular_impairment'
  | 'low_hb_proxy'
  | 'obesity_motion'
  | 'frailty_signal_loss'
  | 'autonomic_imbalance';

// Country-specific population matrix
export interface CountryPopulationMatrix {
  ageBands: Record<AgeBand, number>;
  gender: Record<Gender, number>;
  fitzpatrick: Record<FitzpatrickType, number>;
  subRegions?: Record<string, number>;
}

// Country-specific proxy weights (from playbook)
export interface CountryProxyWeights {
  vascular_stiffness: number;
  microvascular_impairment: number;
  low_hb_proxy: number;
  obesity_motion: number;
  frailty_signal_loss: number;
  autonomic_imbalance: number;
}

// Optical profile for country-specific camera/lighting conditions
export interface OpticalProfile {
  warmLightingBias: { r: number; g: number; b: number };
  cameraNoiseLevel: [number, number]; // min, max
  compressionArtifacts: number;
  ambientLightVariance: number;
}

// Country profile configuration
export interface CountryProfile {
  code: AllCountryCode;
  name: string;
  flag: string;
  region: 'asia' | 'middle_east' | 'americas' | 'europe' | 'africa';
  population: CountryPopulationMatrix;
  proxyWeights: CountryProxyWeights;
  opticalProfile: OpticalProfile;
  notes: string;
  regulatoryTags: string[];
  isExpansionPack?: boolean;
}

// Training sample demographics
export interface GlobalDemographics {
  age: number;
  ageBand: AgeBand;
  gender: Gender;
  fitzpatrick: FitzpatrickType;
  countryCode: AllCountryCode;
  subRegion?: string;
}

// Risk proxy with severity
export interface RiskProxy {
  type: RiskProxyType;
  severity: 'mild' | 'moderate' | 'severe';
  confidence: number;
}

// Quality metrics from VF-SQI
export interface QualityMetrics {
  snr_db: number;
  motion_artifact_score: number;
  spectral_entropy: number;
  hr_peak_ratio: number;
  overall_quality: 'low' | 'medium' | 'high';
}

// VF-SQI validation result
export interface VFSQIResult {
  score: number;
  quality: 'low' | 'medium' | 'high';
  hr_peak_shift_percent: number;
  entropy_percent: number;
  passed: boolean;
  rejection_reason?: string;
}

// Model Card structure per country (for regulatory submission)
export interface CountryModelCard {
  countryCode: AllCountryCode;
  countryName: string;
  modelVersion: string;
  generatedAt: string;
  trainingDataSummary: {
    totalSamples: number;
    syntheticRatio: number;
    realDataRatio: number;
    ageDistribution: Record<AgeBand, number>;
    genderDistribution: Record<Gender, number>;
    skinToneDistribution: Record<FitzpatrickType, number>;
    proxyPrevalence: CountryProxyWeights;
  };
  performanceMetrics: {
    hr: { meanError: number; worstBinError: number; unit: string };
    spo2: { meanError: number; worstBinError: number; unit: string };
    bpTrend: { correlation: number; worstBin: number };
  };
  biasAnalysis: {
    skinToneBias: Record<FitzpatrickType, number>;
    ageOver60Bias: number;
    highProxyLoadBias: number;
  };
  limitations: string[];
  regulatoryNotes: string[];
  complianceTags: string[];
}

// Bias Report structure
export interface BiasReport {
  generatedAt: string;
  countryCode: AllCountryCode;
  totalSamples: number;
  slices: {
    bySkinTone: Record<FitzpatrickType, BiasSliceMetrics>;
    byAgeBand: Record<AgeBand, BiasSliceMetrics>;
    byProxyLoad: {
      low: BiasSliceMetrics;
      medium: BiasSliceMetrics;
      high: BiasSliceMetrics;
    };
  };
  fairnessMetrics: {
    demographicParity: number;
    equalizedOdds: number;
    calibrationError: number;
  };
  recommendations: string[];
}

export interface BiasSliceMetrics {
  sampleCount: number;
  percentage: number;
  hrMeanError: number;
  spo2MeanError: number;
  qualityScore: number;
}

// Global training sample extending India sample
export interface GlobalTrainingSample {
  id: string;
  countryCode: AllCountryCode;
  rppg_tensor: number[];
  targets: {
    hr: number;
    spo2: number;
    bp_systolic: number;
    bp_diastolic: number;
    rr: number;
    hrv_sdnn: number;
    stress_index: number;
    [key: string]: number;
  };
  demographics: GlobalDemographics;
  riskProxies: RiskProxy[];
  synthetic: boolean;
  sourceSampleId?: string;
  augmentationLog: string[];
  lineageId: string;
  qualityMetrics: QualityMetrics;
  vfsqiValidated: boolean;
  trainingWeight: number;
  countrySpecificWeight: number;
  createdAt: string;
}

// Dataset statistics
export interface GlobalDatasetStats {
  totalSamples: number;
  passedQA: number;
  rejected: number;
  rejectionBreakdown: {
    snr_too_low: number;
    motion_artifacts: number;
    spectral_entropy: number;
    vfsqi_threshold: number;
  };
  distributionAccuracy: {
    age: number;
    gender: number;
    fitzpatrick: number;
    proxy: number;
  };
  perCountry: Record<AllCountryCode, {
    samples: number;
    passRate: number;
    avgQuality: number;
  }>;
}

// Audit trail entry
export interface GlobalAuditTrailEntry {
  id: string;
  sampleId: string;
  countryCode: AllCountryCode;
  action: 'created' | 'rejected' | 'validated' | 'exported';
  details: Record<string, unknown>;
  timestamp: string;
  batchId: string;
}

// Region expansion pack
export interface RegionExpansionPack {
  id: string;
  name: string;
  region: 'africa' | 'latam' | 'europe';
  countries: ExpansionCountryCode[];
  profiles: CountryProfile[];
  status: 'available' | 'active' | 'coming_soon';
  description: string;
}

// Generation progress callback
export interface GenerationProgress {
  phase: 'sampling' | 'augmentation' | 'validation' | 'export';
  current: number;
  total: number;
  countryCode?: AllCountryCode;
  message: string;
}
