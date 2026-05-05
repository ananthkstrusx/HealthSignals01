/**
 * CPHI Risk Intelligence Engine
 * Rule-based risk scoring (replaces XGBoost with deterministic rules)
 * Estimates physiological risk probabilities for 4 domains
 */

import { PhysiologicalVitals } from '@/types/physiologicalVitals';
import { VSIResult, MBIResult, NRCResult } from './compositeIndices';

export interface RiskDomain {
  probability: number; // 0–1
  level: 'low' | 'moderate' | 'elevated' | 'high';
  factors: string[];
}

export interface RiskAssessmentResult {
  cardiovascular: RiskDomain;
  metabolic: RiskDomain;
  autonomic: RiskDomain;
  respiratory: RiskDomain;
  overallRisk: number; // 0–1
  timestamp: string;
}

export interface RiskInput {
  vitals: PhysiologicalVitals;
  vsi: VSIResult;
  mbi: MBIResult;
  nrc: NRCResult;
  baselineDeviations?: Record<string, number>; // metric → z-score
}

export function assessRisk(input: RiskInput): RiskAssessmentResult {
  const cardiovascular = assessCardiovascularRisk(input);
  const metabolic = assessMetabolicRisk(input);
  const autonomic = assessAutonomicRisk(input);
  const respiratory = assessRespiratoryRisk(input);

  const overallRisk = (
    cardiovascular.probability * 0.35 +
    metabolic.probability * 0.25 +
    autonomic.probability * 0.25 +
    respiratory.probability * 0.15
  );

  return {
    cardiovascular,
    metabolic,
    autonomic,
    respiratory,
    overallRisk,
    timestamp: new Date().toISOString(),
  };
}

function assessCardiovascularRisk(input: RiskInput): RiskDomain {
  const factors: string[] = [];
  let risk = 0;

  const { heartRate, hrvSDNN, hrvRMSSD } = input.vitals;

  if (heartRate > 100) { risk += 0.25; factors.push('Elevated resting heart rate'); }
  else if (heartRate > 90) { risk += 0.1; factors.push('Mildly elevated heart rate'); }

  if (heartRate < 50) { risk += 0.15; factors.push('Low resting heart rate'); }

  if (hrvSDNN < 30) { risk += 0.25; factors.push('Reduced heart rate variability'); }
  else if (hrvSDNN < 50) { risk += 0.1; factors.push('Below-average HRV'); }

  if (hrvRMSSD < 20) { risk += 0.15; factors.push('Reduced parasympathetic activity'); }

  if (input.vsi.score < 0.4) { risk += 0.15; factors.push('Low vital stability'); }

  const hrDev = input.baselineDeviations?.heartRate;
  if (hrDev && Math.abs(hrDev) > 2.0) { risk += 0.1; factors.push('Significant HR deviation from baseline'); }

  return { probability: Math.min(1, risk), level: getRiskLevel(risk), factors };
}

function assessMetabolicRisk(input: RiskInput): RiskDomain {
  const factors: string[] = [];
  let risk = 0;

  if (input.mbi.score < 0.4) { risk += 0.3; factors.push('Metabolic balance index indicates stress'); }
  else if (input.mbi.score < 0.6) { risk += 0.15; factors.push('Mild metabolic imbalance'); }

  if (input.mbi.perfusionStability < 0.3) { risk += 0.2; factors.push('Reduced perfusion stability'); }
  if (input.mbi.pulseAmplitudeConsistency < 0.3) { risk += 0.15; factors.push('Inconsistent pulse amplitude'); }

  const mbiDev = input.baselineDeviations?.mbi;
  if (mbiDev && mbiDev < -1.5) { risk += 0.1; factors.push('MBI trending below baseline'); }

  return { probability: Math.min(1, risk), level: getRiskLevel(risk), factors };
}

function assessAutonomicRisk(input: RiskInput): RiskDomain {
  const factors: string[] = [];
  let risk = 0;

  if (input.nrc.score < 0.35) { risk += 0.3; factors.push('Autonomic nervous system imbalance'); }
  else if (input.nrc.score < 0.5) { risk += 0.15; factors.push('Mild autonomic stress'); }

  if (input.nrc.coherenceRatio < 0.3) { risk += 0.2; factors.push('Sympathetic nervous system dominance'); }
  if (input.nrc.respirationCoupling < 0.3) { risk += 0.15; factors.push('Weak cardiorespiratory coupling'); }

  if (input.vitals.hrvRMSSD < 20 && input.nrc.score < 0.5) {
    risk += 0.1;
    factors.push('Combined HRV and autonomic stress');
  }

  return { probability: Math.min(1, risk), level: getRiskLevel(risk), factors };
}

function assessRespiratoryRisk(input: RiskInput): RiskDomain {
  const factors: string[] = [];
  let risk = 0;

  const { respirationRate } = input.vitals;

  if (respirationRate > 24) { risk += 0.25; factors.push('Elevated respiration rate'); }
  else if (respirationRate > 20) { risk += 0.1; factors.push('Mildly elevated breathing rate'); }

  if (respirationRate < 10) { risk += 0.2; factors.push('Low respiration rate'); }

  if (input.vsi.rrVariabilityNorm > 0.6) { risk += 0.15; factors.push('High respiratory variability'); }

  const rrDev = input.baselineDeviations?.respirationRate;
  if (rrDev && Math.abs(rrDev) > 2.0) { risk += 0.1; factors.push('Significant RR deviation from baseline'); }

  return { probability: Math.min(1, risk), level: getRiskLevel(risk), factors };
}

function getRiskLevel(probability: number): RiskDomain['level'] {
  if (probability >= 0.6) return 'high';
  if (probability >= 0.4) return 'elevated';
  if (probability >= 0.2) return 'moderate';
  return 'low';
}
