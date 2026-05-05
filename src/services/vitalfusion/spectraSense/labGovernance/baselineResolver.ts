/**
 * Lab Baseline Resolver - Governor 1: Unified Lab Baseline Resolution
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Implements the rule:
 * IF lab_data_present == true THEN:
 *   - set_lab_baseline_resolved: true
 *   - set_calibration_state: VERIFIED
 *   - bind_value_to_lab_timestamp
 * 
 * Data sources checked (in priority order):
 * 1. Lab anchors (from lab calibration wizard)
 * 2. Baselines (from calibration data)
 * 3. Laboratory results
 * 4. Health prescreening data
 */

import { 
  LabAnchoredParameter, 
  LabBaselineState, 
  UnifiedLabContext,
  PARAMETER_ANCHOR_MAP,
  PARAMETER_BASELINE_MAP,
  ALL_LAB_PARAMETERS,
  LabBaselineSource
} from './types';
import { secureLog } from '@/utils/secureLogger';

/**
 * Resolve lab baseline for a single parameter
 * Governor 1: Unified Lab Baseline Resolution
 */
export function resolveLabBaseline(
  parameter: LabAnchoredParameter,
  context: UnifiedLabContext
): LabBaselineState {
  const anchorKey = PARAMETER_ANCHOR_MAP[parameter];
  const baselineKey = PARAMETER_BASELINE_MAP[parameter];
  const labAnchors = context.calibrationState?.labAnchors;
  const baselines = context.calibrationState?.baselines;
  
  // PRIORITY 0: Check clinical_lab_baseline (EMR-centric single source of truth)
  const clinicalBaseline = context.clinicalLabBaselines?.get(parameter);
  if (clinicalBaseline?.value !== undefined && clinicalBaseline?.value !== null && !isNaN(clinicalBaseline.value)) {
    secureLog.log(`✅ [Governor 1] Lab baseline RESOLVED for ${parameter} from CLINICAL_LAB_BASELINE:`, {
      value: clinicalBaseline.value,
      date: clinicalBaseline.testDate,
      source: 'CLINICAL_LAB_BASELINE'
    });
    
    return {
      resolved: true,
      calibrationState: 'VERIFIED',
      value: clinicalBaseline.value,
      labTimestamp: clinicalBaseline.testDate ?? context.timestamp,
      source: 'CLINICAL_LAB_BASELINE',
    };
  }
  
  // Priority 1: Check lab anchor (highest priority - from lab calibration wizard)
  const labAnchor = labAnchors?.[anchorKey];
  if (labAnchor?.value !== undefined && labAnchor?.value !== null && !isNaN(labAnchor.value)) {
    secureLog.log(`✅ [Governor 1] Lab baseline RESOLVED for ${parameter}:`, {
      value: labAnchor.value,
      date: labAnchor.date,
      source: 'LAB_CALIBRATION'
    });
    
    return {
      resolved: true,
      calibrationState: 'VERIFIED',
      value: labAnchor.value,
      labTimestamp: labAnchor.date ?? context.timestamp,
      source: 'LAB_CALIBRATION',
    };
  }
  
  // Priority 2: Check baselines object
  const baselineValue = baselines?.[baselineKey];
  if (baselineValue !== undefined && baselineValue !== null && !isNaN(baselineValue) && baselineValue > 0) {
    const calibrationDate = context.calibrationState?.lastCalibrationDate;
    const hasLabCalibration = context.calibrationState?.hasLabCalibration;
    
    // Determine source based on calibration type
    let source: LabBaselineSource = 'HEALTH_PRESCREENING';
    if (hasLabCalibration) {
      source = 'LABORATORY_RESULTS';
    } else if (context.calibrationState?.bloodWorkUploaded) {
      source = 'BLOOD_WORK';
    }
    
    secureLog.log(`✅ [Governor 1] Lab baseline RESOLVED for ${parameter} from baselines:`, {
      value: baselineValue,
      date: calibrationDate,
      source
    });
    
    return {
      resolved: true,
      calibrationState: 'VERIFIED',
      value: baselineValue,
      labTimestamp: calibrationDate ?? context.timestamp,
      source,
    };
  }
  
  // Priority 3: Check for direct anchor value in calibrationState
  const directAnchorValue = context.calibrationState?.[anchorKey];
  if (directAnchorValue !== undefined && directAnchorValue !== null && !isNaN(directAnchorValue) && directAnchorValue > 0) {
    secureLog.log(`✅ [Governor 1] Lab baseline RESOLVED for ${parameter} from direct value:`, {
      value: directAnchorValue,
      source: 'DIAGNOSTIC_MEASURED'
    });
    
    return {
      resolved: true,
      calibrationState: 'VERIFIED',
      value: directAnchorValue,
      labTimestamp: context.calibrationState?.lastCalibrationDate ?? context.timestamp,
      source: 'DIAGNOSTIC_MEASURED',
    };
  }
  
  // No lab baseline found
  secureLog.log(`❌ [Governor 1] Lab baseline NOT RESOLVED for ${parameter}`);
  return {
    resolved: false,
    calibrationState: 'UNVERIFIED',
    value: null,
    labTimestamp: null,
    source: null,
  };
}

/**
 * Resolve lab baselines for all parameters
 */
export function resolveAllLabBaselines(
  context: UnifiedLabContext
): Map<LabAnchoredParameter, LabBaselineState> {
  const results = new Map<LabAnchoredParameter, LabBaselineState>();
  
  for (const param of ALL_LAB_PARAMETERS) {
    results.set(param, resolveLabBaseline(param, context));
  }
  
  secureLog.log(`🔬 [Governor 1] Resolved baselines for ${results.size} parameters`, {
    resolved: Array.from(results.entries())
      .filter(([_, state]) => state.resolved)
      .map(([param]) => param),
    unresolved: Array.from(results.entries())
      .filter(([_, state]) => !state.resolved)
      .map(([param]) => param),
  });
  
  return results;
}

/**
 * Check if a parameter has any form of baseline data
 */
export function hasBaselineData(
  parameter: LabAnchoredParameter,
  context: UnifiedLabContext
): boolean {
  const state = resolveLabBaseline(parameter, context);
  return state.resolved;
}

/**
 * Get the baseline source label for display
 */
export function getBaselineSourceLabel(source: LabBaselineSource): string {
  switch (source) {
    case 'LAB_CALIBRATION':
      return 'Lab Calibration';
    case 'LABORATORY_RESULTS':
      return 'Laboratory Results';
    case 'BLOOD_WORK':
      return 'Blood Work';
    case 'HEALTH_PRESCREENING':
      return 'Health Prescreening';
    case 'DIAGNOSTIC_MEASURED':
      return 'Diagnostic Measurement';
    default:
      return 'Unknown';
  }
}
