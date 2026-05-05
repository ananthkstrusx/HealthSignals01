/**
 * SpectraSense 2.0 - Main Export Module
 * 
 * Unified governance framework for biomarker estimation with:
 * - Three-tier output strategy
 * - Sealed proprietary estimation functions (PEFs)
 * - Diabetic-aware validity windows (6 months default, 24h for diabetic glucose)
 * - Timestamp enforcement
 * - Fail-safe suppression
 */

// Type definitions and registry
export * from './pefRegistry';

// Baseline validity governance
export {
  VALIDITY_WINDOWS,
  RECALIBRATION_ADVISORY_DAYS,
  STALE_MULTIPLIER,
  checkDiabeticStatus,
  getValidityWindow,
  getDaysSinceBaseline,
  getOutputTier,
  getBaselineStatus,
  isWithinValidityWindow,
  buildBaselineMetadata,
  logBaselineDecision,
} from './baselineGovernor';

// Risk stratification (Tier 3)
export {
  stratifySodiumRisk,
  stratifyPotassiumRisk,
  stratifyGlucoseRisk,
  stratifyHbA1cRisk,
  stratifyCreatinineRisk,
  stratifyHemoglobinRisk,
  stratifyCholesterolRisk,
  stratifyParameterRisk,
  type RiskStratificationResult,
} from './riskStratificationEngine';

// Timestamp enforcement
export {
  formatDateForDisplay,
  formatDateTimeForDisplay,
  formatRelativeTime,
  enforceTimestamp,
  getDisplayTimestamp,
  getTimestampDisplay,
  hasValidTimestamp,
  getDaysSince,
  type TimestampedValue,
  type TimestampDisplay,
} from './timestampEnforcer';

// Fail-safe controller
export {
  handleFailSafe,
  getFailSafeGuidance,
  checkFailSafeConditions,
  shouldUseFailSafe,
  logFailSafeEvent,
} from './failSafeController';

// PEFs (Proprietary Estimation Functions)
export * from './pef/vitalsPEF';
export * from './pef/metabolicPEF';
export * from './pef/electrolytePEF';
export * from './pef/renalPEF';

// Lab Governance (v1.1.0) - Unified Baseline and Risk Unification
// Note: Selectively export to avoid conflicts with pefRegistry
export {
  applyLabGovernance,
  applyAllLabGovernance,
  isLabGovernedParameter,
  getGovernanceSummary,
  LAB_GOVERNANCE_VERSION,
  SYSTEM_LAW,
  // Types (use LabGovernance prefix to avoid conflicts)
  type LabAnchoredParameter,
  type LabGovernanceResult,
  type UnifiedLabContext,
  type RPPGSignals,
  type LabBaselineState,
  type LabRiskLevel,
  // Governor exports
  resolveLabBaseline,
  activateRiskEngine,
  governDisplay,
  applyFailSafe,
  getParameterDisplayName,
  getParameterUnit,
  getParameterNormalRange,
  formatLabValue,
  getRiskLevelColor,
  getRiskLevelLabel,
  getFailSafeDisplayMessage,
} from './labGovernance';

/**
 * SpectraSense 2.0 Version
 */
export const SPECTRASENSE_VERSION = '2.0.0';

/**
 * Governance rules summary
 */
export const GOVERNANCE_RULES = {
  validityWindows: {
    default: 180, // 6 months for all parameters
    diabeticGlucose: 1, // 24 hours for diabetic glucose only
  },
  advisoryThreshold: 30, // Days after which to show recalibration hint
  staleMultiplier: 2, // Stale after 2x validity window
  tiers: {
    1: 'Fresh baseline - full numeric output',
    1.5: 'Valid baseline > 30 days - numeric + advisory',
    2: 'Stale baseline - numeric + warning',
    3: 'No baseline - risk band only',
  },
};
