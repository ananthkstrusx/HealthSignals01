/**
 * Module 3: Physiological Coherence Engine
 * 
 * Formula: PCS = 1 − Mean(Penalty_i)
 * Where Penalty_i is applied when inter-parameter relationships violate known physiological constraints
 * 
 * Validates inter-parameter consistency without modifying raw estimates
 * Reduces confidence when multi-parameter relationships are implausible
 */

import type { PhysiologicalCoherenceScore, CoherencePenalty, VitalsInput } from './types';

// Physiological relationship rules
interface CoherenceRule {
  name: string;
  description: string;
  validate: (vitals: VitalsInput) => { valid: boolean; penalty: number; reason?: string };
}

const COHERENCE_RULES: CoherenceRule[] = [
  {
    name: 'HR-HRV Inverse Relationship',
    description: 'Higher HR typically correlates with lower HRV',
    validate: (v) => {
      if (!v.heartRate || !v.hrv) return { valid: true, penalty: 0 };
      // High HR (>100) with very high HRV (>80) is physiologically unusual
      if (v.heartRate > 100 && v.hrv > 80) {
        return { valid: false, penalty: 0.3, reason: 'High HR with unusually high HRV' };
      }
      // Very low HR (<50) with very low HRV (<15) in resting state
      if (v.heartRate < 50 && v.hrv < 15) {
        return { valid: false, penalty: 0.2, reason: 'Low HR with very low HRV' };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'HR-RR Coupling',
    description: 'Heart rate and respiratory rate should be physiologically coupled',
    validate: (v) => {
      if (!v.heartRate || !v.respiratoryRate) return { valid: true, penalty: 0 };
      // HR:RR ratio typically 4:1 to 6:1 at rest
      const ratio = v.heartRate / v.respiratoryRate;
      if (ratio < 2 || ratio > 10) {
        return { valid: false, penalty: 0.25, reason: `Unusual HR:RR ratio (${ratio.toFixed(1)})` };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'SpO2-HR Relationship',
    description: 'Low SpO2 typically triggers compensatory HR increase',
    validate: (v) => {
      if (!v.spO2 || !v.heartRate) return { valid: true, penalty: 0 };
      // Low SpO2 (<92%) with low HR (<60) is concerning
      if (v.spO2 < 92 && v.heartRate < 60) {
        return { valid: false, penalty: 0.35, reason: 'Low SpO2 without compensatory HR increase' };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'BP Systolic-Diastolic Relationship',
    description: 'Systolic must exceed diastolic with reasonable pulse pressure',
    validate: (v) => {
      if (!v.systolicBP || !v.diastolicBP) return { valid: true, penalty: 0 };
      const pulsePressure = v.systolicBP - v.diastolicBP;
      // Pulse pressure should be 30-60 mmHg typically
      if (pulsePressure < 20) {
        return { valid: false, penalty: 0.4, reason: 'Abnormally narrow pulse pressure' };
      }
      if (pulsePressure > 80) {
        return { valid: false, penalty: 0.3, reason: 'Abnormally wide pulse pressure' };
      }
      if (v.diastolicBP >= v.systolicBP) {
        return { valid: false, penalty: 0.5, reason: 'Diastolic exceeds systolic' };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'HR-BP Physiological Range',
    description: 'Extreme HR should have corresponding BP changes',
    validate: (v) => {
      if (!v.heartRate || !v.systolicBP) return { valid: true, penalty: 0 };
      // Very high HR (>150) typically raises systolic
      if (v.heartRate > 150 && v.systolicBP < 100) {
        return { valid: false, penalty: 0.25, reason: 'High HR with low systolic BP' };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'Respiratory Rate Bounds',
    description: 'Respiratory rate should be within physiological limits',
    validate: (v) => {
      if (!v.respiratoryRate) return { valid: true, penalty: 0 };
      if (v.respiratoryRate < 8 || v.respiratoryRate > 40) {
        return { valid: false, penalty: 0.3, reason: 'Respiratory rate outside physiological range' };
      }
      return { valid: true, penalty: 0 };
    }
  },
  {
    name: 'SpO2 Critical Threshold',
    description: 'SpO2 values should be physiologically plausible',
    validate: (v) => {
      if (!v.spO2) return { valid: true, penalty: 0 };
      if (v.spO2 > 100) {
        return { valid: false, penalty: 0.4, reason: 'SpO2 exceeds 100%' };
      }
      if (v.spO2 < 70) {
        return { valid: false, penalty: 0.35, reason: 'SpO2 critically low' };
      }
      return { valid: true, penalty: 0 };
    }
  }
];

import { calculateCoherenceReward } from './scientificBonuses';

// Extended interface for enhanced PCS output
export interface EnhancedPhysiologicalCoherenceScore extends PhysiologicalCoherenceScore {
  coherenceReward: number;
  totalRules: number;
}

/**
 * Compute Physiological Coherence Score with scientific reward system
 * 
 * Enhancement: Positive reward when ALL physiological rules are satisfied
 * Justification: High inter-parameter coherence indicates reliable measurement
 */
export function computePhysiologicalCoherence(
  vitals: VitalsInput
): EnhancedPhysiologicalCoherenceScore {
  const penalties: CoherencePenalty[] = [];
  let validatedRelationships = 0;
  let violatedRelationships = 0;

  for (const rule of COHERENCE_RULES) {
    const result = rule.validate(vitals);
    
    if (result.penalty > 0) {
      violatedRelationships++;
      penalties.push({
        relationship: rule.name,
        severity: result.penalty,
        description: result.reason || rule.description
      });
    } else {
      validatedRelationships++;
    }
  }

  // Calculate coherence reward (scientific enhancement)
  const coherenceReward = calculateCoherenceReward({
    rulesValidated: validatedRelationships,
    totalRules: COHERENCE_RULES.length
  });

  // Base PCS Formula: 1 − Mean(Penalty_i)
  const totalPenalty = penalties.reduce((sum, p) => sum + p.severity, 0);
  const meanPenalty = penalties.length > 0 ? totalPenalty / COHERENCE_RULES.length : 0;
  const baseScore = Math.max(0, Math.min(1, 1 - meanPenalty));
  
  // Apply coherence reward to enhance score
  const enhancedScore = baseScore * (1 + coherenceReward);
  const finalScore = Math.max(0, Math.min(1, enhancedScore));

  return {
    score: Math.round(finalScore * 100) / 100,
    penalties,
    validatedRelationships,
    violatedRelationships,
    coherenceReward: Math.round(coherenceReward * 100) / 100,
    totalRules: COHERENCE_RULES.length
  };
}

/**
 * Get coherence feedback for user guidance
 */
export function getCoherenceFeedback(coherence: EnhancedPhysiologicalCoherenceScore): string[] {
  const feedback: string[] = [];
  
  if (coherence.score >= 0.9) {
    feedback.push('Excellent physiological coherence - all vital signs are consistent.');
  } else if (coherence.score < 0.7) {
    feedback.push('Some vital sign readings may be inconsistent. Consider rescanning in better conditions.');
  }
  
  for (const penalty of coherence.penalties) {
    if (penalty.severity >= 0.3) {
      feedback.push(`Note: ${penalty.description}`);
    }
  }
  
  return feedback;
}
