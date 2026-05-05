/**
 * Calibration Provenance Types
 * Tracks which data sources contributed to VitalFusion AI calibration
 * 
 * SECURITY: Provenance tracking data is restricted to super_user role only
 * Regular users receive calibrated outputs but cannot view source breakdown
 */

export interface CalibrationSourceContribution {
  /** Source type */
  source: 'lab_baseline' | 'user_calibration' | 'ml_training' | 'device' | 'diagnostic_data';
  
  /** Weight applied to this source in fusion (0-1) */
  weight: number;
  
  /** Whether this source contributed to final calibration */
  applied: boolean;
  
  /** Confidence score of this source's data (0-1) */
  confidence: number;
  
  /** Last update timestamp of this source */
  lastUpdated: string | null;
  
  /** Additional metadata about the source */
  metadata?: {
    sampleCount?: number;
    validationDate?: string;
    category?: string;
  };
}

export interface CalibrationProvenance {
  /** List of all sources that contributed */
  sources: CalibrationSourceContribution[];
  
  /** Overall confidence after fusion */
  totalConfidence: number;
  
  /** Timestamp when calibration was fused */
  fusionTimestamp: string;
  
  /** User ID the calibration belongs to */
  userId: string;
  
  /** Device ID if device calibration was applied */
  deviceId?: string;
  
  /** Summary of what was calibrated */
  calibratedParameters: string[];
}

export interface UnifiedCalibrationAdjustments {
  // Vital adjustments (multipliers, typically 0.8-1.2)
  hr_adjustment: number;
  bp_systolic_adjustment: number;
  bp_diastolic_adjustment: number;
  spo2_adjustment: number;
  rr_adjustment: number;
  temperature_adjustment: number;
  
  // Metabolic adjustments
  glucose_adjustment: number;
  hba1c_adjustment: number;
  hemoglobin_adjustment: number;
  cholesterol_adjustment: number;
  bilirubin_adjustment: number;
  
  // Electrolyte adjustments
  sodium_adjustment: number;
  potassium_adjustment: number;
  chloride_adjustment: number;
  calcium_adjustment: number;
  magnesium_adjustment: number;
  bicarbonate_adjustment: number;
  
  // Renal adjustments
  creatinine_adjustment: number;
  bun_adjustment: number;
  egfr_adjustment: number;
}

export interface CalibrationResult {
  /** Unified adjustments to apply to biomarker outputs */
  adjustments: UnifiedCalibrationAdjustments;
  
  /** User's personal baseline values for anchoring */
  baselines: {
    hr?: number;
    systolic?: number;
    diastolic?: number;
    spo2?: number;
    glucose?: number;
    hba1c?: number;
    hemoglobin?: number;
    cholesterol?: number;
    bilirubin?: number;
    sodium?: number;
    potassium?: number;
    creatinine?: number;
  };
  
  /** Device-specific correction factor */
  deviceFactor: number;
  
  /** Full provenance tracking */
  provenance: CalibrationProvenance;
}

/**
 * Summary weights for each calibration source
 */
export const CALIBRATION_SOURCE_WEIGHTS = {
  lab_baseline: 0.40,      // Highest priority - clinical ground truth
  user_calibration: 0.30,  // User's personal settings
  ml_training: 0.20,       // Synthetic data-derived ML adjustments
  device: 0.10,            // Device-specific corrections
} as const;

/**
 * Default adjustment values (no change)
 */
export const DEFAULT_ADJUSTMENTS: UnifiedCalibrationAdjustments = {
  hr_adjustment: 1.0,
  bp_systolic_adjustment: 1.0,
  bp_diastolic_adjustment: 1.0,
  spo2_adjustment: 1.0,
  rr_adjustment: 1.0,
  temperature_adjustment: 1.0,
  glucose_adjustment: 1.0,
  hba1c_adjustment: 1.0,
  hemoglobin_adjustment: 1.0,
  cholesterol_adjustment: 1.0,
  bilirubin_adjustment: 1.0,
  sodium_adjustment: 1.0,
  potassium_adjustment: 1.0,
  chloride_adjustment: 1.0,
  calcium_adjustment: 1.0,
  magnesium_adjustment: 1.0,
  bicarbonate_adjustment: 1.0,
  creatinine_adjustment: 1.0,
  bun_adjustment: 1.0,
  egfr_adjustment: 1.0,
};
