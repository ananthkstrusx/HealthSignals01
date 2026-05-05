/**
 * Calibration Simulation Service
 * 
 * Runs what-if simulations on synthetic data with one parameter change at a time.
 * Generates cause-effect reports showing the impact of calibration changes.
 * 
 * KEY PRINCIPLE: "What-if simulations MUST run only on synthetic data"
 */

import { supabase } from '@/integrations/supabase/client';
import {
  CalibrationParameter,
  CauseEffectReport,
  DecisionWindowMetrics,
  ReleaseGateResult,
  TradeoffItem,
  SimulationConfig,
  DEFAULT_SIMULATION_CONFIG,
  RELEASE_GATE_REQUIREMENTS,
  CALIBRATION_PARAMETERS,
  getParameterDefinition,
} from '@/types/calibrationTypes';
import {
  groupScansIntoWindows,
  calculateDecisionWindowMetrics,
  compareMetrics,
} from './DecisionWindowMetricsService';
import type { ScanResultForWindow } from '@/types/calibrationTypes';

// ============================================================================
// SYNTHETIC DATA LOADING
// ============================================================================

interface SyntheticValidationRecord {
  subjectId: string;
  scanIndex: number;
  timestamp: number;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  sqi: number;
  groundTruthLabel: string;
  hrStable: boolean;
  bpPersistent: boolean;
}

/**
 * Loads synthetic validation data from the database
 */
export async function loadSyntheticValidationData(
  runId: string,
  maxSamples: number = 15000
): Promise<SyntheticValidationRecord[]> {
  const records: SyntheticValidationRecord[] = [];
  
  // Load rPPG data (contains HR, BP estimates, SQI)
  const { data: rppgData, error: rppgError } = await supabase
    .from('acuvital_synthetic_rppg_data')
    .select('rppg_outputs, batch_index, record_count')
    .eq('run_id', runId)
    .order('batch_index')
    .limit(Math.ceil(maxSamples / 100));
  
  if (rppgError) {
    console.error('Error loading rPPG data:', rppgError);
    return records;
  }
  
  // Load BP data for ground truth
  const { data: bpData, error: bpError } = await supabase
    .from('acuvital_synthetic_bp_data')
    .select('bp_outputs, batch_index')
    .eq('run_id', runId)
    .order('batch_index')
    .limit(Math.ceil(maxSamples / 100));
  
  if (bpError) {
    console.error('Error loading BP data:', bpError);
  }
  
  // Create BP lookup map
  const bpMap = new Map<string, any>();
  if (bpData) {
    for (const batch of bpData) {
      const outputs = batch.bp_outputs as any[];
      if (Array.isArray(outputs)) {
        for (const output of outputs) {
          bpMap.set(`${output.subject_id}_${output.scan_index}`, output);
        }
      }
    }
  }
  
  // Process rPPG data into validation records
  let recordCount = 0;
  for (const batch of rppgData || []) {
    const outputs = batch.rppg_outputs as any[];
    if (!Array.isArray(outputs)) continue;
    
    for (const output of outputs) {
      if (recordCount >= maxSamples) break;
      
      const bpOutput = bpMap.get(`${output.subject_id}_${output.scan_index}`);
      
      records.push({
        subjectId: output.subject_id,
        scanIndex: output.scan_index,
        timestamp: output.scan_index * 3600000, // Convert to ms (1 hour per scan)
        systolicBP: bpOutput?.sbp_mmhg || output.estimated_hr * 1.2 + 40,
        diastolicBP: bpOutput?.dbp_mmhg || output.estimated_hr * 0.7 + 30,
        heartRate: output.estimated_hr,
        sqi: output.signal_quality,
        groundTruthLabel: bpOutput?.is_persistent ? 'BP_PERSISTENT' : 
                          (bpOutput?.sbp_mmhg > 140 || bpOutput?.dbp_mmhg > 90) ? 'crisis' : 'stable',
        hrStable: output.hr_stable ?? true,
        bpPersistent: bpOutput?.is_persistent ?? false,
      });
      
      recordCount++;
    }
  }
  
  return records;
}

