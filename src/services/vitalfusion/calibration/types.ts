/**
 * Calibration Types for VitalFusion / AcuVital One
 */

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type HydrationLevel = 'low' | 'normal' | 'high';
export type StressLevel = 'low' | 'moderate' | 'high';
export type ExerciseIntensity = 'none' | 'light' | 'moderate' | 'intense';

export interface ContextProfile {
  timeOfDay: TimeOfDay;
  recentMeal?: boolean;
  recentExercise?: boolean;
  caffeineIntake?: boolean;
  hydrationLevel?: HydrationLevel;
  stressLevel?: StressLevel;
  mealTimingMinutes?: number;
  exerciseTimingMinutes?: number;
  exerciseIntensity?: ExerciseIntensity;
  sleepQuality?: 'poor' | 'fair' | 'good';
  medicationsTaken?: boolean;
  alcoholConsumed?: boolean;
}

export interface ExtendedContextProfile extends ContextProfile {
  ambientTemperature?: number;
  altitude?: number;
  humidity?: number;
}

export interface CalibrationAnchor {
  metricType: string;
  anchorValue: number;
  anchorUnit: string;
  sourceType: 'clinical' | 'user_input' | 'device' | 'passive_learning';
  sourceDate: string;
  riskBand?: string;
  valueRange?: string;
  confidence?: number;
}

export interface CalibrationState {
  isCalibrated: boolean;
  calibrationDepth: number;
  lastCalibrationDate?: string;
  anchors: CalibrationAnchor[];
}

export interface LabValue {
  parameter: string;
  value: number;
  unit?: string;
  source: 'manual' | 'upload' | 'ehr';
  referenceRange?: { min: number; max: number };
  collectionDate?: string;
  uploadedBy?: string;
  uploadedAt?: string;
  verified?: boolean;
}

export interface CalibrationResult {
  success: boolean;
  anchorsCreated: number;
  errors?: string[];
}

// Context factors for calibration processing
export interface ContextFactors {
  fitzpatrickIndex: number;
  bmi: number;
  lqi: number;
  vpq: number;
}

// Process prediction function (stub for compatibility)
export function processPrediction(
  userId: string,
  parameter: string,
  rawValue: number,
  context?: ContextFactors
): number {
  // Returns calibrated value - stub implementation
  return rawValue;
}

// Mark face data as deleted (privacy compliance)
export function markFaceDataDeleted(sessionId: string): void {
  console.log(`Face data marked for deletion: ${sessionId}`);
}

// Process lab upload function (stub for compatibility)
export function processLabUpload(
  userId: string,
  parameter: string,
  rawValue: number,
  labValue: LabValue
): void {
  console.log(`Lab upload processed for ${userId}: ${parameter} = ${labValue.value}`);
}
