/**
 * Post-Training Calibration Types
 * 
 * Types for the calibration simulation, cause-effect dashboard,
 * and release gate validation system.
 */

// ============================================================================
// CALIBRATION PARAMETER TYPES
// ============================================================================

export type CalibrationCategory = 'threshold' | 'persistence' | 'guard' | 'confidence';

export interface CalibrationParameter {
  category: CalibrationCategory;
  name: string;                    // e.g., 'URG_SBP_ABSOLUTE_MAX'
  currentValue: number;
  proposedValue: number;
  unit: string;
  description: string;
  minValue?: number;
  maxValue?: number;
  step?: number;
}

export interface CalibrationParameterDefinition {
  name: string;
  category: CalibrationCategory;
  defaultValue: number;
  unit: string;
  description: string;
  minValue: number;
  maxValue: number;
  step: number;
  behaviorImpact: string;
}

// ============================================================================
// DECISION WINDOW METRICS
// ============================================================================

export interface DecisionWindowMetrics {
  sensitivity: number;             // TP / (TP + FN) - Detection rate
  specificity: number;             // TN / (TN + FP) - True negative rate
  accuracy: number;                // (TP + TN) / Total
  falseCrisisRate: number;         // FP / Total positives declared
  falseReassuranceRate: number;    // FN / Total negatives declared
  
  // Confusion matrix components
  truePositives: number;
  trueNegatives: number;
  falsePositives: number;
  falseNegatives: number;
  
  // Validation context
  windowsEvaluated: number;
  persistenceThreshold: number;    // Minimum scans per window (default: 3)
  
  // Optional breakdown
  windowBreakdown?: {
    crisisWindows: number;
    stableWindows: number;
    invalidatedWindows: number;
  };
}

export interface DecisionWindow {
  windowId: string;
  subjectId: string;
  scans: ScanResultForWindow[];
  groundTruthState: 'crisis' | 'stable';
  predictedState: 'crisis' | 'stable';
  persistenceValidated: boolean;   // At least 3 consistent scans
  startTime: number;
  endTime: number;
  consistency: number;             // 0-1, how consistent predictions were
}

export interface ScanResultForWindow {
  scanId: string;
  timestamp: number;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  sqi: number;
  predictedState: 'crisis' | 'stable' | 'indeterminate';
  groundTruthLabel?: string;
}

// ============================================================================
// CAUSE-EFFECT REPORTING
// ============================================================================

export interface CauseEffectReport {
  id: string;
  generatedAt: string;
  
  // What changed
  parameterChanged: CalibrationParameter;
  
  // Why behavior changed (plain English)
  why: string;
  
  // Metrics comparison
  metricsBefore: DecisionWindowMetrics;
  metricsAfter: DecisionWindowMetrics;
  
  // Tradeoffs analysis
  tradeoffs: {
    improved: TradeoffItem[];
    degraded: TradeoffItem[];
    unchanged: string[];
  };
  
  // Release gate status
  releaseGatePassed: boolean;
  releaseGateDetails: ReleaseGateResult;
  
  // Warnings and recommendations
  warnings: string[];
  recommendations: string[];
  
  // Validation context
  syntheticDatasetVersion: string;
  sampleCount: number;
  windowCount: number;
}

export interface TradeoffItem {
  metric: string;
  direction: 'improved' | 'degraded';
  delta: number;
  deltaPercent: number;
  explanation: string;
}

// ============================================================================
// RELEASE GATE VALIDATION
// ============================================================================

export interface ReleaseGateResult {
  passed: boolean;
  evaluatedAt: string;
  measuredOn: 'persistence_validated_windows';
  windowCount: number;
  
  gates: {
    sensitivity: ReleaseGateMetric;
    specificity: ReleaseGateMetric;
    accuracy: ReleaseGateMetric;
    falseCrisis: ReleaseGateMetric;
  };
  
  blockers: string[];
  warnings: string[];
}

