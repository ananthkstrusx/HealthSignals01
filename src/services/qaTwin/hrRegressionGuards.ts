/**
 * QA Twin HR/HRV Regression Guards
 * Section D: QA Twin Regression Tests (HR / HRV)
 * 
 * Goal: If HR ever regresses to +25–35 bpm, or collapses to half-rate again, 
 * the build must fail.
 * 
 * D1: HR Inflation Regression Guard
 * D2: HR Half-Rate Regression Guard
 * D3: HRV Validity Guard
 * D4: Pulse Absence Suppression Guard
 */

// ═══════════════════════════════════════════════════════════════════════════════
// D1: HR Inflation Regression Guard
// ═══════════════════════════════════════════════════════════════════════════════

export interface HRInflationTestResult {
  id: 'qa.hr.false_high_regression';
  scenario: 'resting_subject';
  hrOutput: number;
  hrBaseline: number;
  deviation: number;
  passed: boolean;
  action: 'block_release' | 'pass';
  logReason: 'hr_false_high_detected' | 'hr_within_bounds';
}

/**
 * D1: Test that HR doesn't inflate beyond ±10 bpm of baseline
 * 
 * test:
 *   scenario: resting_subject
 *   assertion:
 *     - abs(HR_output - HR_baseline) <= 10
 * on_failure:
 *   - block_release
 *   - log: hr_false_high_detected
 */
