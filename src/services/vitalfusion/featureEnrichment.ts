/**
 * LF-008: Feature Enrichment & Interaction Layer
 * Expands feature set with rPPG, temporal, patient metadata, and cross-features
 */

import { SyntheticBiomarkerSample } from './syntheticDataService';

export interface EnrichedFeatures {
  // Original rPPG features
  greenChannelMean: number;
  redChannelStd: number;
  perfusionIndex: number;
  temperatureOffset: number;
  heartRate: number;
  hrv: number;
  hrvVariability: number;
  facialRednessIndex: number;
  lowFreqHRVRatio: number;
  perfusionVariability: number;
  hydrationScore: number;
  spO2Variance: number;

  // HRV features (time-domain)
  sdnn: number; // Standard deviation of NN intervals
  rmssd: number; // Root mean square of successive differences
  pnn50: number; // Percentage of successive NN intervals > 50ms

  // HRV features (frequency-domain)
  lfPower: number; // Low frequency power (0.04-0.15 Hz)
  hfPower: number; // High frequency power (0.15-0.4 Hz)
  lfhfRatio: number; // LF/HF ratio

  // Pulse wave features
  pulseAmplitude: number;
  pulseRiseTime: number;
  pulseDecayTime: number;
  pulseSymmetry: number;
  augmentationIndex: number;

  // Motion/quality metrics
  frameMotionMean: number;
  frameMotionStd: number;
  signalNoiseRatio: number;
  trackingStability: number;

  // Patient covariates
  age: number;
  sex: number; // 0 for F, 1 for M
  bmi?: number;
  fitzpatrickType: number;

  // Comorbidity flags (binary)
  hasDiabetes: number;
  hasHypertension: number;
  hasInflammation: number;
  hasRenalImpairment: number;

  // Interaction features
  age_hr: number;
  age_hrv: number;
  bmi_perfusion?: number;
  hr_temp: number;
  hrv_crp_proxy: number;
  glucose_hba1c_proxy: number;
  perfusion_hemoglobin_proxy: number;

  // Temporal features
  circadianPhase: number; // Time of day normalized
  measurementDuration: number;

  // Cognitive features
  attention: number;
  fatigue: number;
  mood: number;
  alertness: number;

  // Neuro features
  blinkRate: number;
  gazeStability: number;
  expressionAsymmetry: number;
  microTremorAmplitude: number;
  rigidityScore: number;
  memoryProxy: number;
  speechLatency: number;
}

export class FeatureEnrichment {
  /**
   * Extract HRV time-domain features
   */
  private static extractHRVTimeDomain(hrv: number, hrvVariability: number): {
    sdnn: number;
    rmssd: number;
    pnn50: number;
  } {
    // Simulate realistic HRV metrics based on base HRV
    const sdnn = hrv * 0.8 + Math.random() * 10;
    const rmssd = hrv * 0.6 + Math.random() * 15;
    const pnn50 = Math.min(100, Math.max(0, hrv * 0.4 + Math.random() * 20));

    return { sdnn, rmssd, pnn50 };
  }

  /**
   * Extract HRV frequency-domain features
   */
  private static extractHRVFrequencyDomain(hrv: number, lowFreqHRVRatio: number): {
    lfPower: number;
    hfPower: number;
    lfhfRatio: number;
  } {
    // Simulate power spectral density features
    const totalPower = hrv * hrv * 10;
    const lfPower = totalPower * lowFreqHRVRatio;
    const hfPower = totalPower * (1 - lowFreqHRVRatio);
    const lfhfRatio = lfPower / Math.max(hfPower, 0.001);

    return { lfPower, hfPower, lfhfRatio };
  }