export interface ReleaseGateMetric {
  name: string;
  required: number;
  tolerance: number;
  actual: number;
  passed: boolean;
  margin: number;          // How far from threshold
}

export const RELEASE_GATE_REQUIREMENTS = {
  sensitivity: { required: 0.90, tolerance: 0 },
  specificity: { required: 0.90, tolerance: 0 },
  accuracy: { required: 0.90, tolerance: 0.02 },
  falseCrisis: { required: 0.00, tolerance: 0.01 },
} as const;

// ============================================================================
// CALIBRATION AUDIT RECORD
// ============================================================================

export interface CalibrationAuditRecord {
  id: string;
  changedBy: string;
  changedAt: string;
  
  parameterCategory: CalibrationCategory;
  parameterName: string;
  oldValue: number;
  newValue: number;
  unit: string;
  
  behaviorExplanation: string;
  
  metricsBefore: DecisionWindowMetrics;
  metricsAfter: DecisionWindowMetrics;
  
  tradeoffs: {
    improved: string[];
    degraded: string[];
    unchanged: string[];
  };
  
  releaseGatePassed: boolean;
  releaseGateDetails: ReleaseGateResult;
  
  appliedToStaging: boolean;
  appliedToProduction: boolean;
  productionDeployedAt?: string;
  
  previousVersionId?: string;
  rollbackAvailable: boolean;
  
  syntheticDatasetVersion: string;
  syntheticSampleCount: number;
  persistenceWindowCount: number;
}

// ============================================================================
// SIMULATION CONFIGURATION
// ============================================================================

export interface SimulationConfig {
  maxSamplesPerSimulation: number;
  persistenceThreshold: number;
  decisionWindowHours: number;
  minScansPerWindow: number;
  sqiFloor: number;
  enableParallelProcessing: boolean;
}

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  maxSamplesPerSimulation: 15000,
  persistenceThreshold: 3,
  decisionWindowHours: 72,
  minScansPerWindow: 3,
  sqiFloor: 0.35,
  enableParallelProcessing: true,
};

// ============================================================================
// HEMODYNAMICS THRESHOLDS (for calibration UI)
// ============================================================================

