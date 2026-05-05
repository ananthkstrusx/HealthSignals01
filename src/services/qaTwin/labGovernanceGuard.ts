/**
 * Lab Governance Guard for QA Twin
 * Version: 1.0.0
 * 
 * Enforces lab baseline resolution, numeric display, and risk computation
 * for all lab-anchored parameters. Prevents silent failures where Renal or
 * Electrolytes lose values or risk visibility.
 * 
 * SYSTEM LAW:
 * If lab data exists, baseline resolution, numeric display, and risk computation
 * must always occur together. Any regression is a release-blocking failure.
 */

import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';
import type {
  LabAnchoredParameter,
  LabGovernanceResult,
  UnifiedLabContext,
  RPPGSignals,
} from '@/services/vitalfusion/spectraSense/labGovernance/types';

// ============================================
// CONSTANTS
// ============================================

export const LAB_GOVERNANCE_GUARD_VERSION = '1.0.0';

export const GUARD_SYSTEM_LAW = `
If lab data exists, baseline resolution, numeric display, and risk computation
must always occur together. Any regression is a release-blocking failure.
`;

export const ALL_LAB_PARAMETERS: LabAnchoredParameter[] = [
  'HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL',  // Metabolic
  'NA', 'K', 'CL', 'CA', 'MG',               // Electrolytes
  'CREATININE', 'BUN', 'EGFR'                // Renal
];

// ============================================
// SCENARIO TYPES
// ============================================

export interface LabScenario {
  id: string;
  description: string;
  setup: {
    lab_data_present: boolean;
    calibration_state: 'VERIFIED' | 'PENDING' | 'UNVERIFIED' | 'any';
    has_lab_anchors: boolean;
    has_baselines: boolean;
  };
}

export const LAB_SCENARIOS: LabScenario[] = [
  {
    id: 'lab_data_present_scenario',
    description: 'User has valid lab data loaded',
    setup: {
      lab_data_present: true,
      calibration_state: 'any',
      has_lab_anchors: true,
      has_baselines: true,
    },
  },
  {
    id: 'no_lab_data_scenario',
    description: 'User has no lab data',
    setup: {
      lab_data_present: false,
      calibration_state: 'UNVERIFIED',
      has_lab_anchors: false,
      has_baselines: false,
    },
  },
];

// ============================================
// ASSERTION TYPES
// ============================================

export type FailureAction = 'block_release' | 'log';

export interface LabAssertion {
  id: string;
  applies_to: LabAnchoredParameter[] | 'ALL_LAB_ANCHORED';
  when: { scenario?: string; condition?: string };
  must_hold: string[];
  on_failure: FailureAction[];
  log_reason: string;
}

export const LAB_ASSERTIONS: LabAssertion[] = [
  {
    id: 'assert_lab_baseline_resolves',
    applies_to: ALL_LAB_PARAMETERS,
    when: { scenario: 'lab_data_present_scenario' },
    must_hold: ['lab_baseline_resolved == true', 'calibration_state in [VERIFIED, STABLE]'],
    on_failure: ['block_release', 'log'],
    log_reason: 'lab_baseline_not_resolved',
  },
  {
    id: 'assert_numeric_display_visible',
    applies_to: ALL_LAB_PARAMETERS,
    when: { condition: 'lab_baseline_resolved == true' },
    must_hold: ['numeric_value_visible == true'],
    on_failure: ['block_release', 'log'],
    log_reason: 'numeric_value_missing',
  },
  {
    id: 'assert_risk_computed',
    applies_to: ALL_LAB_PARAMETERS,
    when: { condition: 'lab_baseline_resolved == true' },
    must_hold: ['risk_level_computed == true', 'risk_badge_visible == true'],
    on_failure: ['block_release', 'log'],
    log_reason: 'risk_not_computed',
  },
  {
    id: 'assert_no_silent_cards',
    applies_to: 'ALL_LAB_ANCHORED',
    when: {},
    must_hold: ['card_visible == true', 'not (numeric_hidden AND risk_hidden)'],
    on_failure: ['block_release', 'log'],
    log_reason: 'silent_lab_card_detected',
  },
];

// ============================================
// REGRESSION MEMORY TYPES
// ============================================

export interface ParameterState {
  lab_baseline_resolved: boolean;
  numeric_value_visible: boolean;
  risk_level_computed: boolean;
  calibration_state: string;
}