  /**
   * Extract pulse wave features
   */
  private static extractPulseFeatures(
    perfusionIndex: number,
    heartRate: number
  ): {
    pulseAmplitude: number;
    pulseRiseTime: number;
    pulseDecayTime: number;
    pulseSymmetry: number;
    augmentationIndex: number;
  } {
    // Simulate pulse wave analysis metrics
    const pulseAmplitude = perfusionIndex * 50 + Math.random() * 10;
    const pulsePeriod = 60000 / heartRate; // ms
    const pulseRiseTime = pulsePeriod * 0.3 + Math.random() * 50;
    const pulseDecayTime = pulsePeriod * 0.7 + Math.random() * 100;
    const pulseSymmetry = pulseRiseTime / Math.max(pulseDecayTime, 0.001);
    const augmentationIndex = 0.2 + Math.random() * 0.3;

    return {
      pulseAmplitude,
      pulseRiseTime,
      pulseDecayTime,
      pulseSymmetry,
      augmentationIndex
    };
  }

  /**
   * Simulate motion/quality metrics
   */
  private static extractMotionMetrics(): {
    frameMotionMean: number;
    frameMotionStd: number;
    signalNoiseRatio: number;
    trackingStability: number;
  } {
    return {
      frameMotionMean: Math.random() * 5,
      frameMotionStd: Math.random() * 2,
      signalNoiseRatio: 15 + Math.random() * 10,
      trackingStability: 0.8 + Math.random() * 0.15
    };
  }

  /**
   * Calculate interaction features
   */
  private static calculateInteractions(
    age: number,
    sex: number,
    heartRate: number,
    hrv: number,
    temperatureOffset: number,
    perfusionIndex: number,
    greenChannelMean: number,
    facialRednessIndex: number,
    bmi?: number
  ): {
    age_hr: number;
    age_hrv: number;
    bmi_perfusion?: number;
    hr_temp: number;
    hrv_crp_proxy: number;
    glucose_hba1c_proxy: number;
    perfusion_hemoglobin_proxy: number;
  } {
    return {
      age_hr: age * heartRate,
      age_hrv: age * hrv,
      bmi_perfusion: bmi ? bmi * perfusionIndex : undefined,
      hr_temp: heartRate * temperatureOffset,
      hrv_crp_proxy: hrv * facialRednessIndex,
      glucose_hba1c_proxy: greenChannelMean * temperatureOffset,
      perfusion_hemoglobin_proxy: perfusionIndex * greenChannelMean
    };
  }

