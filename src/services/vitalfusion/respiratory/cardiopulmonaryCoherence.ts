/**
 * MODULE 5: Cardiopulmonary Coherence Scoring
 * Evaluates coherence between cardiac and respiratory parameters
 */

import { CardiopulmonaryCoherenceOutput, EffortClassification } from './types';

export class CardiopulmonaryCoherenceScorer {
  /**
   * Compute cardiopulmonary coherence score
   */
  score(
    heartRate: number,
    hrvRmssd: number,
    hrvSdnn: number,
    respiratoryRate: number,
    effortClassification: EffortClassification,
    spO2: number
  ): CardiopulmonaryCoherenceOutput {
    const penalties: string[] = [];
    
    // HR-RR coupling assessment
    const hrRrCoupling = this.assessHRRRCoupling(heartRate, respiratoryRate, penalties);
    
    // HRV-Respiratory alignment
    const hrvRespiratoryAlignment = this.assessHRVRespiratoryAlignment(
      hrvRmssd,
      hrvSdnn,
      respiratoryRate,
      penalties
    );
    
    // Effort-HR consistency
    const effortHrConsistency = this.assessEffortHRConsistency(
      effortClassification,
      heartRate,
      spO2,
      penalties
    );

    // Compute overall coherence score
    const coherenceScore = this.computeOverallCoherence(
      hrRrCoupling,
      hrvRespiratoryAlignment,
      effortHrConsistency,
      penalties
    );

    return {
      coherenceScore,
      hrRrCoupling,
      hrvRespiratoryAlignment,
      effortHrConsistency,
      penalties
    };
  }

  /**
   * Assess HR-RR coupling based on physiological relationships
   */
  private assessHRRRCoupling(
    heartRate: number,
    respiratoryRate: number,
    penalties: string[]
  ): number {
    // Normal HR:RR ratio is approximately 4-5:1
    const hrRrRatio = heartRate / respiratoryRate;
    const expectedRatioLow = 3.5;
    const expectedRatioHigh = 6;

    let coupling = 1.0;

    if (hrRrRatio < expectedRatioLow) {
      // HR too low relative to RR, or RR too high
      const deviation = (expectedRatioLow - hrRrRatio) / expectedRatioLow;
      coupling -= Math.min(0.4, deviation * 0.5);
      penalties.push('HR:RR ratio below expected range');
    } else if (hrRrRatio > expectedRatioHigh) {
      // HR too high relative to RR, or RR too low
      const deviation = (hrRrRatio - expectedRatioHigh) / expectedRatioHigh;
      coupling -= Math.min(0.3, deviation * 0.4);
      penalties.push('HR:RR ratio above expected range');
    }

    // Check for extreme values
    if (heartRate > 100 && respiratoryRate < 12) {
      coupling -= 0.2;
      penalties.push('Tachycardia with normal/low respiratory rate');
    }

    if (heartRate < 60 && respiratoryRate > 20) {
      coupling -= 0.15;
      penalties.push('Bradycardia with elevated respiratory rate');
    }

    return Math.max(0, coupling);
  }

  /**
   * Assess HRV-Respiratory alignment
   * RSA should create HRV patterns aligned with breathing
   */
  private assessHRVRespiratoryAlignment(
    hrvRmssd: number,
    hrvSdnn: number,
    respiratoryRate: number,
    penalties: string[]
  ): number {
    let alignment = 1.0;

    // Expected HRV decreases with faster respiratory rate
    // At RR=12, RMSSD should be ~40-60ms
    // At RR=20, RMSSD should be ~20-40ms
    const expectedRmssdBase = 50;
    const rrFactor = (respiratoryRate - 12) / 8; // Normalized factor for RR 12-20
    const expectedRmssd = expectedRmssdBase * (1 - rrFactor * 0.3);

    if (hrvRmssd < expectedRmssd * 0.3) {
      // Very low HRV - poor RSA
      alignment -= 0.3;
      penalties.push('HRV too low for respiratory pattern - weak RSA');
    } else if (hrvRmssd > expectedRmssd * 3) {
      // Very high HRV relative to breathing rate - possible arrhythmia
      alignment -= 0.2;
      penalties.push('HRV unusually high relative to respiratory rate');
    }

    // SDNN/RMSSD ratio check
    // Normal ratio is typically 1.5-2.5
    if (hrvSdnn > 0 && hrvRmssd > 0) {
      const ratio = hrvSdnn / hrvRmssd;
      if (ratio < 1.0 || ratio > 4.0) {
        alignment -= 0.15;
        penalties.push('SDNN/RMSSD ratio outside normal range');
      }
    }

    return Math.max(0, alignment);
  }

  /**
   * Assess effort-HR consistency
   */
  private assessEffortHRConsistency(
    effortClassification: EffortClassification,
    heartRate: number,
    spO2: number,
    penalties: string[]
  ): number {
    let consistency = 1.0;

    // Elevated effort should correlate with higher HR
    if (effortClassification === 'elevated') {
      if (heartRate < 70) {
        consistency -= 0.25;
        penalties.push('Elevated respiratory effort with low heart rate');
      }
      // Check SpO2 - elevated effort with normal SpO2 is less concerning
      if (spO2 < 94) {
        consistency -= 0.2;
        penalties.push('Low SpO2 with elevated respiratory effort');
      }
    }

    // Shallow breathing should not occur with high HR (unless anxiety)
    if (effortClassification === 'shallow') {
      if (heartRate > 100) {
        consistency -= 0.2;
        penalties.push('Shallow breathing with tachycardia');
      }
    }

    // Normal effort with extreme HR values is suspicious
    if (effortClassification === 'normal') {
      if (heartRate > 120) {
        consistency -= 0.15;
        penalties.push('Normal respiratory effort with high heart rate');
      }
    }

    return Math.max(0, consistency);
  }

  /**
   * Compute overall coherence score with penalty integration
   */
  private computeOverallCoherence(
    hrRrCoupling: number,
    hrvRespiratoryAlignment: number,
    effortHrConsistency: number,
    penalties: string[]
  ): number {
    // Weighted combination
    const baseScore = (
      hrRrCoupling * 0.35 +
      hrvRespiratoryAlignment * 0.35 +
      effortHrConsistency * 0.30
    );

    // Additional penalty for multiple violations
    const penaltyCount = penalties.length;
    const multiPenalty = Math.min(0.2, penaltyCount * 0.05);

    return Math.max(0, Math.min(1, baseScore - multiPenalty));
  }
}

export const cardiopulmonaryCoherenceScorer = new CardiopulmonaryCoherenceScorer();