export interface RegressionMemoryEntry {
  id?: string;
  snapshot_type: 'known_good' | 'test_run' | 'deployment';
  governance_version: string;
  parameters: Record<string, ParameterState>;
  summary: {
    total_parameters: number;
    resolved_count: number;
    numeric_visible_count: number;
    risk_computed_count: number;
    silent_cards_count: number;
  };
  created_at?: string;
  created_by?: string;
  run_id?: string;
  notes?: string;
}

export interface RegressionResult {
  regressed: boolean;
  regressions: Array<{
    parameter: string;
    field: string;
    was: boolean;
    now: boolean;
  }>;
}

// ============================================
// ASSERTION RESULT TYPES
// ============================================

export interface AssertionResult {
  id: string;
  parameter: string;
  passed: boolean;
  details: Record<string, unknown>;
  violation?: string;
}

export interface GuardExecutionResult {
  scenarioId: string;
  passed: boolean;
  assertions: AssertionResult[];
  blockRelease: boolean;
  regressionDetected: boolean;
  summary: {
    total_assertions: number;
    passed_assertions: number;
    failed_assertions: number;
    blocked_parameters: string[];
  };
}

// ============================================
// GUARD EXECUTION
// ============================================

/**
 * Execute lab governance guard for a specific scenario
 */
export async function executeLabGovernanceGuard(
  scenario: 'lab_data_present' | 'no_lab_data',
  governanceResults: Map<LabAnchoredParameter, LabGovernanceResult>
): Promise<GuardExecutionResult> {
  secureLog.log(`🛡️ Executing Lab Governance Guard v${LAB_GOVERNANCE_GUARD_VERSION} for scenario: ${scenario}`);
  
  const scenarioId = scenario === 'lab_data_present' 
    ? 'lab_data_present_scenario' 
    : 'no_lab_data_scenario';
  
  const scenarioConfig = LAB_SCENARIOS.find(s => s.id === scenarioId);
  
  const assertionResults: AssertionResult[] = [];
  let blockRelease = false;
  const blockedParameters: string[] = [];
  
  // Process each assertion
  for (const assertion of LAB_ASSERTIONS) {
    // Check if this assertion applies to the current scenario
    if (assertion.when.scenario && assertion.when.scenario !== scenarioId) {
      continue;
    }
    
    // Get parameters to check
    const parametersToCheck = assertion.applies_to === 'ALL_LAB_ANCHORED' 
      ? ALL_LAB_PARAMETERS 
      : assertion.applies_to;
    
    for (const param of parametersToCheck) {
      const govResult = governanceResults.get(param);
      
      if (!govResult && scenarioConfig?.setup.lab_data_present) {
        // Missing governance result is a failure if lab data should be present
        assertionResults.push({
          id: assertion.id,
          parameter: param,
          passed: false,
          details: { reason: 'governance_result_missing' },
          violation: `No governance result for ${param}`,
        });
        
        if (assertion.on_failure.includes('block_release')) {
          blockRelease = true;
          if (!blockedParameters.includes(param)) {
            blockedParameters.push(param);
          }
        }
        continue;
      }
      
      if (!govResult) continue;
      
      // Evaluate assertion conditions
      const result = evaluateAssertion(assertion, param, govResult);
      assertionResults.push(result);
      
      if (!result.passed && assertion.on_failure.includes('block_release')) {
        blockRelease = true;
        if (!blockedParameters.includes(param)) {
          blockedParameters.push(param);
        }
      }
    }
  }
  
  // Check for regression
  const regressionDetected = await checkRegressionAgainstLastKnownGood(governanceResults);
  
  if (regressionDetected.regressed) {
    blockRelease = true;
  }
  
  const passedCount = assertionResults.filter(a => a.passed).length;
  
  secureLog.log(`🛡️ Lab Governance Guard Result:`, {
    scenario: scenarioId,
    passed: !blockRelease,
    total: assertionResults.length,
    passed_count: passedCount,
    failed_count: assertionResults.length - passedCount,
    blocked_parameters: blockedParameters,
    regression_detected: regressionDetected.regressed,
  });
  
  return {
    scenarioId,
    passed: !blockRelease,
    assertions: assertionResults,
    blockRelease,
    regressionDetected: regressionDetected.regressed,
    summary: {
      total_assertions: assertionResults.length,
      passed_assertions: passedCount,
      failed_assertions: assertionResults.length - passedCount,
      blocked_parameters: blockedParameters,
    },
  };
}

/**
 * Evaluate a single assertion against a governance result
 */
