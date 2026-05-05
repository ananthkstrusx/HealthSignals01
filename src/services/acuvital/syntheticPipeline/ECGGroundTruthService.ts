/**
 * ECG Ground Truth Service
 * Generates latent ECG data for synthetic individuals
 * 
 * CRITICAL: ECG data is latent_only=true, never exposed to inference
 */

import { SeededRandom } from '@/services/vitalfusion/syntheticSeededRandom';
import {
  SyntheticIndividual,
  ECGGroundTruth,
  ECGDerivedLabels,
  ArrhythmiaEpisode,
  RhythmType,
  RHYTHM_DISTRIBUTION,
  VALIDATION_CONSTRAINTS,
} from '@/types/syntheticPipelineTypes';

export interface ECGGenerationConfig {
  durationSeconds: number;
  samplingRateHz: number;
  seed: number;
}

const DEFAULT_ECG_CONFIG: ECGGenerationConfig = {
  durationSeconds: 300, // 5 minutes
  samplingRateHz: 250,
  seed: 42,
};

export class ECGGroundTruthService {
  private config: ECGGenerationConfig;

  constructor(config: Partial<ECGGenerationConfig> = {}) {
    this.config = { ...DEFAULT_ECG_CONFIG, ...config };
  }

  /**
   * Generate ECG ground truth for an individual
   */
  generateECG(individual: SyntheticIndividual): ECGGroundTruth {
    const rng = new SeededRandom(individual.seed + this.config.seed);
    
    // Determine baseline rhythm based on demographics and conditions
    const baselineRhythm = this.selectBaselineRhythm(individual, rng);
    
    // Generate RR intervals
    const rrIntervals = this.generateRRIntervals(individual, baselineRhythm, rng);
    
    // Generate arrhythmia episodes (episodic, time-bounded)
    const arrhythmiaEpisodes = this.generateArrhythmiaEpisodes(individual, rrIntervals.length, rng);
    
    // Apply arrhythmia effects to RR intervals
    this.applyArrhythmiaEffects(rrIntervals, arrhythmiaEpisodes, rng);
    
    // Generate ECG morphology parameters
    const { qtInterval, qtcInterval, prInterval, qrsDuration } = this.generateMorphology(individual, rng);
    
    return {
      individualId: individual.id,
      latentOnly: true,
      rrIntervals,
      qtInterval,
      qtcInterval,
      prInterval,
      qrsDuration,
      baselineRhythm,
      arrhythmiaEpisodes,
      signalQuality: rng.range(0.7, 0.99),
      noiseLevel: rng.range(0.01, 0.15),
    };
  }

  /**
   * Derive gold-standard HR/HRV labels from ECG
   * Now includes HR stability metrics for hemodynamic state detection
   */
  deriveLabels(ecg: ECGGroundTruth): ECGDerivedLabels & { hrStability?: { rollingRange: number; rollingSD: number; isStable: boolean } } {
    const rrMs = ecg.rrIntervals;
    
    // Calculate HR variants
    const instantHR = this.calculateInstantHR(rrMs);
    const restingHR = this.calculateRestingHR(rrMs);
    const rollingHR = this.calculateRollingHR(rrMs);
    
    // Calculate HRV metrics
    const { sdnn, rmssd, pnn50, lfHfRatio } = this.calculateHRVMetrics(rrMs);
    
    // Validate resting HR range
    const isValidRestingHR = restingHR >= VALIDATION_CONSTRAINTS.restingHRMin && 
                             restingHR <= VALIDATION_CONSTRAINTS.restingHRMax;
    
    // NEW: Calculate HR stability for hemodynamic state detection
    const hrStability = this.calculateHRStabilityLabel(rrMs);
    
    return {
      individualId: ecg.individualId,
      ecgId: `ecg_${ecg.individualId}`,
      instantHR,
      restingHR,
      rollingHR,
      sdnn,
      rmssd,
      pnn50,
      lfHfRatio,
      isValidRestingHR,
      hrStability, // NEW: Added HR stability metrics
    };
  }

