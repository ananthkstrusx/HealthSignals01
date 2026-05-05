/**
 * Universal Consistency Gating Types
 * Ensures all vitals and biomarker outputs reflect true physiological state
 */

export type DynamicsClass = 'fast' | 'medium' | 'slow';

export type ConsistencyLevel = 'consistent' | 'mild_inconsistency' | 'major_inconsistency' | 'condition_variant';

export type GatingAction = 'accepted' | 'smoothed' | 'withheld' | 'passthrough';

export interface ParameterDynamicsConfig {
  dynamicsClass: DynamicsClass;
  toleranceBand: { absolute?: number; percentage?: number };
  minConsistentScans: number;
  maxAllowedDeviation: number; // % for major inconsistency detection
  unit?: string;
}

export interface ScanConditions {
  timestamp: string;
  deviceId?: string;
  lightingScore: number;      // 0-100
  motionScore: number;        // 0-100 (higher = more stable)
  facialFraming: number;      // 0-100
  isAtRest: boolean;
  snr: number;                // Signal-to-noise ratio
  cameraType?: string;
}

export interface ParameterGateResult {
  originalValue: number;
  gatedValue: number | null;  // null = withheld
  deviation: number;          // % deviation from baseline/median
  withinTolerance: boolean;
  action: GatingAction;
  dynamicsClass: DynamicsClass;
  reason?: string;
}

export interface ConsistencyGateResult {
  isConsistent: boolean;
  consistencyLevel: ConsistencyLevel;
  gatedValues: Record<string, number | null>;
  confidenceAdjustment: number;  // multiplier (0.5 - 1.2)
  parameterFlags: Record<string, ParameterGateResult>;
  robustAggregate?: Record<string, number>;
  userMessage: string;
  clinicianNote?: string;
  rescanRecommended: boolean;
  rescanReason?: string;
  shortIntervalDetected: boolean;
  comparableScansCount: number;
  gatingTimestamp: string;
}

export interface ConfidenceHistory {
  scanId: string;
  timestamp: string;
  baseConfidence: number;
  gatedConfidence: number;
  consistencyLevel: ConsistencyLevel;
}

export interface StoredScanRecord {
  id: string;
  timestamp: string;
  values: Record<string, number>;
  conditions: ScanConditions;
  consistencyResult?: ConsistencyGateResult;
}

// User-facing messages (non-alarming, regulatory-safe)
export const CONSISTENCY_MESSAGES = {
  consistent: 'Results confirmed consistent with recent measurements.',
  mild_inconsistency: 'When scans are taken close together, your body hasn\'t changed — so we check that results agree before accepting them.',
  major_inconsistency: 'Scan conditions may have affected accuracy. We recommend a re-scan under improved lighting and positioning.',
  condition_variant: 'Scan conditions differed from recent measurements. Results shown independently.',
  no_comparison: 'First scan in this session. Results will be validated with subsequent measurements.'
} as const;

// Regulatory-safe framing for clinician notes
export const REGULATORY_NOTE = 
  'Short-interval consistency checks ensure outputs reflect true physiological state rather than measurement variability, particularly when scans are taken within minutes of each other.';
