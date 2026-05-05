/**
 * Synthetic Training Impact Analyzer Types
 * Regulatory-grade validation for fairness-corrected synthetic data training
 */

// Model comparison identifiers
export type ModelId = 'M0' | 'M1' | 'M2';
export type AnalysisTileId = 
  | 'executive-summary'
  | 'parameter-stability'
  | 'representation-consistency'
  | 'inference-output'
  | 'confidence-uncertainty'
  | 'fairness-reverification'
  | 'synthetic-sensitivity'
  | 'ablation-proof'
  | 'bland-altman-agreement';

// Bland-Altman parameter categories
export type BlandAltmanCategory = 'vitals' | 'metabolic' | 'electrolytes' | 'renal' | 'circadian' | 'neuro' | 'indices';

// Verdict types for GO/NO-GO decision
export type VerdictLevel = 'GO' | 'CONDITIONAL' | 'NO-GO';

// Executive summary types
export interface ExecutiveSummary {
  verdict: VerdictLevel;
  verdictReason: string;
  syntheticProportion: number;
  generatedAt: string;
  traceabilityId: string;
  summaryMetrics: {
    parameterStability: MetricSummary;
    calibrationHealth: MetricSummary;
    fairnessStatus: MetricSummary;
    ablationProof: MetricSummary;
  };
  plainLanguageFindings: string[];
}

export interface MetricSummary {
  label: string;
  status: 'pass' | 'warning' | 'fail';
  value: string;
  description: string;
}

// Parameter stability types
export interface ParameterStabilityResult {
  parameters: ParameterComparison[];
  systematicDriftDetected: boolean;
  subgroupDriftDetected: boolean;
  overallKSDistance: number;
  embeddingOverlapScore: number;
}

export interface ParameterComparison {
  key: string;
  name: string;
  m0Value: number;
  m1Value: number;
  delta: number;
  deltaPercent: number;
  ksDistance: number;
  ksPValue: number;
  flag: 'normal' | 'drift' | 'severe-drift';
}

// Representation consistency types
export interface RepresentationConsistencyResult {
  cosineSimilarity: number;
  clusterCentroidDrift: number;
  newClusterCount: number;
  overlapScore: number;
  pcaOverlay: PCAPoint[];
}

export interface PCAPoint {
  x: number;
  y: number;
  model: ModelId;
  label: string;
}

// Inference output types
export interface InferenceOutputResult {
  outputScoreDistribution: DistributionComparison;
  thresholdCrossingCount: number;
  thresholdCrossingPercent: number;
  eceM0: number;
  eceM1: number;
  eceDelta: number;
  outputsChanged: boolean;
  onlyConfidenceChanged: boolean;
  explicitAnswer: string;
}

export interface DistributionComparison {
  m0Mean: number;
  m0Std: number;
  m1Mean: number;
  m1Std: number;
  overlap: number;
}

// Confidence and uncertainty types
export interface ConfidenceUncertaintyResult {
  confidenceInflationDetected: boolean;
  uncertaintyErrorCorrelation: number;
  sqiShift: number;
  hardRulePassed: boolean;
  hardRuleViolations: HardRuleViolation[];
  sqiDistributionM0: number[];
  sqiDistributionM1: number[];
}

export interface HardRuleViolation {
  sampleId: string;
  errorM0: number;
  errorM1: number;
  confidenceM0: number;
  confidenceM1: number;
  reason: string;
}

// Fairness re-verification types
export interface FairnessReverificationResult {
  subgroupResults: SubgroupFairnessComparison[];
  fairnessCollapseDetected: boolean;
  collapseDetails: string[];
  maxErrorDelta: number;
  maxConfidenceDelta: number;
}

export interface SubgroupFairnessComparison {
  subgroup: string;
  category: 'fitzpatrick' | 'age' | 'region';
  sampleCount: number;
  errorM0: number;
  errorM1: number;
  errorM2: number;
  errorDeltaM0M1: number;
  errorDeltaM1M2: number;
  confidenceM0: number;
  confidenceM1: number;
  confidenceM2: number;
  collapsed: boolean;
  collapseReason?: string;
}

// Synthetic sensitivity types
export interface SyntheticSensitivityResult {
  proportionResults: ProportionResult[];
  linearDependencyDetected: boolean;
  regressionSlope: number;
  regressionR2: number;
  optimalProportion: number;
}

export interface ProportionResult {
  proportion: number;
  parameterDrift: number;
  accuracy: number;
  fairnessDelta: number;
}

// Ablation proof types
export interface AblationProofResult {
  m1MatchesM0: boolean;
  m1OutperformsM0: boolean;
  syntheticOnlyPatternsDetected: boolean;
  categoryComparisons: CategoryComparison[];
  overallVerdict: 'pass' | 'fail';
  evidenceSummary: string;
}