// ============================================================================
// THRESHOLD APPLICATION
// ============================================================================

interface ThresholdConfig {
  URG_SBP_ABSOLUTE_MAX: number;
  URG_DBP_ABSOLUTE_MAX: number;
  URG_HR_ABSOLUTE_MAX: number;
  URG_SBP_ANCHOR_DELTA: number;
  URG_DBP_ANCHOR_DELTA: number;
  PERSISTENCE_THRESHOLD: number;
  SQI_FLOOR: number;
  SQI_HIGH_THRESHOLD: number;
  SQI_MEDIUM_THRESHOLD: number;
}

/**
 * Gets current threshold configuration from parameter definitions
 */
export function getCurrentThresholds(): ThresholdConfig {
  const getDefault = (name: string): number => {
    const def = getParameterDefinition(name);
    return def?.defaultValue ?? 0;
  };
  
  return {
    URG_SBP_ABSOLUTE_MAX: getDefault('URG_SBP_ABSOLUTE_MAX'),
    URG_DBP_ABSOLUTE_MAX: getDefault('URG_DBP_ABSOLUTE_MAX'),
    URG_HR_ABSOLUTE_MAX: getDefault('URG_HR_ABSOLUTE_MAX'),
    URG_SBP_ANCHOR_DELTA: getDefault('URG_SBP_ANCHOR_DELTA'),
    URG_DBP_ANCHOR_DELTA: getDefault('URG_DBP_ANCHOR_DELTA'),
    PERSISTENCE_THRESHOLD: getDefault('PERSISTENCE_THRESHOLD'),
    SQI_FLOOR: getDefault('SQI_FLOOR'),
    SQI_HIGH_THRESHOLD: getDefault('SQI_HIGH_THRESHOLD'),
    SQI_MEDIUM_THRESHOLD: getDefault('SQI_MEDIUM_THRESHOLD'),
  };
}

/**
 * Applies threshold configuration to classify a single scan
 */
function classifyScan(
  record: SyntheticValidationRecord,
  thresholds: ThresholdConfig,
  anchorSBP: number = 120,
  anchorDBP: number = 75
): 'crisis' | 'stable' | 'indeterminate' {
  // SQI floor check
  if (record.sqi < thresholds.SQI_FLOOR) {
    return 'indeterminate';
  }
  
  // User Reality Guard check
  const sbpAboveMax = record.systolicBP > thresholds.URG_SBP_ABSOLUTE_MAX;
  const dbpAboveMax = record.diastolicBP > thresholds.URG_DBP_ABSOLUTE_MAX;
  const hrAboveMax = record.heartRate > thresholds.URG_HR_ABSOLUTE_MAX;
  
  // Anchor deviation check
  const sbpDeviationExceeds = Math.abs(record.systolicBP - anchorSBP) > thresholds.URG_SBP_ANCHOR_DELTA;
  const dbpDeviationExceeds = Math.abs(record.diastolicBP - anchorDBP) > thresholds.URG_DBP_ANCHOR_DELTA;
  
  // Crisis conditions (before persistence validation)
  const isCrisis = (sbpAboveMax || dbpAboveMax) || 
                   (sbpDeviationExceeds && dbpDeviationExceeds) ||
                   (record.systolicBP >= 140 || record.diastolicBP >= 90);
  
  return isCrisis ? 'crisis' : 'stable';
}

/**
 * Applies thresholds to all records and creates scan results for windowing
 */
