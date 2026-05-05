/**
 * MODULE 3: Respiratory Effort Index
 * Infers relative respiratory effort from signal characteristics
 */

import { RespiratoryEffortOutput, EffortClassification } from './types';

export class RespiratoryEffortAnalyzer {
  /**
   * Analyze respiratory effort from signal and HR data
   */
  analyze(
    respiratorySignal: number[],
    heartRate: number,
    hrvRmssd: number,
    signalQuality: number
  ): RespiratoryEffortOutput {
    if (respiratorySignal.length < 30) {
      return this.createDefaultResult();
    }

    // Amplitude variability analysis
    const amplitudeVariability = this.computeAmplitudeVariability(respiratorySignal);
    
    // Phase consistency (inspiratory vs expiratory)
    const phaseConsistency = this.computePhaseConsistency(respiratorySignal);
    
    // HR-respiration coupling strength
    const hrCouplingStrength = this.computeHRCoupling(respiratorySignal, heartRate, hrvRmssd);
    
    // Compute effort index
    const effortIndex = this.computeEffortIndex(amplitudeVariability, phaseConsistency, hrCouplingStrength);
    
    // Classify effort level
    const classification = this.classifyEffort(effortIndex, amplitudeVariability, signalQuality);

    return {
      effortIndex,
      classification,
      amplitudeVariability,
      phaseConsistency,
      hrCouplingStrength
    };
  }

  /**
   * Compute amplitude variability of respiratory signal
   */
  private computeAmplitudeVariability(signal: number[]): number {
    // Find local maxima and minima to compute breath amplitudes
    const amplitudes: number[] = [];
    
    for (let i = 5; i < signal.length - 5; i++) {
      const localMax = Math.max(...signal.slice(i - 5, i + 6));
      const localMin = Math.min(...signal.slice(i - 5, i + 6));
      
      if (signal[i] === localMax || signal[i] === localMin) {
        amplitudes.push(Math.abs(localMax - localMin));
      }
    }

    if (amplitudes.length < 2) {
      return 0.5;
    }

    // Coefficient of variation
    const mean = amplitudes.reduce((a, b) => a + b, 0) / amplitudes.length;
    if (mean < 1e-10) return 0.5;
    
    const variance = amplitudes.reduce((sum, a) => sum + Math.pow(a - mean, 2), 0) / amplitudes.length;
    const cv = Math.sqrt(variance) / mean;

    // Normalize to 0-1 (higher CV = more variable = potentially elevated effort)
    return Math.min(1, cv);
  }

  /**
   * Compute phase consistency between inspiratory and expiratory phases
   */
  private computePhaseConsistency(signal: number[]): number {
    // Detect zero crossings to estimate phase durations
    const zeroCrossings: number[] = [];
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    
    for (let i = 1; i < signal.length; i++) {
      if ((signal[i - 1] - mean) * (signal[i] - mean) < 0) {
        zeroCrossings.push(i);
      }
    }

    if (zeroCrossings.length < 4) {
      return 0.7; // Default moderate consistency
    }

    // Calculate phase durations
    const phaseDurations: number[] = [];
    for (let i = 1; i < zeroCrossings.length; i++) {
      phaseDurations.push(zeroCrossings[i] - zeroCrossings[i - 1]);
    }

    // Compute consistency as inverse of variation
    const meanDuration = phaseDurations.reduce((a, b) => a + b, 0) / phaseDurations.length;
    const variance = phaseDurations.reduce((sum, d) => sum + Math.pow(d - meanDuration, 2), 0) / phaseDurations.length;
    const cv = meanDuration > 0 ? Math.sqrt(variance) / meanDuration : 1;

    // Higher consistency = lower CV
    return Math.max(0, 1 - cv);
  }

  /**
   * Compute HR-respiration coupling strength (respiratory sinus arrhythmia indicator)
   */
  private computeHRCoupling(signal: number[], heartRate: number, hrvRmssd: number): number {
    // RSA typically causes 5-15% HR variation in healthy individuals
    // Higher HRV with normal HR suggests good cardiopulmonary coupling
    
    const expectedRSA = heartRate * 0.1; // 10% of HR
    const rsaIndicator = Math.min(1, hrvRmssd / expectedRSA);
    
    // Penalize if HR is too low or too high (abnormal coupling)
    let hrPenalty = 0;
    if (heartRate < 50 || heartRate > 100) {
      hrPenalty = 0.2;
    }

    return Math.max(0, rsaIndicator - hrPenalty);
  }

  /**
   * Compute overall effort index
   */
  private computeEffortIndex(
    amplitudeVariability: number,
    phaseConsistency: number,
    hrCouplingStrength: number
  ): number {
    // Effort is HIGH when:
    // - Amplitude is highly variable (breathing hard)
    // - Phase consistency is low (irregular breathing)
    // - HR coupling is weak (stress response)
    
    const variabilityContribution = amplitudeVariability * 0.4;
    const phaseContribution = (1 - phaseConsistency) * 0.35;
    const couplingContribution = (1 - hrCouplingStrength) * 0.25;

    return Math.min(1, variabilityContribution + phaseContribution + couplingContribution);
  }

  /**
   * Classify effort level based on computed metrics
   */
  private classifyEffort(
    effortIndex: number,
    amplitudeVariability: number,
    signalQuality: number
  ): EffortClassification {
    // Adjust thresholds based on signal quality
    const qualityFactor = signalQuality > 0.7 ? 1 : 1.2; // More conservative with lower quality
    
    if (effortIndex < 0.3 * qualityFactor && amplitudeVariability < 0.3) {
      return 'shallow';
    } else if (effortIndex > 0.6 * qualityFactor) {
      return 'elevated';
    }
    return 'normal';
  }

  /**
   * Create default result for insufficient data
   */
  private createDefaultResult(): RespiratoryEffortOutput {
    return {
      effortIndex: 0.5,
      classification: 'normal',
      amplitudeVariability: 0.5,
      phaseConsistency: 0.7,
      hrCouplingStrength: 0.6
    };
  }
}

export const respiratoryEffortAnalyzer = new RespiratoryEffortAnalyzer();