function evaluateAssertion(
  assertion: LabAssertion,
  parameter: LabAnchoredParameter,
  govResult: LabGovernanceResult
): AssertionResult {
  const details: Record<string, unknown> = {};
  let passed = true;
  let violation: string | undefined;
  
  // Check condition first (if any)
  if (assertion.when.condition) {
    const conditionMet = evaluateCondition(assertion.when.condition, govResult);
    if (!conditionMet) {
      // Condition not met, assertion passes by skip
      return {
        id: assertion.id,
        parameter,
        passed: true,
        details: { skipped: true, reason: 'condition_not_met' },
      };
    }
  }
  
  // Evaluate each must_hold rule
  for (const rule of assertion.must_hold) {
    const ruleResult = evaluateRule(rule, govResult);
    details[rule] = ruleResult;
    
    if (!ruleResult) {
      passed = false;
      violation = `${parameter}: Rule "${rule}" failed`;
    }
  }
  
  return {
    id: assertion.id,
    parameter,
    passed,
    details,
    violation,
  };
}

/**
 * Evaluate a condition string against governance result
 */
function evaluateCondition(condition: string, govResult: LabGovernanceResult): boolean {
  if (condition === 'lab_baseline_resolved == true') {
    return govResult.baselineState.resolved === true;
  }
  return true;
}

/**
 * Evaluate a rule string against governance result
 */
function evaluateRule(rule: string, govResult: LabGovernanceResult): boolean {
  switch (rule) {
    case 'lab_baseline_resolved == true':
      return govResult.baselineState.resolved === true;
      
    case 'calibration_state in [VERIFIED, STABLE]':
      return ['VERIFIED', 'STABLE'].includes(govResult.baselineState.calibrationState);
      
    case 'numeric_value_visible == true':
      return govResult.numericDisplayAllowed === true;
      
    case 'risk_level_computed == true':
      return govResult.riskLevel !== null;
      
    case 'risk_badge_visible == true':
      return govResult.riskEnabled === true;
      
    case 'card_visible == true':
      return govResult.numericDisplayAllowed || govResult.riskEnabled || govResult.failSafeTriggered;
      
    case 'not (numeric_hidden AND risk_hidden)':
      // Silent card check: at least one of numeric or risk must be visible, or fail-safe must be triggered
      return govResult.numericDisplayAllowed || govResult.riskEnabled || govResult.failSafeTriggered;
      
    default:
      secureLog.warn(`Unknown rule: ${rule}`);
      return true;
  }
}

// ============================================
// REGRESSION MEMORY FUNCTIONS
// ============================================

/**
 * Build regression memory entry from governance results
 */
export function buildRegressionMemoryEntry(
  governanceResults: Map<LabAnchoredParameter, LabGovernanceResult>,
  snapshotType: 'known_good' | 'test_run' | 'deployment' = 'test_run'
): RegressionMemoryEntry {
  const parameters: Record<string, ParameterState> = {};
  let resolvedCount = 0;
  let numericVisibleCount = 0;
  let riskComputedCount = 0;
  let silentCardsCount = 0;
  
  for (const [param, result] of governanceResults) {
    const state: ParameterState = {
      lab_baseline_resolved: result.baselineState.resolved,
      numeric_value_visible: result.numericDisplayAllowed,
      risk_level_computed: result.riskLevel !== null,
      calibration_state: result.baselineState.calibrationState,
    };
    
    parameters[param] = state;
    
    if (state.lab_baseline_resolved) resolvedCount++;
    if (state.numeric_value_visible) numericVisibleCount++;
    if (state.risk_level_computed) riskComputedCount++;
    
    // Check for silent card
    if (!result.numericDisplayAllowed && !result.riskEnabled && !result.failSafeTriggered) {
      silentCardsCount++;
    }
  }
  
  return {
    snapshot_type: snapshotType,
    governance_version: LAB_GOVERNANCE_GUARD_VERSION,
    parameters,
    summary: {
      total_parameters: governanceResults.size,
      resolved_count: resolvedCount,
      numeric_visible_count: numericVisibleCount,
      risk_computed_count: riskComputedCount,
      silent_cards_count: silentCardsCount,
    },
  };
}

/**
 * Compare current state against last known good
 */