function applyThresholdsToData(
  records: SyntheticValidationRecord[],
  thresholds: ThresholdConfig
): ScanResultForWindow[] {
  // Group by subject to calculate anchors
  const subjectScans = new Map<string, SyntheticValidationRecord[]>();
  for (const record of records) {
    const existing = subjectScans.get(record.subjectId) || [];
    existing.push(record);
    subjectScans.set(record.subjectId, existing);
  }
  
  // Calculate per-subject anchors (mean of first 5 scans)
  const subjectAnchors = new Map<string, { sbp: number; dbp: number }>();
  for (const [subjectId, scans] of subjectScans) {
    const firstScans = scans.slice(0, 5);
    const avgSBP = firstScans.reduce((sum, s) => sum + s.systolicBP, 0) / firstScans.length;
    const avgDBP = firstScans.reduce((sum, s) => sum + s.diastolicBP, 0) / firstScans.length;
    subjectAnchors.set(subjectId, { sbp: avgSBP, dbp: avgDBP });
  }
  
  // Classify each scan
  return records.map(record => {
    const anchor = subjectAnchors.get(record.subjectId) || { sbp: 120, dbp: 75 };
    const predictedState = classifyScan(record, thresholds, anchor.sbp, anchor.dbp);
    
    return {
      scanId: `${record.subjectId}_${record.scanIndex}`,
      timestamp: record.timestamp,
      systolicBP: record.systolicBP,
      diastolicBP: record.diastolicBP,
      heartRate: record.heartRate,
      sqi: record.sqi,
      predictedState,
      groundTruthLabel: record.groundTruthLabel,
    };
  });
}

// ============================================================================
// SIMULATION EXECUTION
// ============================================================================

/**
 * Runs a what-if simulation with a single parameter change
 */
export async function runWhatIfSimulation(
  runId: string,
  parameterChange: CalibrationParameter,
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG
): Promise<CauseEffectReport> {
  // Load synthetic validation data
  const syntheticData = await loadSyntheticValidationData(runId, config.maxSamplesPerSimulation);
  
  if (syntheticData.length === 0) {
    throw new Error('No synthetic data available for simulation');
  }
  
  // Get current thresholds
  const baseThresholds = getCurrentThresholds();
  
  // Create modified thresholds with the single parameter change
  const modifiedThresholds: ThresholdConfig = {
    ...baseThresholds,
    [parameterChange.name]: parameterChange.proposedValue,
  };
  
  // Run classification with base thresholds
  const baseScanResults = applyThresholdsToData(syntheticData, baseThresholds);
  const baseWindows = groupScansIntoWindows(baseScanResults, config);
  const metricsBefore = calculateDecisionWindowMetrics(baseWindows, config);
  
  // Run classification with modified thresholds
  const modifiedScanResults = applyThresholdsToData(syntheticData, modifiedThresholds);
  const modifiedWindows = groupScansIntoWindows(modifiedScanResults, config);
  const metricsAfter = calculateDecisionWindowMetrics(modifiedWindows, config);
  
  // Compare metrics and generate tradeoffs
  const deltas = compareMetrics(metricsBefore, metricsAfter);
  const tradeoffs = generateTradeoffs(metricsBefore, metricsAfter, deltas);
  
  // Validate release gate
  const releaseGateDetails = validateReleaseGate(metricsAfter);
  
  // Generate behavior explanation
  const paramDef = getParameterDefinition(parameterChange.name);
  const why = generateBehaviorExplanation(parameterChange, paramDef);
  
  // Generate warnings
  const warnings = generateWarnings(deltas, releaseGateDetails);
  
  return {
    id: crypto.randomUUID(),
    generatedAt: new Date().toISOString(),
    parameterChanged: parameterChange,
    why,
    metricsBefore,
    metricsAfter,
    tradeoffs,
    releaseGatePassed: releaseGateDetails.passed,
    releaseGateDetails,
    warnings,
    recommendations: generateRecommendations(deltas, releaseGateDetails),
    syntheticDatasetVersion: runId,
    sampleCount: syntheticData.length,
    windowCount: modifiedWindows.filter(w => w.persistenceValidated).length,
  };
}

// ============================================================================
// RELEASE GATE VALIDATION
// ============================================================================

/**
 * Validates metrics against release gate requirements
 */
