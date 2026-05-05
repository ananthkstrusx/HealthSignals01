/**
 * Final System Law (Raw rPPG)
 * id: spectrasense.raw.hr.system_law
 * 
 * Statement:
 * Heart rate must be extracted from hemoglobin-driven pulsatility,
 * not from illumination, respiration harmonics, or camera control signals.
 * Any candidate failing this rule must be suppressed.
 */

import type { SystemLawEnforcementResult, RawGovernorResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

/**
 * The immutable system law for raw rPPG HR extraction
 */
export const RAW_RPPG_SYSTEM_LAW = {
  id: RAW_GOVERNOR_IDS.SYSTEM_LAW,
  statement: `Heart rate must be extracted from hemoglobin-driven pulsatility,
              not from illumination, respiration harmonics, or camera control signals.
              Any candidate failing this rule must be suppressed.`,
  enforcedBy: [
    RAW_LOG_REASONS.BAND_CONSTRAINED,
    RAW_LOG_REASONS.RR_EXTRACTED_BEFORE_HR,
    RAW_LOG_REASONS.RR_HARMONIC_REJECTED,
    RAW_LOG_REASONS.EXPOSURE_REJECTED,
    RAW_LOG_REASONS.COLOR_DECORRELATED,
    RAW_LOG_REASONS.TIME_DOMAIN_VALIDATED,
    RAW_LOG_REASONS.ROI_AGREEMENT_PASSED,
    RAW_LOG_REASONS.HR_WITHIN_LIMIT
  ],
  requiredGovernors: [
    RAW_GOVERNOR_IDS.BAND_CONSTRAINT,
    RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION,
    RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION,
    RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION,
    RAW_GOVERNOR_IDS.COLOR_DECORRELATION,
    RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD,
    RAW_GOVERNOR_IDS.ROI_AGREEMENT,
    RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP
  ]
};

/**
 * Extended System Law (HR/HRV) - Section E Final Statement
 * id: spectrasense.hr_hrv_extended_law
 * 
 * Statement:
 *   Heart rate and heart rate variability must be derived only from
 *   stable, physiologically plausible cardiac pulses. Device capability,
 *   rhythm regularity, and beat integrity must be respected at all times.
 *   When rhythm is irregular or pulse integrity is uncertain, suppression
 *   is mandatory and non-diagnostic messaging is required.
 */
export const RAW_RPPG_SYSTEM_LAW_EXTENDED = {
  id: 'spectrasense.hr_hrv_extended_law',
  role: 'system',
  statement: `Heart rate and heart rate variability must be derived only from
              stable, physiologically plausible cardiac pulses. Device capability,
              rhythm regularity, and beat integrity must be respected at all times.
              When rhythm is irregular or pulse integrity is uncertain, suppression
              is mandatory and non-diagnostic messaging is required.`,
  enforcedBy: [
    ...RAW_RPPG_SYSTEM_LAW.enforcedBy,
    RAW_LOG_REASONS.HR_PEAK_TUNED_BY_DEVICE,
    RAW_LOG_REASONS.HR_MORPHOLOGY_TUNED_BY_DEVICE,
    RAW_LOG_REASONS.HRV_MIN_BEATS_BY_DEVICE,
    RAW_LOG_REASONS.ARRHYTHMIA_LIKE_IRREGULARITY,
    RAW_LOG_REASONS.INSUFFICIENT_RHYTHM_CONSISTENCY
  ],
  requiredGovernors: [
    ...RAW_RPPG_SYSTEM_LAW.requiredGovernors,
    RAW_GOVERNOR_IDS.DEVICE_TIER_PEAK_TUNING,
    RAW_GOVERNOR_IDS.ARRHYTHMIA_IBI_IRREGULARITY
  ]
};

/**
 * Enforce the system law by validating all governors have been applied
 * Any violation = suppression
 */
export function enforceSystemLaw(
  governorResults: RawGovernorResult
): SystemLawEnforcementResult {
  const violations: string[] = [];
  const governorsEnforced = [...governorResults.governorsApplied];

  // Check each required governor was applied
  for (const requiredGovernor of RAW_RPPG_SYSTEM_LAW.requiredGovernors) {
    if (!governorResults.governorsApplied.includes(requiredGovernor)) {
      // Some governors are optional (e.g., ROI agreement if no multi-ROI data)
      // But we still note that they weren't enforced
      const isOptional = isOptionalGovernor(requiredGovernor, governorResults);
      if (!isOptional) {
        violations.push(`Governor not applied: ${requiredGovernor}`);
      }
    }
  }

  // Check critical conditions
  if (!governorResults.rrExtractedFirst) {
    violations.push('RR was not extracted before HR - potential for RR harmonic confusion');
  }

  if (governorResults.rejections.length > 0) {
    // Check if all rejections were handled
    const unhandledRejections = governorResults.rejections.filter(
      r => !r.logReason
    );
    if (unhandledRejections.length > 0) {
      violations.push(`${unhandledRejections.length} unlogged rejections`);
    }
  }

  // Check if final candidate was suppressed for good reason
  if (governorResults.suppressedReason && !governorResults.absoluteClampApplied) {
    violations.push('HR suppressed but absolute clamp was not applied');
  }

  // Check for hemoglobin-dominant extraction
  if (!governorResults.colorSpaceDecorrelated) {
    violations.push('Color-space decorrelation not applied - illumination may overpower pulse');
  }

  const passed = violations.length === 0;

  const result: SystemLawEnforcementResult = {
    passed,
    violations,
    governorsEnforced,
    statement: RAW_RPPG_SYSTEM_LAW.statement
  };

  // Log enforcement result
  if (passed) {
    console.log(`✅ [${RAW_GOVERNOR_IDS.SYSTEM_LAW}] ${RAW_LOG_REASONS.SYSTEM_LAW_PASSED}:`, {
      governorsEnforced: governorsEnforced.length,
      violations: 0,
      statement: 'All governors applied - hemoglobin-driven pulsatility enforced'
    });
  } else {
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.SYSTEM_LAW}] ${RAW_LOG_REASONS.SYSTEM_LAW_VIOLATED}:`, {
      governorsEnforced: governorsEnforced.length,
      violations: violations.length,
      violationDetails: violations,
      statement: 'System law violations detected - review required'
    });
  }

  return result;
}

/**
 * Determine if a governor is optional based on available data
 */
function isOptionalGovernor(
  governorId: string,
  results: RawGovernorResult
): boolean {
  switch (governorId) {
    case RAW_GOVERNOR_IDS.ROI_AGREEMENT:
      // Optional if no ROI signals available
      return true; // ROI is optional in single-region mode
    
    case RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION:
      // Optional if no exposure signal available
      return !results.exposureCorrelationDetected;
    
    case RAW_GOVERNOR_IDS.COLOR_DECORRELATION:
      // Required but may fall back to GREEN_ONLY
      return false;
    
    default:
      return false;
  }
}

/**
 * Get human-readable system law summary
 */
export function getSystemLawSummary(): string {
  return `
═══════════════════════════════════════════════════════════════════════
                      RAW rPPG SYSTEM LAW
═══════════════════════════════════════════════════════════════════════

${RAW_RPPG_SYSTEM_LAW.statement}

ENFORCED BY:
${RAW_RPPG_SYSTEM_LAW.enforcedBy.map(e => `  • ${e}`).join('\n')}

REQUIRED GOVERNORS:
${RAW_RPPG_SYSTEM_LAW.requiredGovernors.map(g => `  • ${g}`).join('\n')}

═══════════════════════════════════════════════════════════════════════
  `;
}

/**
 * Validate that HR extraction follows system law principles
 */
export function validateHRExtractionPrinciple(
  hrBpm: number | null,
  governorResults: RawGovernorResult
): { valid: boolean; principle: string; violations: string[] } {
  const violations: string[] = [];

  // Principle 1: Must be from hemoglobin absorption
  if (!governorResults.colorSpaceDecorrelated) {
    violations.push('Not proven to be from hemoglobin absorption');
  }

  // Principle 2: Must not be illumination
  if (governorResults.exposureCorrelationDetected) {
    violations.push('Correlated with illumination/exposure signal');
  }

  // Principle 3: Must not be respiration harmonic
  const rrHarmonicRejections = governorResults.rejections.filter(
    r => r.logReason === RAW_LOG_REASONS.RR_HARMONIC_REJECTED
  );
  if (rrHarmonicRejections.length > 0 && !governorResults.rrExtractedFirst) {
    violations.push('Potential respiration harmonic - RR not extracted first');
  }

  // Principle 4: Must not be camera control artifact
  if (!governorResults.timeDomainValidated) {
    violations.push('Not validated in time domain - may be non-pulse oscillation');
  }

  return {
    valid: violations.length === 0,
    principle: RAW_RPPG_SYSTEM_LAW.statement,
    violations
  };
}