  /**
   * Enrich a sample with additional features
   */
  static enrichSample(sample: SyntheticBiomarkerSample): EnrichedFeatures {
    // HRV features
    const hrvTimeDomain = this.extractHRVTimeDomain(sample.hrv, sample.hrvVariability);
    const hrvFreqDomain = this.extractHRVFrequencyDomain(sample.hrv, sample.lowFreqHRVRatio);

    // Pulse features
    const pulseFeatures = this.extractPulseFeatures(sample.perfusionIndex, sample.heartRate);

    // Motion features
    const motionMetrics = this.extractMotionMetrics();

    // Patient covariates
    const age = sample.demographics.age;
    const sex = sample.demographics.sex === 'M' ? 1 : 0;
    const fitzpatrickType = sample.demographics.fitzpatrickType;

    // Estimate BMI (simulated from age and sex)
    const bmi = 22 + Math.random() * 8 + (age > 50 ? 2 : 0);

    // Comorbidity flags
    const hasDiabetes = sample.conditions?.includes('diabetes') || sample.conditions?.includes('prediabetes') ? 1 : 0;
    const hasHypertension = sample.heartRate > 90 ? 1 : 0;
    const hasInflammation = sample.conditions?.includes('inflammation') ? 1 : 0;
    const hasRenalImpairment = sample.conditions?.includes('renal_impairment') ? 1 : 0;

    // Interaction features
    const interactions = this.calculateInteractions(
      age,
      sex,
      sample.heartRate,
      sample.hrv,
      sample.temperatureOffset,
      sample.perfusionIndex,
      sample.greenChannelMean,
      sample.facialRednessIndex,
      bmi
    );

    // Temporal features
    const circadianPhase = (new Date(sample.timestamp).getHours() / 24);
    const measurementDuration = 30; // seconds (fixed for synthetic data)

    return {
      // Original features
      greenChannelMean: sample.greenChannelMean,
      redChannelStd: sample.redChannelStd,
      perfusionIndex: sample.perfusionIndex,
      temperatureOffset: sample.temperatureOffset,
      heartRate: sample.heartRate,
      hrv: sample.hrv,
      hrvVariability: sample.hrvVariability,
      facialRednessIndex: sample.facialRednessIndex,
      lowFreqHRVRatio: sample.lowFreqHRVRatio,
      perfusionVariability: sample.perfusionVariability,
      hydrationScore: sample.hydrationScore,
      spO2Variance: sample.spO2Variance,

      // HRV features
      ...hrvTimeDomain,
      ...hrvFreqDomain,

      // Pulse features
      ...pulseFeatures,

      // Motion features
      ...motionMetrics,

      // Patient covariates
      age,
      sex,
      bmi,
      fitzpatrickType,

      // Comorbidity flags
      hasDiabetes,
      hasHypertension,
      hasInflammation,
      hasRenalImpairment,

      // Interaction features
      ...interactions,

      // Temporal features
      circadianPhase,
      measurementDuration,

      // Cognitive features
      attention: sample.attention,
      fatigue: sample.fatigue,
      mood: sample.mood,
      alertness: sample.alertness,

      // Neuro features
      blinkRate: sample.blinkRate,
      gazeStability: sample.gazeStability,
      expressionAsymmetry: sample.expressionAsymmetry,
      microTremorAmplitude: sample.microTremorAmplitude,
      rigidityScore: sample.rigidityScore,
      memoryProxy: sample.memoryProxy,
      speechLatency: sample.speechLatency
    };
  }

  /**
   * Convert enriched features to array for ML
   */
  static toFeatureVector(features: EnrichedFeatures): number[] {
    const vector: number[] = [];

    // Add all numeric features
    for (const key in features) {
      const value = features[key as keyof EnrichedFeatures];
      if (typeof value === 'number' && !isNaN(value)) {
        vector.push(value);
      } else if (value === undefined) {
        vector.push(0); // Fill missing values with 0
      }
    }

    return vector;
  }

  /**
   * Get feature count
   */
  static getFeatureCount(): number {
    const sample = {
      greenChannelMean: 0, redChannelStd: 0, perfusionIndex: 0, temperatureOffset: 0,
      heartRate: 0, hrv: 0, hrvVariability: 0, facialRednessIndex: 0,
      lowFreqHRVRatio: 0, perfusionVariability: 0, hydrationScore: 0, spO2Variance: 0,
      sdnn: 0, rmssd: 0, pnn50: 0, lfPower: 0, hfPower: 0, lfhfRatio: 0,
      pulseAmplitude: 0, pulseRiseTime: 0, pulseDecayTime: 0, pulseSymmetry: 0, augmentationIndex: 0,
      frameMotionMean: 0, frameMotionStd: 0, signalNoiseRatio: 0, trackingStability: 0,
      age: 0, sex: 0, bmi: 0, fitzpatrickType: 0,
      hasDiabetes: 0, hasHypertension: 0, hasInflammation: 0, hasRenalImpairment: 0,
      age_hr: 0, age_hrv: 0, bmi_perfusion: 0, hr_temp: 0, hrv_crp_proxy: 0,
      glucose_hba1c_proxy: 0, perfusion_hemoglobin_proxy: 0,
      circadianPhase: 0, measurementDuration: 0,
      attention: 0, fatigue: 0, mood: 0, alertness: 0,
      blinkRate: 0, gazeStability: 0, expressionAsymmetry: 0,
      microTremorAmplitude: 0, rigidityScore: 0, memoryProxy: 0, speechLatency: 0
    } as EnrichedFeatures;

    return this.toFeatureVector(sample).length;
  }
}