export function validateReleaseGate(metrics: DecisionWindowMetrics): ReleaseGateResult {
  const gates = {
    sensitivity: {
      name: 'Sensitivity',
      required: RELEASE_GATE_REQUIREMENTS.sensitivity.required,
      tolerance: RELEASE_GATE_REQUIREMENTS.sensitivity.tolerance,
      actual: metrics.sensitivity,
      passed: metrics.sensitivity >= RELEASE_GATE_REQUIREMENTS.sensitivity.required,
      margin: metrics.sensitivity - RELEASE_GATE_REQUIREMENTS.sensitivity.required,
    },
    specificity: {
      name: 'Specificity',
      required: RELEASE_GATE_REQUIREMENTS.specificity.required,
      tolerance: RELEASE_GATE_REQUIREMENTS.specificity.tolerance,
      actual: metrics.specificity,
      passed: metrics.specificity >= RELEASE_GATE_REQUIREMENTS.specificity.required,
      margin: metrics.specificity - RELEASE_GATE_REQUIREMENTS.specificity.required,
    },
    accuracy: {
      name: 'Accuracy',
      required: RELEASE_GATE_REQUIREMENTS.accuracy.required,
      tolerance: RELEASE_GATE_REQUIREMENTS.accuracy.tolerance,
      actual: metrics.accuracy,
      passed: metrics.accuracy >= (RELEASE_GATE_REQUIREMENTS.accuracy.required - RELEASE_GATE_REQUIREMENTS.accuracy.tolerance),
      margin: metrics.accuracy - RELEASE_GATE_REQUIREMENTS.accuracy.required,
    },
    falseCrisis: {
      name: 'False Crisis Rate',
      required: RELEASE_GATE_REQUIREMENTS.falseCrisis.required,
      tolerance: RELEASE_GATE_REQUIREMENTS.falseCrisis.tolerance,
      actual: metrics.falseCrisisRate,
      passed: metrics.falseCrisisRate <= (RELEASE_GATE_REQUIREMENTS.falseCrisis.required + RELEASE_GATE_REQUIREMENTS.falseCrisis.tolerance),
      margin: RELEASE_GATE_REQUIREMENTS.falseCrisis.tolerance - metrics.falseCrisisRate,
    },
  };
  
  const blockers: string[] = [];
  const warnings: string[] = [];
  
  if (!gates.sensitivity.passed) {
    blockers.push(`Sensitivity ${(gates.sensitivity.actual * 100).toFixed(1)}% is below required ${(gates.sensitivity.required * 100)}%`);
  } else if (gates.sensitivity.margin < 0.02) {
    warnings.push(`Sensitivity is close to threshold (${(gates.sensitivity.margin * 100).toFixed(1)}% margin)`);
  }
  
  if (!gates.specificity.passed) {
    blockers.push(`Specificity ${(gates.specificity.actual * 100).toFixed(1)}% is below required ${(gates.specificity.required * 100)}%`);
  } else if (gates.specificity.margin < 0.02) {
    warnings.push(`Specificity is close to threshold (${(gates.specificity.margin * 100).toFixed(1)}% margin)`);
  }
  
  if (!gates.accuracy.passed) {
    blockers.push(`Accuracy ${(gates.accuracy.actual * 100).toFixed(1)}% is below required ${((gates.accuracy.required - gates.accuracy.tolerance) * 100)}%`);
  }
  
  if (!gates.falseCrisis.passed) {
    blockers.push(`False Crisis Rate ${(gates.falseCrisis.actual * 100).toFixed(1)}% exceeds allowed ${((gates.falseCrisis.required + gates.falseCrisis.tolerance) * 100)}%`);
  }
  
  return {
    passed: blockers.length === 0,
    evaluatedAt: new Date().toISOString(),
    measuredOn: 'persistence_validated_windows',
    windowCount: metrics.windowsEvaluated,
    gates,
    blockers,
    warnings,
  };
}

// ============================================================================
// TRADEOFF ANALYSIS
// ============================================================================