  private selectBaselineRhythm(individual: SyntheticIndividual, rng: SeededRandom): RhythmType {
    // Direct condition-to-rhythm mapping (takes priority)
    if (individual.conditions.includes('atrial_fibrillation')) return 'afib';
    if (individual.conditions.includes('bradycardia')) return 'brady';
    if (individual.conditions.includes('tachycardia')) return 'tachy';
    
    // Adjust rhythm probabilities based on age and conditions
    const adjustedDistribution = { ...RHYTHM_DISTRIBUTION };
    
    // Age > 55 increases arrhythmia probability
    if (individual.ageExact > 55) {
      const ageBoost = (individual.ageExact - 55) / 100;
      adjustedDistribution.afib = Math.min(0.15, adjustedDistribution.afib + ageBoost);
      adjustedDistribution.pac = Math.min(0.10, adjustedDistribution.pac + ageBoost / 2);
      adjustedDistribution.pvc = Math.min(0.10, adjustedDistribution.pvc + ageBoost / 2);
      adjustedDistribution.nsr -= ageBoost * 2;
    }
    
    // Hypertension increases arrhythmia probability
    if (individual.conditions.includes('hypertension')) {
      adjustedDistribution.afib *= 1.5;
      adjustedDistribution.nsr -= 0.05;
    }
    
    // Diabetes increases arrhythmia probability
    if (individual.conditions.includes('type2_diabetes')) {
      adjustedDistribution.pvc *= 1.3;
      adjustedDistribution.nsr -= 0.03;
    }
    
    // Heart failure increases arrhythmia probability
    if (individual.conditions.includes('heart_failure')) {
      adjustedDistribution.afib *= 1.4;
      adjustedDistribution.pvc *= 1.5;
      adjustedDistribution.nsr -= 0.06;
    }
    
    // Normalize
    const total = Object.values(adjustedDistribution).reduce((a, b) => a + b, 0);
    const types = Object.keys(adjustedDistribution) as RhythmType[];
    const weights = Object.values(adjustedDistribution).map(w => w / total);
    
    return rng.weightedPick(types, weights);
  }

  private generateRRIntervals(
    individual: SyntheticIndividual,
    rhythm: RhythmType,
    rng: SeededRandom
  ): number[] {
    const intervals: number[] = [];
    const totalBeats = Math.floor(this.config.durationSeconds * 70 / 60); // ~70 bpm baseline
    
    // Base RR interval in ms
    let baseRR: number;
    switch (rhythm) {
      case 'brady':
        baseRR = rng.range(1000, 1500); // 40-60 bpm
        break;
      case 'tachy':
        baseRR = rng.range(400, 600); // 100-150 bpm
        break;
      default:
        baseRR = rng.range(700, 1100); // 55-85 bpm
    }
    
    // Age affects HR
    if (individual.ageExact > 60) {
      baseRR *= 1.1; // Slower with age
    }
    
    // Disease-specific HR shifts (applied to non-rhythm-override conditions)
    if (rhythm !== 'brady' && rhythm !== 'tachy') {
      let hrShift = 0;
      if (individual.conditions.includes('copd')) hrShift += rng.range(10, 20);
      if (individual.conditions.includes('anemia')) hrShift += rng.range(10, 20);
      if (individual.conditions.includes('heart_failure')) hrShift += rng.range(5, 15);
      if (individual.conditions.includes('ckd')) hrShift += rng.range(5, 10);
      if (individual.conditions.includes('hypoglycemia')) hrShift += rng.range(10, 20);
      if (hrShift > 0) {
        // Convert HR shift to RR: shorter RR = faster HR
        const currentHR = 60000 / baseRR;
        const newHR = Math.min(180, currentHR + hrShift);
        baseRR = 60000 / newHR;
      }
    }
    
    // Generate intervals with physiological variability
    for (let i = 0; i < totalBeats; i++) {
      // Natural HRV
      const variability = rng.gaussian(0, baseRR * 0.05);
      let rr = baseRR + variability;
      
      // Respiratory sinus arrhythmia (3-6 second cycles)
      const respiratoryPhase = Math.sin(2 * Math.PI * i / 20);
      rr += respiratoryPhase * baseRR * 0.03;
      
      // Clamp to physiological range
      rr = Math.max(300, Math.min(2000, rr));
      
      intervals.push(Math.round(rr));
    }
    
    return intervals;
  }