export interface CategoryComparison {
  category: string;
  m0Accuracy: number;
  m1Accuracy: number;
  delta: number;
  verdict: 'pass' | 'fail';
}

// Bland-Altman Parameter Agreement Types
export interface BlandAltmanParameterConfig {
  key: string;
  name: string;
  category: BlandAltmanCategory;
  unit: string;
  clinicalThreshold: number;
  baselineValue: number;
}

export interface SubgroupLoAData {
  subgroup: string;
  loaWidth: number;
  baselineLoaWidth: number;
  wideningPercent: number;
  flagged: boolean;
}

export interface BlandAltmanPlotPoint {
  mean: number;
  diff: number;
  subgroup?: string;
}

export interface BlandAltmanParameterData {
  key: string;
  name: string;
  category: BlandAltmanCategory;
  unit: string;
  sampleSize: number;
  meanDifference: number;
  stdDifference: number;
  upperLoA: number;
  lowerLoA: number;
  correlationCoefficient: number;
  trendSlope: number;
  trendPValue: number;
  heteroscedasticityDetected: boolean;
  subgroupWidening: SubgroupLoAData[];
  plotData: BlandAltmanPlotPoint[];
  flag: 'pass' | 'review' | 'fail';
  flagReason: string;
  clinicalThreshold: number;
}

export interface CategoryAgreementSummary {
  category: BlandAltmanCategory;
  label: string;
  parameterCount: number;
  passCount: number;
  reviewCount: number;
  failCount: number;
  verdict: 'pass' | 'review' | 'fail';
}

export interface BlandAltmanAgreementResult {
  parameters: BlandAltmanParameterData[];
  categorySummaries: CategoryAgreementSummary[];
  syntheticProportion: number;
  overallPassCount: number;
  overallReviewCount: number;
  overallFailCount: number;
  overallVerdict: 'pass' | 'review' | 'fail';
}

// Complete analysis result
export interface SyntheticImpactAnalysis {
  id: string;
  runId: string;
  coefficientVersion: string;
  analyzedAt: string;
  executiveSummary: ExecutiveSummary;
  parameterStability: ParameterStabilityResult;
  representationConsistency: RepresentationConsistencyResult;
  inferenceOutput: InferenceOutputResult;
  confidenceUncertainty: ConfidenceUncertaintyResult;
  fairnessReverification: FairnessReverificationResult;
  syntheticSensitivity: SyntheticSensitivityResult;
  blandAltmanAgreement: BlandAltmanAgreementResult;
  ablationProof: AblationProofResult;
}

// Decision thresholds for GO/NO-GO logic
export const IMPACT_THRESHOLDS = {
  // GO thresholds (all must pass)
  go: {
    maxParameterDrift: 0.15,
    maxSubgroupDrift: 0.10,
    maxECEIncrease: 0.00,
    maxConfidenceInflation: 0.0,
    m1VsM0Delta: 0.0,
  },
  // CONDITIONAL thresholds (minor issues)
  conditional: {
    maxParameterDrift: 0.15,
    minParameterDrift: 0.10,
    maxECEIncrease: 0.05,
    maxFairnessRegression: 0.02,
  },
  // NO-GO triggers (blocking issues)
  noGo: {
    parameterDrift: 0.20,
    confidenceInflationOnErrors: true,
    fairnessCollapse: true,
    m1BelowM0: true,
  },
} as const;

// Tile configuration
export interface AnalysisTileConfig {
  id: AnalysisTileId;
  label: string;
  description: string;
  icon: string;
}

export const ANALYSIS_TILES: AnalysisTileConfig[] = [
  { id: 'executive-summary', label: 'Summary', description: 'GO/NO-GO verdict', icon: 'FileCheck' },
  { id: 'parameter-stability', label: 'Parameters', description: 'Drift analysis', icon: 'Settings' },
  { id: 'representation-consistency', label: 'Representation', description: 'Latent space', icon: 'Layers' },
  { id: 'inference-output', label: 'Inference', description: 'Output impact', icon: 'Activity' },
  { id: 'confidence-uncertainty', label: 'Confidence', description: 'Uncertainty & SQI', icon: 'Shield' },
  { id: 'fairness-reverification', label: 'Fairness', description: 'Subgroup deltas', icon: 'Scale' },
  { id: 'synthetic-sensitivity', label: 'Sensitivity', description: 'Ratio effects', icon: 'TrendingUp' },
  { id: 'ablation-proof', label: 'Ablation', description: 'M1 vs M0 proof', icon: 'CheckCircle' },
  { id: 'bland-altman-agreement', label: 'Agreement', description: 'B-A Plots', icon: 'GitCompare' },
];