function generateTradeoffs(
  before: DecisionWindowMetrics,
  after: DecisionWindowMetrics,
  deltas: ReturnType<typeof compareMetrics>
): { improved: TradeoffItem[]; degraded: TradeoffItem[]; unchanged: string[] } {
  const improved: TradeoffItem[] = [];
  const degraded: TradeoffItem[] = [];
  const unchanged: string[] = [];
  
  const threshold = 0.005; // 0.5% change threshold
  
  // Sensitivity
  if (Math.abs(deltas.sensitivityDelta) < threshold) {
    unchanged.push('Sensitivity unchanged');
  } else if (deltas.sensitivityDelta > 0) {
    improved.push({
      metric: 'Sensitivity',
      direction: 'improved',
      delta: deltas.sensitivityDelta,
      deltaPercent: (deltas.sensitivityDelta / before.sensitivity) * 100,
      explanation: `Detection rate improved by ${(deltas.sensitivityDelta * 100).toFixed(1)}%`,
    });
  } else {
    degraded.push({
      metric: 'Sensitivity',
      direction: 'degraded',
      delta: deltas.sensitivityDelta,
      deltaPercent: (deltas.sensitivityDelta / before.sensitivity) * 100,
      explanation: `Detection rate decreased by ${(Math.abs(deltas.sensitivityDelta) * 100).toFixed(1)}%`,
    });
  }
  
  // Specificity
  if (Math.abs(deltas.specificityDelta) < threshold) {
    unchanged.push('Specificity unchanged');
  } else if (deltas.specificityDelta > 0) {
    improved.push({
      metric: 'Specificity',
      direction: 'improved',
      delta: deltas.specificityDelta,
      deltaPercent: (deltas.specificityDelta / before.specificity) * 100,
      explanation: `Fewer false alarms - specificity improved by ${(deltas.specificityDelta * 100).toFixed(1)}%`,
    });
  } else {
    degraded.push({
      metric: 'Specificity',
      direction: 'degraded',
      delta: deltas.specificityDelta,
      deltaPercent: (deltas.specificityDelta / before.specificity) * 100,
      explanation: `More false alarms - specificity decreased by ${(Math.abs(deltas.specificityDelta) * 100).toFixed(1)}%`,
    });
  }
  
  // False Crisis Rate (lower is better)
  if (Math.abs(deltas.falseCrisisDelta) < threshold) {
    unchanged.push('False crisis rate unchanged');
  } else if (deltas.falseCrisisDelta < 0) {
    improved.push({
      metric: 'False Crisis Rate',
      direction: 'improved',
      delta: deltas.falseCrisisDelta,
      deltaPercent: before.falseCrisisRate > 0 ? (deltas.falseCrisisDelta / before.falseCrisisRate) * 100 : 0,
      explanation: `False crisis declarations reduced by ${(Math.abs(deltas.falseCrisisDelta) * 100).toFixed(1)}%`,
    });
  } else {
    degraded.push({
      metric: 'False Crisis Rate',
      direction: 'degraded',
      delta: deltas.falseCrisisDelta,
      deltaPercent: before.falseCrisisRate > 0 ? (deltas.falseCrisisDelta / before.falseCrisisRate) * 100 : 0,
      explanation: `False crisis declarations increased by ${(deltas.falseCrisisDelta * 100).toFixed(1)}%`,
    });
  }
  
  // Accuracy
  if (Math.abs(deltas.accuracyDelta) < threshold) {
    unchanged.push('Overall accuracy unchanged');
  } else if (deltas.accuracyDelta > 0) {
    improved.push({
      metric: 'Accuracy',
      direction: 'improved',
      delta: deltas.accuracyDelta,
      deltaPercent: (deltas.accuracyDelta / before.accuracy) * 100,
      explanation: `Overall accuracy improved by ${(deltas.accuracyDelta * 100).toFixed(1)}%`,
    });
  } else {
    degraded.push({
      metric: 'Accuracy',
      direction: 'degraded',
      delta: deltas.accuracyDelta,
      deltaPercent: (deltas.accuracyDelta / before.accuracy) * 100,
      explanation: `Overall accuracy decreased by ${(Math.abs(deltas.accuracyDelta) * 100).toFixed(1)}%`,
    });
  }
  
  return { improved, degraded, unchanged };
}

// ============================================================================
// EXPLANATION GENERATION
// ============================================================================

