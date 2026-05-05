/**
 * TwinSphere Control-Plane Bridge
 * Bridges Super User Governance Panel → TwinSphere Intelligence Engine
 * Migrated from src/services/vitalfusion/twinGovernanceBridge.ts
 */

import {
  TwinGovernancePolicies,
  BiasFlag,
  ConfidenceScalingResult,
  PopulationScalingFactors,
  TwinUpdateDecision,
  StabilityRequirements,
  TwinUpdatePolicy,
  UpdateMode,
  OutputParameter
} from '@/types/twinSphereGovernance';

// === Parameter Update Policies ===
const UPDATE_POLICIES: Record<OutputParameter, TwinUpdatePolicy> = {
  hr: { parameter: 'hr', mode: 'immediate', confidenceThreshold: 0.85 },
  rr: { parameter: 'rr', mode: 'immediate', confidenceThreshold: 0.85 },
  hrv: { parameter: 'hrv', mode: 'rolling_average', confidenceThreshold: 0.80, windowDays: 14 },
  spo2: { parameter: 'spo2', mode: 'sustained_trend', confidenceThreshold: 0.82, minObservations: 3 },
  bp_systolic: { parameter: 'bp_systolic', mode: 'sustained_deviation', confidenceThreshold: 0.80, deviationThreshold: 10 },
  bp_diastolic: { parameter: 'bp_diastolic', mode: 'sustained_deviation', confidenceThreshold: 0.80, deviationThreshold: 8 },
  bp_trend: { parameter: 'bp_trend', mode: 'sustained_deviation', confidenceThreshold: 0.78, deviationThreshold: 10 },
  hb_proxy: { parameter: 'hb_proxy', mode: 'longitudinal_trend', confidenceThreshold: 0.75, minObservations: 5 },
  hba1c: { parameter: 'hba1c', mode: 'longitudinal_trend', confidenceThreshold: 0.75, minObservations: 5 },
  glucose_eag: { parameter: 'glucose_eag', mode: 'derived', confidenceThreshold: 0.75, sourceParameter: 'hba1c' },
  cholesterol_proxy: { parameter: 'cholesterol_proxy', mode: 'longitudinal_trend', confidenceThreshold: 0.72, minObservations: 5 },
  electrolyte_stability: { parameter: 'electrolyte_stability', mode: 'sustained_instability', confidenceThreshold: 0.78, persistenceWindow: '48h' },
  neuro_risk: { parameter: 'neuro_risk', mode: 'multi_signal_confirmation', confidenceThreshold: 0.80, requiredSignals: 3 },
  cognitive_load: { parameter: 'cognitive_load', mode: 'rolling_average', confidenceThreshold: 0.78, windowDays: 7 }
};

// === Country-specific reliability scores ===
const COUNTRY_RELIABILITY: Record<string, number> = {
  MY: 0.92, SG: 0.95, IN: 0.85, US: 0.94, UK: 0.93, AU: 0.91, JP: 0.90, KR: 0.89
};

const FITZPATRICK_ADJUSTMENT: Record<number, number> = {
  1: 0.98, 2: 0.97, 3: 0.95, 4: 0.93, 5: 0.88, 6: 0.82
};

const AGE_RELIABILITY: Record<string, number> = {
  '18-30': 0.96, '31-45': 0.95, '46-60': 0.92, '61-75': 0.88, '75+': 0.82
};

export function getGovernancePolicies(): TwinGovernancePolicies {
  return {
    approvedThresholds: Object.values(UPDATE_POLICIES).map(p => ({
      parameter: p.parameter,
      threshold: p.confidenceThreshold,
      countryOverride: [
        { countryCode: 'JP', threshold: p.confidenceThreshold + 0.03 },
        { countryCode: 'IN', threshold: p.confidenceThreshold - 0.03 }
      ]
    })),
    biasFlags: getCurrentBiasFlags(),
    suppressionRules: [
      { parameter: 'spo2', rule: 'Suppress if Fitzpatrick VI and confidence < 0.85', active: true },
      { parameter: 'hb_proxy', rule: 'Suppress if elderly and fewer than 5 observations', active: true },
      { parameter: 'neuro_risk', rule: 'Require multi-signal confirmation before output', active: true }
    ],
    countryCalibration: Object.entries(COUNTRY_RELIABILITY).map(([code, factor]) => ({
      countryCode: code, calibrationFactor: factor, lastCalibrated: '2024-12-01'
    })),
    globalSettings: {
      minObservationsForUpdate: 3,
      defaultConfidenceThreshold: 0.80,
      biasFreezeEnabled: true,
      populationScalingEnabled: true
    },
    lastSyncedAt: new Date().toISOString()
  };
}

function getCurrentBiasFlags(): BiasFlag[] {
  return [
    {
      parameter: 'spo2', subgroup: 'fitzpatrick_VI', flagType: 'performance_below_threshold',
      severity: 'high', freezeRecommended: true,
      message: 'SpO2 accuracy for Fitzpatrick VI below 75% threshold',
      detectedAt: new Date(Date.now() - 86400000).toISOString()
    },
    {
      parameter: 'bp_systolic', subgroup: 'age_75+', flagType: 'drift_detected',
      severity: 'medium', freezeRecommended: false,
      message: 'BP estimation showing drift in elderly population',
      detectedAt: new Date(Date.now() - 172800000).toISOString()
    }
  ];
}

