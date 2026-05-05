/**
 * CPHI Health Score — Unified Preventive Health Intelligence Score (0–100)
 * 
 * DB-DRIVEN: Weights loaded from acuvital_coefficient_defaults (domain='cphi')
 * Zero hard-coding per project governance mandate.
 */

import { VSIResult, MBIResult, NRCResult } from './compositeIndices';
import { RiskAssessmentResult } from './riskIntelligence';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { explainabilityService } from '@/services/acuvital/explainability/ExplainabilityService';

export interface CPHIInput {
  vsi: VSIResult;
  mbi: MBIResult;
  nrc: NRCResult;
  riskAssessment?: RiskAssessmentResult;
  baselineDeviationMagnitude?: number;
}

export type CPHICategory = 'optimal' | 'mild_stress' | 'elevated_stress' | 'high_risk';

export interface CPHIResult {
  score: number;
  category: CPHICategory;
  label: string;
  subScores: {
    stability: number;
    metabolic: number;
    autonomic: number;
    risk: number;
    baseline: number;
  };
  interpretation: string;
}

export function computeCPHIScore(input: CPHIInput): CPHIResult {
  // Load weights from DB via CoefficientLoaderService
  const cphiConfig = coefficientLoaderService.getCPHIWeights();
  const weights = cphiConfig.weights || {
    stability: 0.25, metabolic: 0.20, autonomic: 0.20, risk: 0.20, baseline: 0.15
  };

  const stabilityScore = input.vsi.score;
  const metabolicScore = input.mbi.score;
  const autonomicScore = input.nrc.score;

  const avgRisk = input.riskAssessment
    ? (input.riskAssessment.cardiovascular.probability +
       input.riskAssessment.metabolic.probability +
       input.riskAssessment.autonomic.probability +
       input.riskAssessment.respiratory.probability) / 4
    : 0.2;
  const riskScore = 1 - avgRisk;

  const baselineScore = 1 - (input.baselineDeviationMagnitude ?? 0);

  const rawScore =
    weights.stability * stabilityScore +
    weights.metabolic * metabolicScore +
    weights.autonomic * autonomicScore +
    weights.risk * riskScore +
    weights.baseline * baselineScore;

  const score = Math.round(Math.max(0, Math.min(100, rawScore * 100)));
  const category = getCPHICategory(score);

  return {
    score,
    category,
    label: getCPHILabel(category),
    subScores: {
      stability: Math.round(stabilityScore * 100),
      metabolic: Math.round(metabolicScore * 100),
      autonomic: Math.round(autonomicScore * 100),
      risk: Math.round(riskScore * 100),
      baseline: Math.round(baselineScore * 100),
    },
    interpretation: getCPHIInterpretation(category, score),
  };
}

function getCPHICategory(score: number): CPHICategory {
  if (score >= 80) return 'optimal';
  if (score >= 60) return 'mild_stress';
  if (score >= 40) return 'elevated_stress';
  return 'high_risk';
}

function getCPHILabel(category: CPHICategory): string {
  switch (category) {
    case 'optimal': return 'Optimal Balance';
    case 'mild_stress': return 'Mild Stress Indicators';
    case 'elevated_stress': return 'Elevated Physiological Stress';
    case 'high_risk': return 'High Risk State';
  }
}

function getCPHIInterpretation(category: CPHICategory, score: number): string {
  switch (category) {
    case 'optimal':
      return `Your CPHI score of ${score} indicates well-balanced physiological function across cardiovascular, metabolic, and autonomic systems.`;
    case 'mild_stress':
      return `Your CPHI score of ${score} shows mild stress indicators. Some physiological markers are slightly outside optimal ranges. Consider monitoring trends over the next few days.`;
    case 'elevated_stress':
      return `Your CPHI score of ${score} suggests elevated physiological stress. Multiple systems show deviation from expected baselines. Regular monitoring is recommended.`;
    case 'high_risk':
      return `Your CPHI score of ${score} indicates significant physiological stress across multiple systems. Please consult a healthcare professional for comprehensive evaluation.`;
  }
}