function generateBehaviorExplanation(
  change: CalibrationParameter,
  definition?: ReturnType<typeof getParameterDefinition>
): string {
  const direction = change.proposedValue > change.currentValue ? 'increased' : 'decreased';
  const delta = Math.abs(change.proposedValue - change.currentValue);
  const deltaPercent = ((delta / change.currentValue) * 100).toFixed(1);
  
  let explanation = `${change.name} ${direction} from ${change.currentValue} to ${change.proposedValue} ${change.unit} (${deltaPercent}% change). `;
  
  if (definition?.behaviorImpact) {
    explanation += definition.behaviorImpact;
  }
  
  return explanation;
}

function generateWarnings(
  deltas: ReturnType<typeof compareMetrics>,
  gateResult: ReleaseGateResult
): string[] {
  const warnings: string[] = [];
  
  // Sensitivity degradation warning
  if (deltas.sensitivityDelta < -0.02) {
    warnings.push(`⚠️ Sensitivity decreased significantly (${(deltas.sensitivityDelta * 100).toFixed(1)}%). This may delay detection of physiological events.`);
  }
  
  // False crisis increase warning
  if (deltas.falseCrisisDelta > 0.01) {
    warnings.push(`⚠️ False crisis rate increased. This may cause unnecessary user alarm.`);
  }
  
  // Add gate warnings
  warnings.push(...gateResult.warnings);
  
  return warnings;
}

function generateRecommendations(
  deltas: ReturnType<typeof compareMetrics>,
  gateResult: ReleaseGateResult
): string[] {
  const recommendations: string[] = [];
  
  if (!gateResult.passed) {
    recommendations.push('❌ Do not deploy: Release gate requirements not met.');
    
    for (const blocker of gateResult.blockers) {
      recommendations.push(`   → ${blocker}`);
    }
  } else {
    recommendations.push('✅ Configuration meets release gate requirements.');
    
    if (deltas.sensitivityDelta < 0 && deltas.specificityDelta > 0) {
      recommendations.push('💡 Consider if the sensitivity-specificity tradeoff is acceptable for your use case.');
    }
  }
  
  return recommendations;
}

// ============================================================================
// AUDIT RECORD CREATION
// ============================================================================

/**
 * Saves a calibration change to the audit trail
 */
export async function saveCalibrationAudit(
  report: CauseEffectReport,
  userId: string,
  applyToStaging: boolean = false
): Promise<string | null> {
  // Note: Using any cast because acuvital_calibration_change_audit was just created
  // and TypeScript types haven't been regenerated yet
  const { data, error } = await supabase
    .from('acuvital_calibration_change_audit' as any)
    .insert({
      changed_by: userId,
      parameter_category: report.parameterChanged.category,
      parameter_name: report.parameterChanged.name,
      old_value: report.parameterChanged.currentValue,
      new_value: report.parameterChanged.proposedValue,
      unit: report.parameterChanged.unit,
      behavior_explanation: report.why,
      metrics_before: report.metricsBefore,
      metrics_after: report.metricsAfter,
      tradeoffs: {
        improved: report.tradeoffs.improved.map(t => t.explanation),
        degraded: report.tradeoffs.degraded.map(t => t.explanation),
        unchanged: report.tradeoffs.unchanged,
      },
      release_gate_passed: report.releaseGatePassed,
      release_gate_details: report.releaseGateDetails,
      applied_to_staging: applyToStaging,
      synthetic_dataset_version: report.syntheticDatasetVersion,
      synthetic_sample_count: report.sampleCount,
      persistence_window_count: report.windowCount,
    } as any)
    .select('id')
    .single();
  
  if (error) {
    console.error('Error saving calibration audit:', error);
    return null;
  }
  
  return (data as any)?.id || null;
}

/**
 * Loads calibration audit history
 */
export async function loadCalibrationAuditHistory(
  limit: number = 20
): Promise<any[]> {
  const { data, error } = await supabase
    .from('acuvital_calibration_change_audit' as any)
    .select('*')
    .order('changed_at', { ascending: false })
    .limit(limit);
  
  if (error) {
    console.error('Error loading calibration audit:', error);
    return [];
  }
  
  return data || [];
}