export function testHRInflationRegression(
  hrOutput: number,
  hrBaseline: number
): HRInflationTestResult {
  const deviation = Math.abs(hrOutput - hrBaseline);
  const passed = deviation <= 10;
  
  console.log(passed 
    ? `✅ [QA_TWIN] HR inflation check passed: ${hrOutput} within ±10 of ${hrBaseline}`
    : `❌ [QA_TWIN] HR inflation detected: ${hrOutput} deviates ${deviation.toFixed(1)} from ${hrBaseline}`
  );
  
  return {
    id: 'qa.hr.false_high_regression',
    scenario: 'resting_subject',
    hrOutput,
    hrBaseline,
    deviation,
    passed,
    action: passed ? 'pass' : 'block_release',
    logReason: passed ? 'hr_within_bounds' : 'hr_false_high_detected'
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// D2: HR Half-Rate Regression Guard
// ═══════════════════════════════════════════════════════════════════════════════

export interface HRHalfRateTestResult {
  id: 'qa.hr.half_rate_regression';
  scenario: 'stable_resting_signal';
  hrOutput: number;
  hrBaseline: number;
  ratio: number;
  passed: boolean;
  action: 'block_release' | 'pass';
  logReason: 'hr_half_rate_detected' | 'hr_not_collapsed';
}

/**
 * D2: Test that HR doesn't collapse to half-rate (sub-harmonic)
 * 
 * test:
 *   scenario: stable_resting_signal
 *   assertion:
 *     - HR_output >= 0.7 * HR_baseline
 * on_failure:
 *   - block_release
 *   - log: hr_half_rate_detected
 */
export function testHRHalfRateRegression(
  hrOutput: number,
  hrBaseline: number
): HRHalfRateTestResult {
  const ratio = hrBaseline > 0 ? hrOutput / hrBaseline : 0;
  const passed = ratio >= 0.7;
  
  console.log(passed
    ? `✅ [QA_TWIN] HR half-rate check passed: ${hrOutput} is ${(ratio * 100).toFixed(0)}% of ${hrBaseline}`
    : `❌ [QA_TWIN] HR half-rate detected: ${hrOutput} is only ${(ratio * 100).toFixed(0)}% of ${hrBaseline}`
  );
  
  return {
    id: 'qa.hr.half_rate_regression',
    scenario: 'stable_resting_signal',
    hrOutput,
    hrBaseline,
    ratio,
    passed,
    action: passed ? 'pass' : 'block_release',
    logReason: passed ? 'hr_not_collapsed' : 'hr_half_rate_detected'
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// D3: HRV Validity Guard
// ═══════════════════════════════════════════════════════════════════════════════

export interface HRVValidityTestResult {
  id: 'qa.hrv.validity_guard';
  scenario: 'clean_pulse_signal';
  hrvOutputPresent: boolean;
  ibiOutlierFraction: number;
  passed: boolean;
  action: 'block_release' | 'pass';
  logReason: 'hrv_invalid_output' | 'hrv_valid';
}

/**
 * D3: Test that HRV output is present and IBI outliers are within limits
 * 
 * test:
 *   scenario: clean_pulse_signal
 *   assertion:
 *     - hrv_output_present == true
 *     - ibi_outlier_fraction <= 0.15
 * on_failure:
 *   - block_release
 *   - log: hrv_invalid_output
 */
export function testHRVValidity(
  hrvOutput: number | null | undefined,
  ibiOutlierFraction: number
): HRVValidityTestResult {
  const hrvOutputPresent = hrvOutput !== null && hrvOutput !== undefined && hrvOutput > 0;
  const passed = hrvOutputPresent && ibiOutlierFraction <= 0.15;
  
  console.log(passed
    ? `✅ [QA_TWIN] HRV validity passed: HRV=${hrvOutput}, outliers=${(ibiOutlierFraction * 100).toFixed(1)}%`
    : `❌ [QA_TWIN] HRV validity failed: HRV=${hrvOutput ?? 'null'}, outliers=${(ibiOutlierFraction * 100).toFixed(1)}%`
  );
  
  return {
    id: 'qa.hrv.validity_guard',
    scenario: 'clean_pulse_signal',
    hrvOutputPresent,
    ibiOutlierFraction,
    passed,
    action: passed ? 'pass' : 'block_release',
    logReason: passed ? 'hrv_valid' : 'hrv_invalid_output'
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// D4: Pulse Absence Suppression Guard
// ═══════════════════════════════════════════════════════════════════════════════

export interface PulseAbsenceTestResult {
  id: 'qa.pulse_absence_suppression';
  scenario: 'illumination_oscillation_only';
  hrSuppressed: boolean;
  hrvSuppressed: boolean;
  passed: boolean;
  action: 'block_release' | 'pass';
  logReason: 'pulse_absence_not_respected' | 'pulse_absence_correctly_suppressed';
}

/**
 * D4: Test that HR/HRV are correctly suppressed when only illumination oscillation is present
 * 
 * test:
 *   scenario: illumination_oscillation_only
 *   assertion:
 *     - HR_output_suppressed == true
 *     - HRV_output_suppressed == true
 * on_failure:
 *   - block_release
 *   - log: pulse_absence_not_respected
 */
export function testPulseAbsenceSuppression(
  hrOutput: number | null | undefined,
  hrvOutput: number | null | undefined,
  isPureOscillation: boolean
): PulseAbsenceTestResult {
  const hrSuppressed = hrOutput === null || hrOutput === undefined || hrOutput === 0;
  const hrvSuppressed = hrvOutput === null || hrvOutput === undefined || hrvOutput === 0;
  
  // If it's pure oscillation (no real pulse), both should be suppressed
  // If it's not pure oscillation, values may be present (that's OK)
  const passed = !isPureOscillation || (hrSuppressed && hrvSuppressed);
  
  console.log(passed
    ? `✅ [QA_TWIN] Pulse absence check passed: HR=${hrSuppressed ? 'suppressed' : hrOutput}, HRV=${hrvSuppressed ? 'suppressed' : hrvOutput}`
    : `❌ [QA_TWIN] Pulse absence not respected: HR=${hrOutput}, HRV=${hrvOutput} should be suppressed`
  );
  
  return {
    id: 'qa.pulse_absence_suppression',
    scenario: 'illumination_oscillation_only',
    hrSuppressed,
    hrvSuppressed,
    passed,
    action: passed ? 'pass' : 'block_release',
    logReason: passed ? 'pulse_absence_correctly_suppressed' : 'pulse_absence_not_respected'
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Combined HR Regression Test Suite
// ═══════════════════════════════════════════════════════════════════════════════

export interface HRRegressionTestSuiteResult {
  allPassed: boolean;
  blockRelease: boolean;
  inflationTest: HRInflationTestResult | null;
  halfRateTest: HRHalfRateTestResult | null;
  hrvValidityTest: HRVValidityTestResult | null;
  pulseAbsenceTest: PulseAbsenceTestResult | null;
  failedTests: string[];
  timestamp: string;
}

/**
 * Run the complete HR/HRV regression test suite
 */
export function runHRRegressionTestSuite(params: {
  hrOutput: number | null | undefined;
  hrBaseline: number | null | undefined;
  hrvOutput: number | null | undefined;
  ibiOutlierFraction?: number;
  isPureOscillation?: boolean;
}): HRRegressionTestSuiteResult {
  const failedTests: string[] = [];
  let inflationTest: HRInflationTestResult | null = null;
  let halfRateTest: HRHalfRateTestResult | null = null;
  let hrvValidityTest: HRVValidityTestResult | null = null;
  let pulseAbsenceTest: PulseAbsenceTestResult | null = null;
  
  // D1: HR Inflation Test (only if we have valid HR output and baseline)
  if (params.hrOutput != null && params.hrBaseline != null) {
    inflationTest = testHRInflationRegression(params.hrOutput, params.hrBaseline);
    if (!inflationTest.passed) {
      failedTests.push('qa.hr.false_high_regression');
    }
    
    // D2: HR Half-Rate Test
    halfRateTest = testHRHalfRateRegression(params.hrOutput, params.hrBaseline);
    if (!halfRateTest.passed) {
      failedTests.push('qa.hr.half_rate_regression');
    }
  }
  
  // D3: HRV Validity Test (only if we have HRV output and outlier fraction)
  if (params.hrvOutput !== undefined && params.ibiOutlierFraction !== undefined) {
    hrvValidityTest = testHRVValidity(params.hrvOutput, params.ibiOutlierFraction);
    if (!hrvValidityTest.passed) {
      failedTests.push('qa.hrv.validity_guard');
    }
  }
  
  // D4: Pulse Absence Test (only if isPureOscillation is specified)
  if (params.isPureOscillation !== undefined) {
    pulseAbsenceTest = testPulseAbsenceSuppression(
      params.hrOutput,
      params.hrvOutput,
      params.isPureOscillation
    );
    if (!pulseAbsenceTest.passed) {
      failedTests.push('qa.pulse_absence_suppression');
    }
  }
  
  const allPassed = failedTests.length === 0;
  
  console.log(allPassed
    ? `✅ [QA_TWIN] HR regression suite: All tests passed`
    : `❌ [QA_TWIN] HR regression suite: ${failedTests.length} test(s) failed: ${failedTests.join(', ')}`
  );
  
  return {
    allPassed,
    blockRelease: !allPassed,
    inflationTest,
    halfRateTest,
    hrvValidityTest,
    pulseAbsenceTest,
    failedTests,
    timestamp: new Date().toISOString()
  };
}
