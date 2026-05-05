/**
 * State Types for Calibration State Machine
 */

export type CalibrationPhase = 
  | 'uncalibrated'
  | 'partial'
  | 'calibrated'
  | 'expired'
  | 'recalibrating';

export type CalibrationEvent =
  | 'ANCHOR_ADDED'
  | 'ANCHOR_REMOVED'
  | 'SCAN_COMPLETE'
  | 'LAB_UPLOADED'
  | 'CALIBRATION_EXPIRED'
  | 'RESET_REQUESTED';

export interface CalibrationStateData {
  phase: CalibrationPhase;
  calibrationDepth: number;
  scanCount: number;
  lastScanDate?: string;
  lastCalibrationDate?: string;
  anchorCount: number;
  categories: {
    vitals: boolean;
    metabolic: boolean;
    electrolytes: boolean;
    renal: boolean;
  };
}

export interface CalibrationTransition {
  from: CalibrationPhase;
  event: CalibrationEvent;
  to: CalibrationPhase;
  condition?: (state: CalibrationStateData) => boolean;
}

export const CALIBRATION_THRESHOLDS = {
  MIN_SCANS_FOR_CALIBRATED: 10,
  MIN_ANCHORS_FOR_PARTIAL: 1,
  MIN_ANCHORS_FOR_CALIBRATED: 5,
  CALIBRATION_EXPIRY_DAYS: 90,
  CV_THRESHOLD: 0.12,
} as const;

// Legacy enum compatibility - using different name to avoid conflict with types.ts
export enum CalibrationStateEnum {
  Uncalibrated = 'uncalibrated',
  BaselineEstablished = 'baseline_established',
  PersonalizationInProgress = 'personalization_in_progress',
  Calibrated = 'calibrated'
}

// Alias for backward compatibility
export const CalibrationState = CalibrationStateEnum;
export type CalibrationStateType = CalibrationStateEnum;

export enum CalibrationConfidenceLevel {
  Low = 'low',
  Medium = 'medium',
  High = 'high'
}

// Personalization parameters for each metric
export interface PersonalizationParams {
  alpha: number;
  beta: number;
  gamma: number;
  alphaLocked?: boolean;
  betaLocked?: boolean;
  gammaLocked?: boolean;
  lastUpdated?: string;
  metric?: string;
  median?: number;
  variability?: number;
  qualityScore?: number;
  timeOfDayBucket?: string;
  deviceSignature?: string;
  scanIds?: string[];
  timestamp?: string;
}

// User calibration profile for hook compatibility
export interface UserCalibrationProfile {
  userId: string;
  deviceSignature: string;
  currentState: CalibrationStateEnum;
  confidenceLevel: CalibrationConfidenceLevel;
  eligibleScans: number;
  blendingWeight: number;
  baselines: Record<string, number>;
  lastUpdated: string;
  lastCalibrationAt?: string;
  // Personalization parameters per metric
  personalization: Record<string, PersonalizationParams>;
}

// Calibrated output interface
export interface CalibratedOutput {
  parameter: string;
  rawValue: number;
  globalEstimate: number;
  personalizedEstimate: number;
  finalValue: number;
  blendingWeight: number;
  calibrationState: CalibrationStateEnum;
  confidenceLevel: CalibrationConfidenceLevel;
  isPersonalized: boolean;
  displayLabel: string;
  displayMessage: string;
  timestamp: string;
}

// Scan quality assessment
export interface ScanQualityAssessment {
  scanId: string;
  eligible: boolean;
  signalQuality: number;
  temporalStability: number;
  roiStability: number;
  rejectionReasons: string[];
  timestamp: string;
}

// Calibration audit entry
export interface CalibrationAuditEntry {
  id: string;
  userId: string;
  eventType: 'scan_accepted' | 'scan_rejected' | 'baseline_updated' | 'reset';
  details: Record<string, unknown>;
  timestamp: string;
}
