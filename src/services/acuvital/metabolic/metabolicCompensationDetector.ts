/**
 * AcuVital One — Cross-Metabolic Compensation Detector
 * 
 * Detects hidden risk states by cross-referencing metabolic signals with Hb intelligence:
 * - Normal glucose + high fatigue
 * - Normal Hb proxy + low HRV
 * - Stable activity + poor recovery
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { HbIntelligenceResult } from '../hb/hbTypes';
import type {
  MetabolicFeatureVector,
  MetabolicCompensationState,
  GlucoseIntelligenceResult,
} from './metabolicTypes';

export function detectMetabolicCompensation(
  features: MetabolicFeatureVector,
  glucoseResult: GlucoseIntelligenceResult,
  hbIntelligence?: HbIntelligenceResult,
): MetabolicCompensationState {
  const signals: string[] = [];
  let hiddenRiskScore = 0;
  let riskCase: MetabolicCompensationState['riskCase'] = 'none';

  // Case 1: Normal glucose + high fatigue
  if (
    glucoseResult.trend === 'Stable' &&
    hbIntelligence?.fatigueIndex.classification === 'High'
  ) {
    hiddenRiskScore += 0.4;
    signals.push('glucose_stable_but_fatigue_high');
    riskCase = 'glucose_normal_fatigue_high';
  }

  // Case 2: Normal Hb proxy + low HRV
  if (
    hbIntelligence?.riskClassification.level === 'Normal' &&
    features.hrv.rmssd < 20
  ) {
    hiddenRiskScore += 0.35;
    signals.push('hb_normal_but_hrv_critically_low');
    if (riskCase === 'none') riskCase = 'hb_normal_hrv_low';
  }

  // Case 3: Stable activity + poor recovery
  if (
    features.metabolicProxies.postActivityResponse < 0.3 &&
    hbIntelligence?.recoveryEfficiency.classification === 'Impaired'
  ) {
    hiddenRiskScore += 0.3;
    signals.push('stable_activity_poor_recovery');
    if (riskCase === 'none') riskCase = 'activity_stable_recovery_poor';
  }

  // Stress contribution
  if (features.hrv.stressIndex > 0.7) {
    hiddenRiskScore += 0.15;
    signals.push('elevated_stress_index');
  }

  const clamped = Math.max(0, Math.min(1, hiddenRiskScore));
  const bandHalf = 0.1;

  return {
    compensationDetected: clamped > 0.3,
    hiddenRiskScore: {
      classification: clamped > 0.5 ? 'High' : clamped > 0.25 ? 'Moderate' : 'Low',
      value: clamped,
      valueRange: {
        min: Math.max(0, clamped - bandHalf),
        max: Math.min(1, clamped + bandHalf),
      },
      displayRange: `${Math.max(0, clamped - bandHalf).toFixed(1)}–${Math.min(1, clamped + bandHalf).toFixed(1)}`,
      confidence: 0.60,
    },
    contributingSignals: signals,
    riskCase,
  };
}
