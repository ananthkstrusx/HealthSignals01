/**
 * CGL-Lite: Coefficient Governance Overlay — Type Definitions
 * 
 * All shapes match the DB JSONB structure in acuvital_cgl_config.
 * Zero hard-coded constants — everything loaded from database.
 */

/** Per-category adjustment limit (max absolute delta as fraction, e.g. 0.05 = ±5%) */
export type AdjustmentLimitsMap = Record<string, number>;

/** Per-category confidence threshold (below = skip adjustment) */
export type ConfidenceThresholdsMap = Record<string, number>;

/** Maps metric names to their category for limit/threshold lookup */
export type MetricCategoryMap = Record<string, string>;

/** Region bias corrections loaded from DB */
export type RegionBiasMap = Record<string, Record<string, number>>;

/** Phenotype bias corrections loaded from DB */
export type PhenotypeBiasMap = Record<string, Record<string, number>>;

/** Full CGL configuration loaded from acuvital_cgl_config */
export interface CGLConfig {
  id: string;
  configVersion: string;
  adjustmentLimits: AdjustmentLimitsMap;
  confidenceThresholds: ConfidenceThresholdsMap;
  metricCategoryMap: MetricCategoryMap;
  regionBiases: RegionBiasMap;
  phenotypeBiases: PhenotypeBiasMap;
  /** Optional calibrated mode policy from DB */
  calibratedModePolicy?: { enabled: boolean; config_id?: string };
}

/** A single metric with both raw and adjusted values */
export interface CGLAdjustedMetric {
  raw: number;
  adjusted: number;
  delta: number;
  confidence: number;
  adjustmentApplied: boolean;
  /** Why adjustment was skipped, if applicable */
  skipReason?: string;
}

/** Context passed into the CGL overlay engine */
export interface CGLContext {
  regionKey?: string;
  phenotypeKeys?: string[];
  signalQuality: number;
}

/** Metadata attached to every CGL-processed scan */
export interface CGLMetadata {
  mode: 'uncalibrated_enhanced' | 'uncalibrated_raw' | 'calibrated_passive' | 'calibrated_gated';
  coeffVersion: string;
  configVersion: string;
  adjustmentApplied: boolean;
}

/** Full overlay result for vitals and biomarkers */
export interface CGLOverlayResult {
  vitals: Record<string, CGLAdjustedMetric>;
  biomarkers: Record<string, CGLAdjustedMetric>;
  metadata: CGLMetadata;
}

// ─── CAAE Calibrated Mode Types ─────────────────────────────────────────────

/** Coefficient clamp bounds [min, max] */
export interface CoefficientClamp {
  min: number;
  max: number;
}

/** Per-system dampening caps loaded from DB */
export type SystemDampeningMap = Record<string, number>;

/** Full calibrated coefficient config loaded from acuvital_caae_calibrated_config */
export interface CalibratedCoefficientConfig {
  id: string;
  isActive: boolean;
  configVersion: string;
  coefficientClamp: CoefficientClamp;
  confidenceGate: number;
  outputDeviationEpsilon: number;
  learningRateCal: number;
  syntheticAnchorLambda: number;
  systemDampening: SystemDampeningMap;
  reconciliationEnabled: boolean;
}

/** Result of the reconciliation bridge */
export interface ReconciliationResult {
  originalK: number;
  reconciledK: number;
  correctionRatio: number;
  bounded: boolean;
}
