/**
 * Lab Governance Module - Main Orchestrator
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Unified governance framework for all lab-anchored parameters:
 * - Metabolic: HB, GLUCOSE, HBA1C, CHOLESTEROL
 * - Electrolytes: NA, K, CL, CA, MG
 * - Renal: CREATININE, BUN, EGFR
 * 
 * SYSTEM LAW:
 * All lab-anchored parameters must resolve to an authoritative baseline
 * before numeric or risk outputs are computed or displayed, and all such
 * parameters must share the same baseline, risk, and UI contracts.
 */

// Export all types
export * from './types';

// Export Governor 1: Baseline Resolution
export {
  resolveLabBaseline,
  resolveAllLabBaselines,
  hasBaselineData,
  getBaselineSourceLabel,
} from './baselineResolver';

// Export Governor 2: Risk Activation
export {
  activateRiskEngine,
  getRiskLevelColor,
  getRiskLevelLabel,
  type RiskActivationResult,
} from './riskActivation';

// Export Governors 3 & 4: Display Governance
export {
  governDisplay,
  formatLabValue,
  getParameterDisplayName,
  getParameterUnit,
  getParameterNormalRange,
  type DisplayGovernanceResult,
} from './displayGovernor';

// Export Governor 5: Fail-Safe
export {
  applyFailSafe,
  getFailSafeDisplayMessage,
  hasAnyFailSafe,
  getFailSafeSummary,
  type FailSafeResult,
  type FailSafeReason,
} from './failSafe';

// Import for orchestration
import { 
  LabAnchoredParameter, 
  LabGovernanceResult, 
  UnifiedLabContext,
  RPPGSignals,
  OutputTier,
  LabTrendResult
} from './types';
import { resolveLabBaseline } from './baselineResolver';
import { activateRiskEngine } from './riskActivation';
import { governDisplay } from './displayGovernor';
import { applyFailSafe } from './failSafe';
import { getOutputTier, getDaysSinceBaseline } from '../baselineGovernor';
import { analyzeLabTrend } from '../../calibration/labTrendAnalyzer';
import { secureLog } from '@/utils/secureLogger';

/**
 * Lab Governance Version
 */
export const LAB_GOVERNANCE_VERSION = '1.1.0';

/**
 * System Law Statement
 */
export const SYSTEM_LAW = `
All lab-anchored parameters must resolve to an authoritative baseline
before numeric or risk outputs are computed or displayed, and all such
parameters must share the same baseline, risk, and UI contracts.
`;

/**
 * Apply unified lab governance to a parameter
 * 
 * This is the main entry point that orchestrates all 5 governors:
 * 1. Resolve lab baseline
 * 2. Activate risk engine
 * 3. Govern numeric display + confidence decoupling
 * 4. Select unified UI card type
 * 5. Apply fail-safe checks
 */
export function applyLabGovernance(
  parameter: LabAnchoredParameter,
  context: UnifiedLabContext,
  signals?: RPPGSignals
): LabGovernanceResult {
  secureLog.log(`⚖️ Applying Lab Governance for ${parameter} (v${LAB_GOVERNANCE_VERSION})`);
  
  // Governor 1: Resolve lab baseline
  const baselineState = resolveLabBaseline(parameter, context);
  
  // Governor 2: Activate risk engine
  const riskResult = activateRiskEngine(parameter, baselineState, signals);
  
  // Determine output tier based on baseline state and age
  let tier: OutputTier = 3;
  if (baselineState.resolved && baselineState.labTimestamp) {
    const baselineAge = getDaysSinceBaseline(baselineState.labTimestamp);
    
    // Use existing tier logic but ensure it returns our expected types
    const rawTier = getOutputTier(
      parameter.toLowerCase(), 
      baselineState.labTimestamp, 
      context.isDiabetic
    );
    
    // Map to our tier types
    if (rawTier === 1) tier = 1;
    else if (rawTier === 1.5) tier = 1.5;
    else if (rawTier === 2) tier = 2;
    else tier = 3;
  }
  
  // Governor 3 & 4: Display governance
  const displayResult = governDisplay(parameter, baselineState, riskResult, tier);
  
  // Governor 5: Fail-safe
  const baselineAge = baselineState.labTimestamp 
    ? getDaysSinceBaseline(baselineState.labTimestamp) ?? undefined
    : undefined;
  const failSafeResult = applyFailSafe(
    parameter, 
    baselineState, 
    signals?.sqiGlobal, 
    baselineAge
  );
  
  // Build final governance result
  const result: LabGovernanceResult = {
    parameter,
    baselineState,
    riskLevel: failSafeResult.suppressRisk ? null : riskResult.riskLevel,
    riskEnabled: riskResult.riskEnabled && !failSafeResult.suppressRisk,
    numericDisplayAllowed: displayResult.numericDisplayAllowed && !failSafeResult.suppressNumeric,
    confidenceAffectsBadgeOnly: displayResult.confidenceAffectsBadgeOnly,
    displayTier: tier,
    uiCardType: displayResult.uiCardType,
    badgeVariant: displayResult.badgeVariant,
    failSafeTriggered: failSafeResult.triggered,
    failSafeMessage: failSafeResult.message,
    failSafeGuidance: failSafeResult.guidance,
    advisory: displayResult.advisory,
    warning: displayResult.warning,
    signalIndicators: riskResult.signalIndicators,
    riskConfidence: riskResult.confidence,
  };
  
  secureLog.log(`⚖️ Lab Governance Result for ${parameter}:`, {
    resolved: baselineState.resolved,
    tier,
    riskLevel: result.riskLevel,
    numericAllowed: result.numericDisplayAllowed,
    failSafe: failSafeResult.triggered ? failSafeResult.reason : 'NONE',
  });
  
  return result;
}

/**
 * Apply lab governance to all parameters
 */
export function applyAllLabGovernance(
  context: UnifiedLabContext,
  signals?: RPPGSignals
): Map<LabAnchoredParameter, LabGovernanceResult> {
  const { ALL_LAB_PARAMETERS } = require('./types');
  const results = new Map<LabAnchoredParameter, LabGovernanceResult>();
  
  for (const param of ALL_LAB_PARAMETERS) {
    results.set(param, applyLabGovernance(param, context, signals));
  }
  
  return results;
}

/**
 * Check if a parameter is governed by this module
 */
export function isLabGovernedParameter(paramKey: string): boolean {
  const { ALL_LAB_PARAMETERS } = require('./types');
  const upperKey = paramKey.toUpperCase();
  return ALL_LAB_PARAMETERS.includes(upperKey as LabAnchoredParameter);
}

/**
 * Get governance summary for logging/debugging
 */
export function getGovernanceSummary(
  results: Map<LabAnchoredParameter, LabGovernanceResult>
): {
  totalParams: number;
  resolved: number;
  unresolved: number;
  tier1: number;
  tier1_5: number;
  tier2: number;
  tier3: number;
  failSafeTriggered: number;
} {
  let resolved = 0;
  let tier1 = 0;
  let tier1_5 = 0;
  let tier2 = 0;
  let tier3 = 0;
  let failSafeTriggered = 0;
  
  for (const [_, result] of results) {
    if (result.baselineState.resolved) resolved++;
    if (result.displayTier === 1) tier1++;
    else if (result.displayTier === 1.5) tier1_5++;
    else if (result.displayTier === 2) tier2++;
    else tier3++;
    if (result.failSafeTriggered) failSafeTriggered++;
  }
  
  return {
    totalParams: results.size,
    resolved,
    unresolved: results.size - resolved,
    tier1,
    tier1_5,
    tier2,
    tier3,
    failSafeTriggered,
  };
}