export const CALIBRATION_PARAMETERS: CalibrationParameterDefinition[] = [
  // User Reality Guard (URG) Thresholds
  {
    name: 'URG_SBP_ABSOLUTE_MAX',
    category: 'threshold',
    defaultValue: 160,
    unit: 'mmHg',
    description: 'Never trust raw SBP above this value without persistence',
    minValue: 140,
    maxValue: 180,
    step: 5,
    behaviorImpact: 'Higher values allow more extreme SBP readings before forcing anchor-dominant behavior',
  },
  {
    name: 'URG_DBP_ABSOLUTE_MAX',
    category: 'threshold',
    defaultValue: 100,
    unit: 'mmHg',
    description: 'Never trust raw DBP above this value without persistence',
    minValue: 90,
    maxValue: 120,
    step: 5,
    behaviorImpact: 'Higher values allow more extreme DBP readings before forcing anchor-dominant behavior',
  },
  {
    name: 'URG_HR_ABSOLUTE_MAX',
    category: 'threshold',
    defaultValue: 90,
    unit: 'bpm',
    description: 'Never trust raw HR above this value without persistence',
    minValue: 80,
    maxValue: 110,
    step: 5,
    behaviorImpact: 'Higher values allow higher HR readings before triggering reality guard',
  },
  {
    name: 'URG_SBP_ANCHOR_DELTA',
    category: 'threshold',
    defaultValue: 30,
    unit: 'mmHg',
    description: 'Maximum allowed deviation from SBP anchor',
    minValue: 20,
    maxValue: 50,
    step: 5,
    behaviorImpact: 'Larger delta allows more deviation from personal baseline before safety intervention',
  },
  {
    name: 'URG_DBP_ANCHOR_DELTA',
    category: 'threshold',
    defaultValue: 20,
    unit: 'mmHg',
    description: 'Maximum allowed deviation from DBP anchor',
    minValue: 15,
    maxValue: 35,
    step: 5,
    behaviorImpact: 'Larger delta allows more deviation from personal baseline before safety intervention',
  },
  
  // Persistence Parameters
  {
    name: 'PERSISTENCE_THRESHOLD',
    category: 'persistence',
    defaultValue: 3,
    unit: 'scans',
    description: 'Required consecutive confirmations before accepting change',
    minValue: 2,
    maxValue: 5,
    step: 1,
    behaviorImpact: 'Higher values require more scans to confirm physiological changes, reducing false positives but delaying detection',
  },
  {
    name: 'PERSISTENCE_WINDOW_HOURS',
    category: 'persistence',
    defaultValue: 72,
    unit: 'hours',
    description: 'Time window for grouping consecutive scans',
    minValue: 24,
    maxValue: 168,
    step: 24,
    behaviorImpact: 'Longer windows allow more time between scans while still considering them consecutive',
  },
  
  // Guard Strength Parameters
  {
    name: 'URG_ANCHOR_WEIGHT',
    category: 'guard',
    defaultValue: 0.92,
    unit: '%',
    description: 'Anchor weight when URG is triggered',
    minValue: 0.80,
    maxValue: 0.98,
    step: 0.02,
    behaviorImpact: 'Higher values trust the anchor more when extreme values are detected',
  },
  {
    name: 'EDG_ANCHOR_WEIGHT',
    category: 'guard',
    defaultValue: 0.80,
    unit: '%',
    description: 'Anchor weight when Extreme Deviation Guard is triggered',
    minValue: 0.70,
    maxValue: 0.95,
    step: 0.05,
    behaviorImpact: 'Higher values trust the anchor more during extreme deviations',
  },
  {
    name: 'STABLE_ANCHOR_WEIGHT',
    category: 'guard',
    defaultValue: 0.77,
    unit: '%',
    description: 'Default anchor weight during stable conditions',
    minValue: 0.60,
    maxValue: 0.85,
    step: 0.05,
    behaviorImpact: 'Higher values favor anchor over signal even during normal operation',
  },
  
  // Confidence Mapping Parameters
  {
    name: 'SQI_HIGH_THRESHOLD',
    category: 'confidence',
    defaultValue: 0.85,
    unit: '',
    description: 'SQI above this is considered high quality',
    minValue: 0.75,
    maxValue: 0.95,
    step: 0.05,
    behaviorImpact: 'Lower values make it easier to achieve high confidence ratings',
  },
  {
    name: 'SQI_MEDIUM_THRESHOLD',
    category: 'confidence',
    defaultValue: 0.70,
    unit: '',
    description: 'SQI above this is considered medium quality',
    minValue: 0.50,
    maxValue: 0.80,
    step: 0.05,
    behaviorImpact: 'Lower values accept more marginal signals as medium confidence',
  },
  {
    name: 'SQI_FLOOR',
    category: 'confidence',
    defaultValue: 0.35,
    unit: '',
    description: 'SQI below this suppresses output entirely',
    minValue: 0.20,
    maxValue: 0.50,
    step: 0.05,
    behaviorImpact: 'Lower values allow more low-quality signals through; higher values are more conservative',
  },
  {
    name: 'CONFIDENCE_PENALTY_MARGINAL',
    category: 'confidence',
    defaultValue: 0.70,
    unit: '',
    description: 'Confidence multiplier for marginal SQI signals',
    minValue: 0.50,
    maxValue: 0.90,
    step: 0.05,
    behaviorImpact: 'Lower values reduce confidence more aggressively for marginal signals',
  },
];

// Helper function to get parameter definition
export function getParameterDefinition(name: string): CalibrationParameterDefinition | undefined {
  return CALIBRATION_PARAMETERS.find(p => p.name === name);
}

// Helper function to get parameters by category
export function getParametersByCategory(category: CalibrationCategory): CalibrationParameterDefinition[] {
  return CALIBRATION_PARAMETERS.filter(p => p.category === category);
}