export async function checkRegressionAgainstLastKnownGood(
  currentResults: Map<LabAnchoredParameter, LabGovernanceResult>
): Promise<RegressionResult> {
  try {
    // Get last known good snapshot - cast to any to bypass strict type checking for table that may not be in generated types
    const { data: lastKnownGood } = await (supabase
      .from('qa_twin_lab_regression_memory') as any)
      .select('*')
      .eq('snapshot_type', 'known_good')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (!lastKnownGood) {
      // No known good state, cannot detect regression
      return { regressed: false, regressions: [] };
    }
    
    const previousParams = lastKnownGood.parameters as Record<string, ParameterState>;
    const regressions: RegressionResult['regressions'] = [];
    
    for (const [param, currentResult] of currentResults) {
      const prevState = previousParams[param];
      if (!prevState) continue;
      
      // Check for regressions in each tracked field
      if (prevState.lab_baseline_resolved && !currentResult.baselineState.resolved) {
        regressions.push({
          parameter: param,
          field: 'lab_baseline_resolved',
          was: true,
          now: false,
        });
      }
      
      if (prevState.numeric_value_visible && !currentResult.numericDisplayAllowed) {
        regressions.push({
          parameter: param,
          field: 'numeric_value_visible',
          was: true,
          now: false,
        });
      }
      
      if (prevState.risk_level_computed && currentResult.riskLevel === null) {
        regressions.push({
          parameter: param,
          field: 'risk_level_computed',
          was: true,
          now: false,
        });
      }
    }
    
    return {
      regressed: regressions.length > 0,
      regressions,
    };
  } catch (error) {
    secureLog.warn('Failed to check regression against last known good:', error);
    return { regressed: false, regressions: [] };
  }
}

/**
 * Save current state as known good
 */
export async function saveKnownGoodState(
  governanceResults: Map<LabAnchoredParameter, LabGovernanceResult>,
  userId?: string,
  notes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const entry = buildRegressionMemoryEntry(governanceResults, 'known_good');
    
    // Cast to any to bypass strict type checking for table that may not be in generated types
    const { error } = await (supabase
      .from('qa_twin_lab_regression_memory') as any)
      .insert({
        snapshot_type: entry.snapshot_type,
        governance_version: entry.governance_version,
        parameters: entry.parameters,
        summary: entry.summary,
        created_by: userId,
        notes,
      });
    
    if (error) {
      secureLog.error('Failed to save known good state:', error);
      return { success: false, error: error.message };
    }
    
    secureLog.log('✅ Saved known good state for lab governance');
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: message };
  }
}

/**
 * Save test run snapshot
 */
export async function saveTestRunSnapshot(
  governanceResults: Map<LabAnchoredParameter, LabGovernanceResult>,
  runId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const entry = buildRegressionMemoryEntry(governanceResults, 'test_run');
    
    // Cast to any to bypass strict type checking for table that may not be in generated types
    const { error } = await (supabase
      .from('qa_twin_lab_regression_memory') as any)
      .insert({
        snapshot_type: entry.snapshot_type,
        governance_version: entry.governance_version,
        parameters: entry.parameters,
        summary: entry.summary,
        run_id: runId,
      });
    
    if (error) {
      secureLog.error('Failed to save test run snapshot:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: message };
  }
}

/**
 * Get last known good state
 */
export async function getLastKnownGoodState(): Promise<RegressionMemoryEntry | null> {
  try {
    // Cast to any to bypass strict type checking for table that may not be in generated types
    const { data, error } = await (supabase
      .from('qa_twin_lab_regression_memory') as any)
      .select('*')
      .eq('snapshot_type', 'known_good')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error || !data) {
      return null;
    }
    
    return {
      id: data.id,
      snapshot_type: data.snapshot_type,
      governance_version: data.governance_version,
      parameters: data.parameters as Record<string, ParameterState>,
      summary: data.summary as RegressionMemoryEntry['summary'],
      created_at: data.created_at,
      created_by: data.created_by,
      run_id: data.run_id,
      notes: data.notes,
    };
  } catch (error) {
    secureLog.error('Failed to get last known good state:', error);
    return null;
  }
}

/**
 * Get recent regression memory entries
 */
export async function getRecentRegressionMemory(limit = 10): Promise<RegressionMemoryEntry[]> {
  try {
    // Cast to any to bypass strict type checking for table that may not be in generated types
    const { data, error } = await (supabase
      .from('qa_twin_lab_regression_memory') as any)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error || !data) {
      return [];
    }
    
    return data.map((row: any) => ({
      id: row.id,
      snapshot_type: row.snapshot_type as RegressionMemoryEntry['snapshot_type'],
      governance_version: row.governance_version,
      parameters: row.parameters as Record<string, ParameterState>,
      summary: row.summary as RegressionMemoryEntry['summary'],
      created_at: row.created_at,
      created_by: row.created_by,
      run_id: row.run_id,
      notes: row.notes,
    }));
  } catch (error) {
    secureLog.error('Failed to get recent regression memory:', error);
    return [];
  }
}
