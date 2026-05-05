/**
 * Composite Score Node
 * Computes final composite indices from fused biomarker vector
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { FusionOutput, FusedFeature } from './FusionNode';
import { uiValueRanges } from './nodeConfig';

export interface CompositeScoreInput {
  fusedVector: Record<string, FusedFeature>;
  circadianStabilityIndex?: number;
  sleepDebtScore?: number;
  chronologicalAge?: number;
  sqiGlobal: number;
}

export interface CompositeScore {
  value: number;
  grade: 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Critical';
  confidence: number;
  contributors: { feature: string; contribution: number }[];
}

export interface CompositeScoreOutput {
  cardiometabolicScore: CompositeScore;
  stressRecoveryScore: CompositeScore;
  vascularAge: CompositeScore;
  cognitiveHealthScore: CompositeScore;
  electrolyteBalanceScore: CompositeScore;
  overallWellnessScore: CompositeScore;
}

export class CompositeScoreNode implements ProcessingNode<CompositeScoreInput, CompositeScoreOutput> {
  name = 'CompositeScoreNode';
  version = '2.0.0';

  async process(input: CompositeScoreInput, context: NodeContext): Promise<NodeResult<CompositeScoreOutput>> {
    const startTime = performance.now();
    
    // Compute each composite score
    const cardiometabolicScore = this.computeCardiometabolicScore(input);
    const stressRecoveryScore = this.computeStressRecoveryScore(input);
    const vascularAge = this.computeVascularAge(input, context);
    const cognitiveHealthScore = this.computeCognitiveHealthScore(input);
    const electrolyteBalanceScore = this.computeElectrolyteBalanceScore(input);
    
    // Compute overall wellness from all composites
    const overallWellnessScore = this.computeOverallWellness([
      cardiometabolicScore,
      stressRecoveryScore,
      cognitiveHealthScore,
      electrolyteBalanceScore,
    ]);
    
    // Average confidence across all scores
    const avgConfidence = [
      cardiometabolicScore.confidence,
      stressRecoveryScore.confidence,
      vascularAge.confidence,
      cognitiveHealthScore.confidence,
      electrolyteBalanceScore.confidence,
    ].reduce((a, b) => a + b, 0) / 5;
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        cardiometabolicScore,
        stressRecoveryScore,
        vascularAge,
        cognitiveHealthScore,
        electrolyteBalanceScore,
        overallWellnessScore,
      },
      confidence: avgConfidence,
      uncertainty: 1 - avgConfidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: false,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['fusedVector', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return 0.3;
  }

  private computeCardiometabolicScore(input: CompositeScoreInput): CompositeScore {
    const contributors: { feature: string; contribution: number }[] = [];
    let score = 75; // Baseline
    let totalWeight = 0;
    let weightedConfidence = 0;
    let hasAnyInput = false;
    
    // Blood pressure contribution (optimal: 120/80)
    const sbp = input.fusedVector?.sbp;
    const dbp = input.fusedVector?.dbp;
    if (sbp?.value && dbp?.value) {
      hasAnyInput = true;
      const bpOptimal = sbp.value <= 120 && dbp.value <= 80;
      const bpElevated = sbp.value > 140 || dbp.value > 90;
      const bpContribution = bpOptimal ? 10 : bpElevated ? -15 : 0;
      score += bpContribution;
      contributors.push({ feature: 'bloodPressure', contribution: bpContribution });
      totalWeight += (sbp.weight || 1) + (dbp.weight || 1);
      weightedConfidence += (sbp.adjustedConfidence || 0.5) + (dbp.adjustedConfidence || 0.5);
    }
    
    // Glucose contribution
    const glucose = input.fusedVector?.glucose;
    if (glucose?.value) {
      hasAnyInput = true;
      const glucoseOptimal = glucose.value >= 70 && glucose.value <= 100;
      const glucoseElevated = glucose.value > 126;
      const glucoseContribution = glucoseOptimal ? 8 : glucoseElevated ? -12 : 0;
      score += glucoseContribution;
      contributors.push({ feature: 'glucose', contribution: glucoseContribution });
      totalWeight += glucose.weight || 1;
      weightedConfidence += glucose.adjustedConfidence || 0.5;
    }
    
    // HbA1c contribution
    const hbA1c = input.fusedVector?.hbA1c;
    if (hbA1c?.value) {
      hasAnyInput = true;
      const hbA1cOptimal = hbA1c.value < 5.7;
      const hbA1cElevated = hbA1c.value > 6.5;
      const hbA1cContribution = hbA1cOptimal ? 7 : hbA1cElevated ? -10 : 0;
      score += hbA1cContribution;
      contributors.push({ feature: 'hbA1c', contribution: hbA1cContribution });
      totalWeight += hbA1c.weight || 1;
      weightedConfidence += hbA1c.adjustedConfidence || 0.5;
    }
    
    // Cholesterol contribution
    const cholesterol = input.fusedVector?.cholesterol;
    if (cholesterol?.value) {
      hasAnyInput = true;
      const cholOptimal = cholesterol.value < 200;
      const cholElevated = cholesterol.value > 240;
      const cholContribution = cholOptimal ? 5 : cholElevated ? -8 : 0;
      score += cholContribution;
      contributors.push({ feature: 'cholesterol', contribution: cholContribution });
      totalWeight += cholesterol.weight || 1;
      weightedConfidence += cholesterol.adjustedConfidence || 0.5;
    }
    
    // HRV contribution (higher = better cardiometabolic health)
    const hrv = input.fusedVector?.hrv_rmssd;
    if (hrv?.value) {
      hasAnyInput = true;
      const hrvContribution = (hrv.value - 40) / 60 * 10; // Scaled contribution
      score += clamp(-10, 10, hrvContribution);
      contributors.push({ feature: 'hrv', contribution: clamp(-10, 10, hrvContribution) });
      totalWeight += hrv.weight || 1;
      weightedConfidence += hrv.adjustedConfidence || 0.5;
    }
    
    // Return baseline with low confidence if no inputs available (prevents NaN)
    const avgConfidence = hasAnyInput && contributors.length > 0 
      ? weightedConfidence / contributors.length 
      : 0.3;
    
    return {
      value: clamp(0, 100, Math.round(score)),
      grade: this.getGrade(score),
      confidence: avgConfidence,
      contributors,
    };
  }

  private computeStressRecoveryScore(input: CompositeScoreInput): CompositeScore {
    const contributors: { feature: string; contribution: number }[] = [];
    let score = 70;
    let weightedConfidence = 0;
    let count = 0;
    
    // HRV is primary indicator (higher = better recovery)
    const hrv = input.fusedVector.hrv_rmssd;
    if (hrv) {
      const hrvContribution = (hrv.value - 30) / 70 * 25;
      score += clamp(-20, 25, hrvContribution);
      contributors.push({ feature: 'hrv', contribution: clamp(-20, 25, hrvContribution) });
      weightedConfidence += hrv.adjustedConfidence;
      count++;
    }
    
    // LF/HF ratio (lower = better parasympathetic / recovery)
    const lfHf = input.fusedVector.hrv_lfHf;
    if (lfHf) {
      const lfHfContribution = (2.0 - lfHf.value) / 2 * 15;
      score += clamp(-15, 15, lfHfContribution);
      contributors.push({ feature: 'lfHfRatio', contribution: clamp(-15, 15, lfHfContribution) });
      weightedConfidence += lfHf.adjustedConfidence;
      count++;
    }
    
    // Stress cognitive load (lower = better)
    const stressLoad = input.fusedVector.stressCognitiveLoad;
    if (stressLoad) {
      const stressContribution = (50 - stressLoad.value) / 50 * 15;
      score += clamp(-15, 15, stressContribution);
      contributors.push({ feature: 'stressLoad', contribution: clamp(-15, 15, stressContribution) });
      weightedConfidence += stressLoad.adjustedConfidence;
      count++;
    }
    
    // Fatigue (lower = better recovery capacity)
    const fatigue = input.fusedVector.fatigue;
    if (fatigue) {
      const fatigueContribution = (50 - fatigue.value) / 50 * 10;
      score += clamp(-10, 10, fatigueContribution);
      contributors.push({ feature: 'fatigue', contribution: clamp(-10, 10, fatigueContribution) });
      weightedConfidence += fatigue.adjustedConfidence;
      count++;
    }
    
    // Circadian stability bonus
    if (input.circadianStabilityIndex !== undefined) {
      const circadianContribution = (input.circadianStabilityIndex - 50) / 50 * 10;
      score += clamp(-5, 10, circadianContribution);
      contributors.push({ feature: 'circadianStability', contribution: clamp(-5, 10, circadianContribution) });
    }
    
    // Sleep debt penalty
    if (input.sleepDebtScore !== undefined) {
      const sleepContribution = -input.sleepDebtScore / 100 * 10;
      score += clamp(-10, 0, sleepContribution);
      contributors.push({ feature: 'sleepDebt', contribution: clamp(-10, 0, sleepContribution) });
    }
    
    const avgConfidence = count > 0 ? weightedConfidence / count : 0.5;
    
    return {
      value: clamp(0, 100, Math.round(score)),
      grade: this.getGrade(score),
      confidence: avgConfidence,
      contributors,
    };
  }

  private computeVascularAge(input: CompositeScoreInput, context: NodeContext): CompositeScore {
    const contributors: { feature: string; contribution: number }[] = [];
    let chronologicalAge = input.chronologicalAge || context.calibrationState.demographics?.age || 45;
    let vascularAge = chronologicalAge;
    let weightedConfidence = 0;
    let count = 0;
    
    // Blood pressure impact
    const sbp = input.fusedVector.sbp;
    if (sbp) {
      const bpAgeEffect = (sbp.value - 120) / 20 * 3; // +3 years per 20 mmHg above 120
      vascularAge += bpAgeEffect;
      contributors.push({ feature: 'bloodPressure', contribution: bpAgeEffect });
      weightedConfidence += sbp.adjustedConfidence;
      count++;
    }
    
    // HRV impact (lower HRV = older vascular age)
    const hrv = input.fusedVector.hrv_rmssd;
    if (hrv) {
      const hrvAgeEffect = (40 - hrv.value) / 20 * 2; // +2 years per 20ms below 40
      vascularAge += hrvAgeEffect;
      contributors.push({ feature: 'hrv', contribution: hrvAgeEffect });
      weightedConfidence += hrv.adjustedConfidence;
      count++;
    }
    
    // Cholesterol impact
    const cholesterol = input.fusedVector.cholesterol;
    if (cholesterol) {
      const cholAgeEffect = (cholesterol.value - 200) / 50 * 2;
      vascularAge += clamp(-3, 5, cholAgeEffect);
      contributors.push({ feature: 'cholesterol', contribution: clamp(-3, 5, cholAgeEffect) });
      weightedConfidence += cholesterol.adjustedConfidence;
      count++;
    }
    
    // Inflammation impact
    const crp = input.fusedVector.crpEstimate;
    if (crp) {
      const crpAgeEffect = crp.value / 10 * 2;
      vascularAge += clamp(0, 5, crpAgeEffect);
      contributors.push({ feature: 'inflammation', contribution: clamp(0, 5, crpAgeEffect) });
      weightedConfidence += crp.adjustedConfidence;
      count++;
    }
    
    const avgConfidence = count > 0 ? weightedConfidence / count : 0.5;
    const finalAge = clamp(18, 100, Math.round(vascularAge));
    const delta = finalAge - chronologicalAge;
    
    return {
      value: finalAge,
      grade: delta <= -5 ? 'Excellent' : delta <= 0 ? 'Good' : delta <= 5 ? 'Fair' : delta <= 10 ? 'Poor' : 'Critical',
      confidence: avgConfidence,
      contributors,
    };
  }

  private computeCognitiveHealthScore(input: CompositeScoreInput): CompositeScore {
    const contributors: { feature: string; contribution: number }[] = [];
    let score = 75;
    let weightedConfidence = 0;
    let count = 0;
    
    // Attention (higher = better)
    const attention = input.fusedVector.attention;
    if (attention) {
      const attentionContribution = (attention.value - 50) / 50 * 15;
      score += clamp(-15, 15, attentionContribution);
      contributors.push({ feature: 'attention', contribution: clamp(-15, 15, attentionContribution) });
      weightedConfidence += attention.adjustedConfidence;
      count++;
    }
    
    // Fatigue (lower = better)
    const fatigue = input.fusedVector.fatigue;
    if (fatigue) {
      const fatigueContribution = (50 - fatigue.value) / 50 * 12;
      score += clamp(-12, 12, fatigueContribution);
      contributors.push({ feature: 'fatigue', contribution: clamp(-12, 12, fatigueContribution) });
      weightedConfidence += fatigue.adjustedConfidence;
      count++;
    }
    
    // Stress cognitive load (lower = better)
    const stressLoad = input.fusedVector.stressCognitiveLoad;
    if (stressLoad) {
      const stressContribution = (50 - stressLoad.value) / 50 * 10;
      score += clamp(-10, 10, stressContribution);
      contributors.push({ feature: 'stressLoad', contribution: clamp(-10, 10, stressContribution) });
      weightedConfidence += stressLoad.adjustedConfidence;
      count++;
    }
    
    // HRV impact on cognition
    const hrv = input.fusedVector.hrv_rmssd;
    if (hrv) {
      const hrvContribution = (hrv.value - 35) / 65 * 8;
      score += clamp(-8, 8, hrvContribution);
      contributors.push({ feature: 'hrv', contribution: clamp(-8, 8, hrvContribution) });
      weightedConfidence += hrv.adjustedConfidence;
      count++;
    }
    
    // Inflammation impact (higher inflammation = cognitive impairment)
    const inflammation = input.fusedVector.inflammationProxy;
    if (inflammation) {
      const inflammationContribution = (50 - inflammation.value) / 50 * 5;
      score += clamp(-5, 5, inflammationContribution);
      contributors.push({ feature: 'inflammation', contribution: clamp(-5, 5, inflammationContribution) });
      weightedConfidence += inflammation.adjustedConfidence;
      count++;
    }
    
    const avgConfidence = count > 0 ? weightedConfidence / count : 0.5;
    
    return {
      value: clamp(0, 100, Math.round(score)),
      grade: this.getGrade(score),
      confidence: avgConfidence,
      contributors,
    };
  }

  private computeElectrolyteBalanceScore(input: CompositeScoreInput): CompositeScore {
    const contributors: { feature: string; contribution: number }[] = [];
    let score = 80;
    let weightedConfidence = 0;
    let count = 0;
    
    // Hydration index (50 = optimal)
    const hydration = input.fusedVector.hydrationIndex;
    if (hydration) {
      const hydrationContribution = -Math.abs(hydration.value - 50) / 50 * 15;
      score += hydrationContribution;
      contributors.push({ feature: 'hydration', contribution: hydrationContribution });
      weightedConfidence += hydration.adjustedConfidence;
      count++;
    }
    
    // Sodium (optimal: 136-145)
    const sodium = input.fusedVector.sodium;
    if (sodium) {
      const inRange = sodium.value >= 136 && sodium.value <= 145;
      const sodiumContribution = inRange ? 5 : -10;
      score += sodiumContribution;
      contributors.push({ feature: 'sodium', contribution: sodiumContribution });
      weightedConfidence += sodium.adjustedConfidence;
      count++;
    }
    
    // Potassium (optimal: 3.5-5.0)
    const potassium = input.fusedVector.potassium;
    if (potassium) {
      const inRange = potassium.value >= 3.5 && potassium.value <= 5.0;
      const potassiumContribution = inRange ? 5 : -10;
      score += potassiumContribution;
      contributors.push({ feature: 'potassium', contribution: potassiumContribution });
      weightedConfidence += potassium.adjustedConfidence;
      count++;
    }
    
    // Creatinine risk
    const creatinine = input.fusedVector.creatinineRisk;
    if (creatinine) {
      const creatContribution = creatinine.value <= 1.2 ? 5 : creatinine.value <= 1.5 ? 0 : -10;
      score += creatContribution;
      contributors.push({ feature: 'creatinine', contribution: creatContribution });
      weightedConfidence += creatinine.adjustedConfidence;
      count++;
    }
    
    const avgConfidence = count > 0 ? weightedConfidence / count : 0.5;
    
    return {
      value: clamp(0, 100, Math.round(score)),
      grade: this.getGrade(score),
      confidence: avgConfidence,
      contributors,
    };
  }

  private computeOverallWellness(scores: CompositeScore[]): CompositeScore {
    const validScores = scores.filter(s => s.confidence > 0.3);
    
    if (validScores.length === 0) {
      return {
        value: 70,
        grade: 'Fair',
        confidence: 0.3,
        contributors: [],
      };
    }
    
    // Weighted average by confidence
    let weightedSum = 0;
    let totalWeight = 0;
    const contributors: { feature: string; contribution: number }[] = [];
    
    validScores.forEach((score, index) => {
      const weight = score.confidence;
      weightedSum += score.value * weight;
      totalWeight += weight;
      contributors.push({
        feature: `composite_${index}`,
        contribution: (score.value - 70) * weight,
      });
    });
    
    const overall = totalWeight > 0 ? weightedSum / totalWeight : 70;
    const avgConfidence = validScores.reduce((sum, s) => sum + s.confidence, 0) / validScores.length;
    
    return {
      value: clamp(0, 100, Math.round(overall)),
      grade: this.getGrade(overall),
      confidence: avgConfidence,
      contributors,
    };
  }

  private getGrade(score: number): 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Critical' {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 55) return 'Fair';
    if (score >= 40) return 'Poor';
    return 'Critical';
  }
}