  private generateArrhythmiaEpisodes(
    individual: SyntheticIndividual,
    totalBeats: number,
    rng: SeededRandom
  ): ArrhythmiaEpisode[] {
    const episodes: ArrhythmiaEpisode[] = [];
    
    // Probability of having any episode
    let episodeProbability = 0.1;
    if (individual.ageExact > 55) episodeProbability += 0.1;
    if (individual.conditions.includes('hypertension')) episodeProbability += 0.1;
    if (individual.conditions.includes('type2_diabetes')) episodeProbability += 0.05;
    
    // Number of episodes (0-3)
    const numEpisodes = rng.bool(episodeProbability) ? rng.int(1, 3) : 0;
    
    for (let i = 0; i < numEpisodes; i++) {
      // Random arrhythmia type (excluding NSR)
      const arrhythmiaTypes: RhythmType[] = ['pac', 'pvc', 'afib', 'flutter', 'svt', 'ventricular_ectopy'];
      const type = rng.pick(arrhythmiaTypes);
      
      // Episode timing (time-bounded)
      const startIndex = rng.int(0, Math.max(0, totalBeats - 50));
      const duration = rng.int(5, 50); // 5-50 beats
      const endIndex = Math.min(totalBeats - 1, startIndex + duration);
      
      // Episode duration in ms (approximate)
      const durationMs = duration * 800; // ~800ms per beat average
      
      episodes.push({
        type,
        startIndex,
        endIndex,
        durationMs,
        confidence: rng.range(0.7, 0.95),
      });
    }
    
    // Sort by start index
    episodes.sort((a, b) => a.startIndex - b.startIndex);
    
    return episodes;
  }

  private applyArrhythmiaEffects(
    rrIntervals: number[],
    episodes: ArrhythmiaEpisode[],
    rng: SeededRandom
  ): void {
    for (const episode of episodes) {
      for (let i = episode.startIndex; i <= episode.endIndex && i < rrIntervals.length; i++) {
        switch (episode.type) {
          case 'pac':
          case 'pvc':
            // Premature beat followed by compensatory pause
            if (rng.bool(0.3)) {
              rrIntervals[i] *= 0.7; // Early beat
              if (i + 1 < rrIntervals.length) {
                rrIntervals[i + 1] *= 1.3; // Compensatory pause
              }
            }
            break;
          case 'afib':
            // Irregularly irregular
            rrIntervals[i] *= rng.range(0.6, 1.4);
            break;
          case 'flutter':
            // Regular but fast
            rrIntervals[i] = rng.range(250, 350);
            break;
          case 'svt':
            // Very fast regular
            rrIntervals[i] = rng.range(300, 450);
            break;
          case 'ventricular_ectopy':
            // Wide complex, irregular
            rrIntervals[i] *= rng.range(0.5, 1.2);
            break;
        }
      }
    }
  }

  private generateMorphology(
    individual: SyntheticIndividual,
    rng: SeededRandom
  ): { qtInterval: number; qtcInterval: number; prInterval: number; qrsDuration: number } {
    // Normal ranges
    let prInterval = rng.range(120, 200); // 120-200 ms
    let qrsDuration = rng.range(80, 110); // 80-110 ms
    
    // QT depends on HR
    const baseQT = rng.range(350, 450);
    let qtInterval = baseQT;
    
    // QTc (Bazett's formula approximation)
    const avgRR = 850; // Approximate
    let qtcInterval = qtInterval / Math.sqrt(avgRR / 1000);
    
    // Age effects
    if (individual.ageExact > 65) {
      prInterval *= 1.1;
    }
    
    // Condition effects
    if (individual.conditions.includes('hypertension')) {
      qrsDuration *= 1.05;
    }
    
    // Heart failure → prolonged QRS
    if (individual.conditions.includes('heart_failure')) {
      qrsDuration *= 1.12;
    }
    
    // CKD → prolonged QT
    if (individual.conditions.includes('ckd')) {
      qtInterval *= 1.08;
      qtcInterval *= 1.08;
    }
    
    // AFib → absent P-wave proxy (flatten PR)
    if (individual.conditions.includes('atrial_fibrillation')) {
      prInterval = rng.range(80, 120); // Shortened/absent P-wave
    }
    
    return {
      qtInterval: Math.round(qtInterval),
      qtcInterval: Math.round(qtcInterval),
      prInterval: Math.round(prInterval),
      qrsDuration: Math.round(qrsDuration),
    };
  }