export function scaleConfidence(
  countryCode: string, fitzpatrickType: number, ageRange: string, baseConfidence: number
): ConfidenceScalingResult {
  const countryReliability = COUNTRY_RELIABILITY[countryCode] || 0.85;
  const fitzpatrickAdjustment = FITZPATRICK_ADJUSTMENT[fitzpatrickType] || 0.90;
  const ageReliability = AGE_RELIABILITY[ageRange] || 0.90;
  const scalingFactor = (countryReliability + fitzpatrickAdjustment + ageReliability) / 3;
  const scaledConfidence = baseConfidence * scalingFactor;
  const scalingFactors: PopulationScalingFactors = {
    countryCode, fitzpatrickType, ageRange, genderBias: 1.0,
    baseConfidence, scaledConfidence,
    scalingReason: `Country: ${(countryReliability * 100).toFixed(0)}%, Skin: ${(fitzpatrickAdjustment * 100).toFixed(0)}%, Age: ${(ageReliability * 100).toFixed(0)}%`,
    reliabilityScore: scalingFactor
  };
  const delayRecommended = scaledConfidence < 0.70 || (baseConfidence - scaledConfidence) > 0.15;
  return {
    originalConfidence: baseConfidence, scaledConfidence, scalingFactors,
    delayRecommended, delayReason: delayRecommended ? 'Population reliability factors suggest increased uncertainty' : undefined
  };
}

export function canUpdateTwinParameter(
  parameter: OutputParameter, biasFlags: BiasFlag[]
): { allowed: boolean; reason: string; status: 'active' | 'monitoring' | 'frozen' } {
  const relevantFlags = biasFlags.filter(f => f.parameter === parameter);
  if (relevantFlags.length === 0) return { allowed: true, reason: 'No bias flags detected', status: 'active' };
  const freezeRequired = relevantFlags.some(f => f.freezeRecommended);
  if (freezeRequired) {
    return { allowed: false, reason: relevantFlags.find(f => f.freezeRecommended)?.message || 'Bias flag triggered freeze', status: 'frozen' };
  }
  return { allowed: true, reason: 'Monitoring mode - updates allowed with caution', status: 'monitoring' };
}

export function getStabilityRequirements(parameter: OutputParameter): StabilityRequirements {
  const policy = UPDATE_POLICIES[parameter];
  return {
    parameter, minObservations: policy.minObservations || 3, consistencyThreshold: 0.85,
    monotonicityEnforced: ['hba1c', 'glucose_eag', 'hb_proxy'].includes(parameter),
    dampingFactor: policy.mode === 'rolling_average' ? 0.7 : 0.9,
    windowSize: policy.windowDays || 7
  };
}

export function getUpdatePolicy(parameter: OutputParameter): TwinUpdatePolicy {
  return UPDATE_POLICIES[parameter] || { parameter, mode: 'immediate', confidenceThreshold: 0.80 };
}

export function checkMonotonicity(
  parameter: OutputParameter, values: number[]
): { passes: boolean; violations: number } {
  const requirements = getStabilityRequirements(parameter);
  if (!requirements.monotonicityEnforced || values.length < 2) return { passes: true, violations: 0 };
  let violations = 0;
  for (let i = 1; i < values.length; i++) {
    const percentChange = Math.abs(values[i] - values[i - 1]) / values[i - 1];
    if (percentChange > 0.15) violations++;
  }
  return { passes: violations === 0, violations };
}

export function evaluateTwinUpdateDecision(
  parameter: OutputParameter,
  observations: { value: number; confidence: number; timestamp: string }[],
  countryCode: string, fitzpatrickType: number, ageRange: string
): TwinUpdateDecision {
  const policy = getUpdatePolicy(parameter);
  const biasFlags = getCurrentBiasFlags();
  const latestObservation = observations[observations.length - 1];
  const biasCheck = canUpdateTwinParameter(parameter, biasFlags);
  const scaledConfidence = scaleConfidence(countryCode, fitzpatrickType, ageRange, latestObservation?.confidence || 0);
  const stability = getStabilityRequirements(parameter);
  const hasEnoughObservations = observations.length >= stability.minObservations;
  const monotonicity = checkMonotonicity(parameter, observations.map(o => o.value));
  
  let shouldUpdate = true;
  let recommendedAction: 'update' | 'delay' | 'freeze' | 'monitor' = 'update';
  let reason = '';

  if (!biasCheck.allowed) { shouldUpdate = false; recommendedAction = 'freeze'; reason = biasCheck.reason; }
  else if (!hasEnoughObservations) { shouldUpdate = false; recommendedAction = 'delay'; reason = `Need ${stability.minObservations} observations, have ${observations.length}`; }
  else if (scaledConfidence.delayRecommended) { shouldUpdate = false; recommendedAction = 'delay'; reason = scaledConfidence.delayReason || 'Low population reliability'; }
  else if (!monotonicity.passes) { shouldUpdate = false; recommendedAction = 'monitor'; reason = `${monotonicity.violations} monotonicity violations detected`; }
  else if (scaledConfidence.scaledConfidence < policy.confidenceThreshold) { shouldUpdate = false; recommendedAction = 'delay'; reason = `Confidence ${(scaledConfidence.scaledConfidence * 100).toFixed(0)}% below threshold ${(policy.confidenceThreshold * 100).toFixed(0)}%`; }
  else { reason = 'All governance checks passed'; }

  return {
    parameter, shouldUpdate, reason, confidence: scaledConfidence.scaledConfidence,
    governanceFactors: {
      biasFlags: biasFlags.filter(f => f.parameter === parameter),
      populationScaling: scaledConfidence,
      stabilityCheck: hasEnoughObservations,
      consistencyCheck: monotonicity.passes
    },
    recommendedAction, nextEvaluationAt: shouldUpdate ? undefined : new Date(Date.now() + 24 * 3600000).toISOString()
  };
}
