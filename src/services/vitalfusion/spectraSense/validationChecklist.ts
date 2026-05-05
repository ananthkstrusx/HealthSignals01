/**
 * STEP 7: Final Validation Checklist
 * 
 * Runtime validation service to ensure all VitalFusion AI rules are enforced.
 * This checklist must pass before any scan result is persisted or displayed.
 */

import { secureLog } from '@/utils/secureLogger';
import { OutputTier, CalibrationSource } from './pefRegistry';

// ═══════════════════════════════════════════════════════════════════════════
// VALIDATION RESULT TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface ValidationCheck {
  name: string;
  passed: boolean;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationReport {
  passed: boolean;
  checks: ValidationCheck[];
  summary: string;
  timestamp: string;
}

export interface ScanResultForValidation {
  value: number | null;
  tier: OutputTier;
  source: CalibrationSource;
  baseline_reference_id?: string;
  baseline_value?: number | null;
  baseline_measured_at?: string | null;
  validity_state?: 'VALID' | 'STALE' | 'MISSING';
  measured_at?: string;
  model_version?: string;
  confidence?: number;
  append_only?: boolean;
  static_disclaimer?: string;
  consistency_gate_passed?: boolean;
  hasLabBaseline?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// STEP 7 VALIDATION CHECKLIST
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Validate that a scan result complies with all Step 7 rules
 * 
 * ✔ No numeric value without baseline
 * ✔ No AI without baseline validity
 * ✔ No stale baseline enhancement
 * ✔ No population substitution
 * ✔ No overwritten historical data
 * ✔ All values timestamped
 * ✔ Hover text replaces disclaimers
 * ✔ Consistency gate enforced
 */
export function validateStep7Compliance(result: ScanResultForValidation): ValidationReport {
  const checks: ValidationCheck[] = [];
  const timestamp = new Date().toISOString();
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 1: No numeric value without baseline
  // ═══════════════════════════════════════════════════════════════════════
  const hasNumericValue = result.value !== null && result.value !== undefined;
  const hasBaseline = !!result.baseline_reference_id || !!result.hasLabBaseline;
  const noValueWithoutBaseline = !hasNumericValue || hasBaseline;
  
  checks.push({
    name: 'noValueWithoutBaseline',
    passed: noValueWithoutBaseline,
    message: noValueWithoutBaseline 
      ? 'Numeric values have baseline references' 
      : 'VIOLATION: Numeric value displayed without baseline',
    severity: noValueWithoutBaseline ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 2: No AI without baseline validity
  // ═══════════════════════════════════════════════════════════════════════
  const isTier1Enhanced = result.tier === 1 || result.tier === 1.5;
  const hasValidBaseline = result.validity_state === 'VALID';
  const noAIWithoutValidity = !isTier1Enhanced || hasValidBaseline;
  
  checks.push({
    name: 'noAIWithoutBaselineValidity',
    passed: noAIWithoutValidity,
    message: noAIWithoutValidity
      ? 'AI enhancement only with valid baselines'
      : 'VIOLATION: AI enhancement attempted without valid baseline',
    severity: noAIWithoutValidity ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 3: No stale baseline enhancement
  // ═══════════════════════════════════════════════════════════════════════
  const isStaleBaseline = result.validity_state === 'STALE';
  const valueMatchesBaseline = result.value === result.baseline_value;
  const noStaleEnhancement = !isStaleBaseline || valueMatchesBaseline || !hasNumericValue;
  
  checks.push({
    name: 'noStaleBaselineEnhancement',
    passed: noStaleEnhancement,
    message: noStaleEnhancement
      ? 'Stale baselines show unenhanced values'
      : 'VIOLATION: Enhanced value shown for stale baseline',
    severity: noStaleEnhancement ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 4: No population substitution
  // ═══════════════════════════════════════════════════════════════════════
  const sourceStr = String(result.source || '');
  const isPopulationFallback = sourceStr.includes('POPULATION') || sourceStr.includes('DEFAULT');
  const noPopulationSubstitution = !isPopulationFallback || !hasNumericValue;
  
  checks.push({
    name: 'noPopulationSubstitution',
    passed: noPopulationSubstitution,
    message: noPopulationSubstitution
      ? 'No population default substitution for numeric values'
      : 'VIOLATION: Population default used as numeric value',
    severity: noPopulationSubstitution ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 5: No overwritten historical data (append-only)
  // ═══════════════════════════════════════════════════════════════════════
  const isAppendOnly = result.append_only !== false;
  
  checks.push({
    name: 'noOverwrittenHistory',
    passed: isAppendOnly,
    message: isAppendOnly
      ? 'Append-only storage enforced'
      : 'WARNING: Historical data may have been overwritten',
    severity: isAppendOnly ? 'info' : 'warning',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 6: All values timestamped
  // ═══════════════════════════════════════════════════════════════════════
  const hasMeasuredAt = !!result.measured_at;
  const hasBaselineDate = !!result.baseline_measured_at || !hasBaseline;
  const allTimestamped = hasMeasuredAt && hasBaselineDate;
  
  checks.push({
    name: 'allTimestamped',
    passed: allTimestamped,
    message: allTimestamped
      ? 'All values have timestamps'
      : 'VIOLATION: Missing timestamps on values',
    severity: allTimestamped ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 7: Hover text replaces disclaimers
  // ═══════════════════════════════════════════════════════════════════════
  const hasNoStaticDisclaimer = result.static_disclaimer === undefined;
  
  checks.push({
    name: 'hoverTextOnly',
    passed: hasNoStaticDisclaimer,
    message: hasNoStaticDisclaimer
      ? 'Static disclaimers replaced with hover tooltips'
      : 'WARNING: Static disclaimer text still present',
    severity: hasNoStaticDisclaimer ? 'info' : 'warning',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // CHECK 8: Consistency gate enforced
  // ═══════════════════════════════════════════════════════════════════════
  const consistencyPassed = result.consistency_gate_passed !== false;
  
  checks.push({
    name: 'consistencyGateEnforced',
    passed: consistencyPassed,
    message: consistencyPassed
      ? 'Consistency gate (≤5% variation) enforced'
      : 'VIOLATION: Consistency gate failed but value displayed',
    severity: consistencyPassed ? 'info' : 'error',
  });
  
  // ═══════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════════════════
  const passed = checks.every(c => c.passed || c.severity !== 'error');
  const errorCount = checks.filter(c => !c.passed && c.severity === 'error').length;
  const warningCount = checks.filter(c => !c.passed && c.severity === 'warning').length;
  
  const summary = passed
    ? `STEP 7 Validation PASSED (${checks.length} checks, ${warningCount} warnings)`
    : `STEP 7 Validation FAILED (${errorCount} errors, ${warningCount} warnings)`;
  
  const report: ValidationReport = {
    passed,
    checks,
    summary,
    timestamp,
  };
  
  // Log validation result
  if (!passed) {
    secureLog.error('❌ STEP 7 Validation Failed', { report });
  } else if (warningCount > 0) {
    secureLog.log('⚠️ STEP 7 Validation Passed with Warnings', { report });
  } else {
    secureLog.log('✅ STEP 7 Validation Passed', { timestamp });
  }
  
  return report;
}

/**
 * Quick validation check - returns true/false only
 */
export function isStep7Compliant(result: ScanResultForValidation): boolean {
  const report = validateStep7Compliance(result);
  return report.passed;
}

/**
 * Get failed checks from validation
 */
export function getFailedChecks(result: ScanResultForValidation): ValidationCheck[] {
  const report = validateStep7Compliance(result);
  return report.checks.filter(c => !c.passed);
}

/**
 * Log validation summary for debugging
 */
export function logValidationSummary(results: ScanResultForValidation[]): void {
  const validationResults = results.map(r => validateStep7Compliance(r));
  const passedCount = validationResults.filter(r => r.passed).length;
  const failedCount = validationResults.length - passedCount;
  
  secureLog.log('📋 STEP 7 Batch Validation Summary', {
    total: results.length,
    passed: passedCount,
    failed: failedCount,
    timestamp: new Date().toISOString(),
  });
}
