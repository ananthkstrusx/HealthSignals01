/**
 * VitalFusion AI - Truth-Only Mode Type Definitions
 * Ground-Truth or Silence enforcement
 * 
 * Core Principle: NO PROOF → NO VALUE
 */

export type ProofStatus = 'proven' | 'undefined';

export type MotionLevel = 'low' | 'medium' | 'high' | 'unknown';

export interface ProofOfMeasurement {
  hasRawSignal: boolean;
  sqiValid: boolean;
  motionLow: boolean;
  measurementWindowSeconds: number;
  minimumWindowSeconds: number;
  confidence: number;
  confidenceThreshold: number;
  measurementInCurrentWindow: boolean;
}

export interface TruthOnlyValue<T> {
  status: ProofStatus;
  value: T | null;
  proof: ProofOfMeasurement | null;
  displayText: string;
  timestamp: string;
  failedConditions?: string[];
}

export interface TruthOnlyVitals {
  hr: TruthOnlyValue<number>;
  hrv: TruthOnlyValue<number>;
  spo2: TruthOnlyValue<number>;
  hydration: TruthOnlyValue<number>;
}

// UNDEFINED display text (per specification)
export const UNDEFINED_DISPLAY_TEXT = "Unavailable — measurement not confirmed";

// SYSTOLIC UPSTROKE LOCK: Unstable HR display text (v7.2.0)
export const HR_UNSTABLE_DISPLAY_TEXT = "Cannot be estimated at this time. Try again!";

// Proof input interfaces
export interface HRProofInput {
  hasRawSignal: boolean;
  sqiValid: boolean;
  motionLevel: MotionLevel;
  measurementWindowSeconds: number;
  confidence: number;
  measurementTimestamp: number;
  currentWindowStart: number;
  medianHR: number | null;
  rrIntervalDerived: boolean;
}

export interface SpO2ProofInput {
  hasRawSignal: boolean;
  sqiValid: boolean;
  motionLevel: MotionLevel;
  measurementWindowSeconds: number;
  confidence: number;
  measurementTimestamp: number;
  currentWindowStart: number;
  spo2Value: number | null;
  hasValidRedIRChannels: boolean;
  physiologicalRatioBoundsValid: boolean;
}

export interface HRVProofInput {
  hasRawSignal: boolean;
  sqiValid: boolean;
  motionLevel: MotionLevel;
  measurementWindowSeconds: number;
  confidence: number;
  measurementTimestamp: number;
  currentWindowStart: number;
  hrvValue: number | null;
  hrIsProven: boolean;
  cleanRRIntervalCount: number;
  unitsValidated: boolean;
  outliersRemoved: boolean;
}

export interface HydrationProofInput {
  hrProven: boolean;
  spo2Proven: boolean;
  hrvProven: boolean;
  hydrationValue: number | null;
}

// Stateless measurement window (Section G)
export interface StatelessMeasurementWindow {
  windowId: string;
  startTimestamp: number;
  endTimestamp: number;
  rawSignal: number[];
  sqiScore: number;
  motionLevel: MotionLevel;
}

// Success criteria thresholds
export const TRUTH_ONLY_THRESHOLDS = {
  HR_MIN_WINDOW_SECONDS: 30,
  HRV_MIN_WINDOW_SECONDS: 60,
  SPO2_MIN_WINDOW_SECONDS: 30,
  CONFIDENCE_THRESHOLD: 0.8,
  MIN_CLEAN_RR_INTERVALS: 60,
} as const;