  private calculateInstantHR(rrMs: number[]): number {
    if (rrMs.length === 0) return 0;
    const lastRR = rrMs[rrMs.length - 1];
    return Math.round(60000 / lastRR);
  }

  private calculateRestingHR(rrMs: number[]): number {
    if (rrMs.length === 0) return 0;
    
    // Use lowest 20% of intervals (resting periods)
    const sorted = [...rrMs].sort((a, b) => b - a); // Longest first (lowest HR)
    const restingSlice = sorted.slice(0, Math.floor(sorted.length * 0.2));
    const avgRR = restingSlice.reduce((a, b) => a + b, 0) / restingSlice.length;
    
    return Math.round(60000 / avgRR);
  }

  private calculateRollingHR(rrMs: number[]): number {
    if (rrMs.length === 0) return 0;
    
    // Last 30 seconds (~35 beats at 70 bpm)
    const windowSize = Math.min(35, rrMs.length);
    const recentRR = rrMs.slice(-windowSize);
    const avgRR = recentRR.reduce((a, b) => a + b, 0) / recentRR.length;
    
    return Math.round(60000 / avgRR);
  }

  private calculateHRVMetrics(rrMs: number[]): {
    sdnn: number;
    rmssd: number;
    pnn50: number;
    lfHfRatio: number;
  } {
    if (rrMs.length < 10) {
      return { sdnn: 0, rmssd: 0, pnn50: 0, lfHfRatio: 1 };
    }
    
    // SDNN: Standard deviation of NN intervals
    const mean = rrMs.reduce((a, b) => a + b, 0) / rrMs.length;
    const squaredDiffs = rrMs.map(rr => Math.pow(rr - mean, 2));
    const sdnn = Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / rrMs.length);
    
    // RMSSD: Root mean square of successive differences
    const successiveDiffs: number[] = [];
    for (let i = 1; i < rrMs.length; i++) {
      successiveDiffs.push(rrMs[i] - rrMs[i - 1]);
    }
    const squaredSuccDiffs = successiveDiffs.map(d => d * d);
    const rmssd = Math.sqrt(squaredSuccDiffs.reduce((a, b) => a + b, 0) / successiveDiffs.length);
    
    // pNN50: Percentage of successive differences > 50ms
    const over50 = successiveDiffs.filter(d => Math.abs(d) > 50).length;
    const pnn50 = (over50 / successiveDiffs.length) * 100;
    
    // LF/HF ratio (simplified estimate based on RMSSD)
    // Higher RMSSD = higher vagal tone = lower LF/HF
    const lfHfRatio = Math.max(0.5, Math.min(5, 2.5 - (rmssd - 30) / 40));
    
    return {
      sdnn: Math.round(sdnn * 10) / 10,
      rmssd: Math.round(rmssd * 10) / 10,
      pnn50: Math.round(pnn50 * 10) / 10,
      lfHfRatio: Math.round(lfHfRatio * 100) / 100,
    };
  }

  /**
   * Calculate HR stability metrics for ground truth
   * Per spec Part I, Section 2A
   */
  private calculateHRStabilityLabel(rrIntervals: number[]): { rollingRange: number; rollingSD: number; isStable: boolean } {
    if (rrIntervals.length < 10) {
      return { rollingRange: 0, rollingSD: 0, isStable: true };
    }
    
    // Convert RR intervals to HR values
    const hrs = rrIntervals.map(rr => 60000 / rr);
    
    // Rolling window (simulating last 5 scans worth of beats ~30 beats)
    const windowSize = Math.min(30, hrs.length);
    const recentHRs = hrs.slice(-windowSize);
    
    // Calculate range and SD
    const range = Math.max(...recentHRs) - Math.min(...recentHRs);
    const mean = recentHRs.reduce((a, b) => a + b, 0) / recentHRs.length;
    const variance = recentHRs.reduce((sum, hr) => sum + Math.pow(hr - mean, 2), 0) / recentHRs.length;
    const sd = Math.sqrt(variance);
    
    return {
      rollingRange: Math.round(range * 10) / 10,
      rollingSD: Math.round(sd * 100) / 100,
      isStable: range <= 8 && sd <= 2.5, // Per spec Section 2A
    };
  }
}

/**
 * Create ECG service with default config
 */
export function createECGService(config?: Partial<ECGGenerationConfig>): ECGGroundTruthService {
  return new ECGGroundTruthService(config);
}
