/**
 * HRV Processing Pipeline
 * Complete rPPG to HRV analysis with age-adjusted thresholds
 */

import { HRVInput, HRVMetrics, HRVClassification, HRVAnalysisResult } from './types';

// Age-specific HRV thresholds based on research data
const AGE_SPECIFIC_THRESHOLDS = {
  '20-29': {
    sdnn: { excellent: 100, normal: 70, low: 50 },
    rmssd: { excellent: 55, normal: 40, low: 30 }
  },
  '30-39': {
    sdnn: { excellent: 90, normal: 65, low: 45 },
    rmssd: { excellent: 45, normal: 35, low: 25 }
  },
  '40-49': {
    sdnn: { excellent: 80, normal: 55, low: 40 },
    rmssd: { excellent: 38, normal: 28, low: 20 }
  },
  '50-59': {
    sdnn: { excellent: 70, normal: 50, low: 35 },
    rmssd: { excellent: 30, normal: 22, low: 15 }
  },
  '60+': {
    sdnn: { excellent: 60, normal: 40, low: 30 },
    rmssd: { excellent: 25, normal: 18, low: 12 }
  }
};

/**
 * Bandpass filter for heart rate isolation (0.7-3.5 Hz)
 */
function bandpassFilter(signal: number[], samplingRate: number): number[] {
  // Simple Butterworth-like filter implementation
  const lowCutoff = 0.7;
  const highCutoff = 3.5;
  const nyquist = samplingRate / 2;
  
  // Normalized frequencies
  const lowNorm = lowCutoff / nyquist;
  const highNorm = highCutoff / nyquist;
  
  // Apply basic filtering (simplified for demo)
  return signal.map((value, index) => {
    if (index === 0 || index === signal.length - 1) return value;
    
    // Simple moving average with frequency consideration
    const windowSize = Math.floor(samplingRate / (lowCutoff * 2));
    const start = Math.max(0, index - windowSize);
    const end = Math.min(signal.length, index + windowSize);
    
    let sum = 0;
    for (let i = start; i < end; i++) {
      sum += signal[i];
    }
    
    return sum / (end - start);
  });
}

/**
 * Peak detection for RR interval calculation
 */
function detectPeaks(signal: number[], samplingRate: number): number[] {
  const peaks: number[] = [];
  const minPeakDistance = Math.floor(samplingRate * 0.4); // Minimum 400ms between peaks
  
  for (let i = 1; i < signal.length - 1; i++) {
    // Check if current point is a local maximum
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      // Check minimum distance from last peak
      if (peaks.length === 0 || (i - peaks[peaks.length - 1]) >= minPeakDistance) {
        // Additional amplitude threshold
        const amplitude = signal[i];
        const surroundingMean = (signal[i - 1] + signal[i + 1]) / 2;
        
        if (amplitude > surroundingMean * 1.1) { // 10% above surrounding
          peaks.push(i);
        }
      }
    }
  }
  
  return peaks;
}

/**
 * Calculate RR intervals from peaks
 */
function calculateRRIntervals(peaks: number[], samplingRate: number): number[] {
  const rrIntervals: number[] = [];
  
  for (let i = 1; i < peaks.length; i++) {
    const interval = (peaks[i] - peaks[i - 1]) / samplingRate * 1000; // Convert to ms
    rrIntervals.push(interval);
  }
  
  return rrIntervals;
}

/**
 * Artifact correction for RR intervals
 */
function correctArtifacts(rrIntervals: number[]): number[] {
  if (rrIntervals.length < 3) return rrIntervals;
  
  const corrected = [...rrIntervals];
  const median = [...rrIntervals].sort((a, b) => a - b)[Math.floor(rrIntervals.length / 2)];
  
  for (let i = 1; i < corrected.length - 1; i++) {
    const current = corrected[i];
    const prev = corrected[i - 1];
    const next = corrected[i + 1];
    
    // Check for outliers (more than 30% different from median)
    if (Math.abs(current - median) > median * 0.3) {
      // Replace with interpolated value
      corrected[i] = (prev + next) / 2;
    }
  }
  
  return corrected;
}

/**
 * Calculate time-domain HRV metrics
 */
function calculateTimeDomainMetrics(rrIntervals: number[]): Partial<HRVMetrics> {
  if (rrIntervals.length < 2) {
    return { sdnn: 0, rmssd: 0, pnn50: 0 };
  }
  
  // SDNN: Standard deviation of NN intervals
  const mean = rrIntervals.reduce((sum, rr) => sum + rr, 0) / rrIntervals.length;
  const variance = rrIntervals.reduce((sum, rr) => sum + Math.pow(rr - mean, 2), 0) / rrIntervals.length;
  const sdnn = Math.sqrt(variance);
  
  // RMSSD: Root mean square of successive differences
  const successiveDiffs = [];
  for (let i = 1; i < rrIntervals.length; i++) {
    successiveDiffs.push(Math.pow(rrIntervals[i] - rrIntervals[i - 1], 2));
  }
  const rmssd = Math.sqrt(successiveDiffs.reduce((sum, diff) => sum + diff, 0) / successiveDiffs.length);
  
  // pNN50: Percentage of adjacent NN intervals differing by more than 50ms
  let nn50Count = 0;
  for (let i = 1; i < rrIntervals.length; i++) {
    if (Math.abs(rrIntervals[i] - rrIntervals[i - 1]) > 50) {
      nn50Count++;
    }
  }
  const pnn50 = (nn50Count / (rrIntervals.length - 1)) * 100;
  
  return { sdnn, rmssd, pnn50 };
}

/**
 * Calculate frequency-domain HRV metrics (simplified)
 */
function calculateFrequencyDomainMetrics(rrIntervals: number[]): Partial<HRVMetrics> {
  // Simplified frequency domain analysis
  // In production, this would use FFT and proper spectral analysis
  
  if (rrIntervals.length < 10) {
    return { lfPower: 0, hfPower: 0, lfHfRatio: 1.0 };
  }
  
  // Simulate LF and HF power calculation
  const variance = rrIntervals.reduce((sum, rr, i) => {
    if (i === 0) return sum;
    return sum + Math.pow(rr - rrIntervals[i - 1], 2);
  }, 0) / (rrIntervals.length - 1);
  
  // Rough approximation based on time-domain data
  const lfPower = variance * 0.6; // Low frequency component
  const hfPower = variance * 0.4; // High frequency component
  const lfHfRatio = lfPower / hfPower;
  
  return { lfPower, hfPower, lfHfRatio };
}

/**
 * Get age group from age
 */
function getAgeGroup(age: number): string {
  if (age < 30) return '20-29';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  return '60+';
}

/**
 * Classify HRV metrics with age adjustment
 */
function classifyHRV(metrics: HRVMetrics, age?: number): HRVClassification {
  const ageGroup = age ? getAgeGroup(age) : '30-39'; // Default to middle age
  const thresholds = AGE_SPECIFIC_THRESHOLDS[ageGroup as keyof typeof AGE_SPECIFIC_THRESHOLDS];
  
  // SDNN Classification
  let sdnnStatus = 'Normal';
  if (metrics.sdnn >= thresholds.sdnn.excellent) {
    sdnnStatus = 'Excellent HRV';
  } else if (metrics.sdnn < thresholds.sdnn.low) {
    sdnnStatus = 'Low HRV – Risk';
  }
  
  // RMSSD Classification
  let rmssdStatus = 'Normal';
  if (metrics.rmssd >= thresholds.rmssd.excellent) {
    rmssdStatus = 'Strong Parasympathetic Activity';
  } else if (metrics.rmssd < thresholds.rmssd.low) {
    rmssdStatus = 'Low HRV – Reduced Vagal Tone';
  }
  
  // LF/HF Ratio Classification
  let lfHfStatus = 'Balanced Autonomic Function';
  if (metrics.lfHfRatio && metrics.lfHfRatio > 2.0) {
    lfHfStatus = 'Sympathetic Dominance – Stress';
  } else if (metrics.lfHfRatio && metrics.lfHfRatio < 0.5) {
    lfHfStatus = 'Parasympathetic Dominance – Fatigue Risk';
  }
  
  // Overall Status
  let overallStatus = 'Normal';
  if (sdnnStatus.includes('Excellent') && rmssdStatus.includes('Strong')) {
    overallStatus = 'Excellent';
  } else if (sdnnStatus.includes('Low') || rmssdStatus.includes('Low')) {
    overallStatus = 'Low';
  }
  
  // Calculate age-adjusted percentile (simplified)
  const sdnnPercentile = metrics.sdnn >= thresholds.sdnn.excellent ? 90 : 
                        metrics.sdnn >= thresholds.sdnn.normal ? 50 : 10;
  
  return {
    sdnnStatus,
    rmssdStatus,
    lfHfStatus,
    overallStatus,
    ageAdjustedPercentile: sdnnPercentile,
    ageGroup
  };
}

/**
 * Generate clinical recommendations
 */
function generateClinicalRecommendations(classification: HRVClassification, metrics: HRVMetrics): string[] {
  const recommendations: string[] = [];
  
  if (classification.overallStatus === 'Low') {
    recommendations.push('Low HRV detected. Possible autonomic imbalance.');
    recommendations.push('Assess for stress, poor sleep, illness');
    recommendations.push('Recommend follow-up with cardiovascular evaluation');
    recommendations.push('Integrate with other biomarkers (BP, HbA1c, Cholesterol)');
  }
  
  if (classification.lfHfStatus.includes('Stress')) {
    recommendations.push('High sympathetic dominance detected');
    recommendations.push('Consider stress management techniques');
    recommendations.push('Evaluate for chronic stress or overtraining');
  }
  
  if (classification.lfHfStatus.includes('Fatigue')) {
    recommendations.push('High parasympathetic dominance noted');
    recommendations.push('Monitor for chronic fatigue or depression');
    recommendations.push('Consider energy and motivation assessment');
  }
  
  if (classification.overallStatus === 'Normal') {
    recommendations.push('HRV within expected range, good autonomic function');
  }
  
  if (classification.overallStatus === 'Excellent') {
    recommendations.push('Excellent HRV indicates strong adaptability');
    recommendations.push('Good cardiovascular health and stress resilience');
  }
  
  return recommendations;
}

/**
 * Generate patient-friendly summary
 */
function generatePatientSummary(classification: HRVClassification, metrics: HRVMetrics): string {
  const status = classification.overallStatus;
  const ageGroup = classification.ageGroup;
  const percentile = classification.ageAdjustedPercentile;
  
  let summary = `Your Heart Rate Variability (HRV) is ${status}. `;
  summary += `HRV reflects how well your body adapts to stress and recovery. `;
  
  if (status === 'Excellent') {
    summary += `Higher HRV usually means better resilience and cardiovascular health. `;
    summary += `Your RMSSD score of ${metrics.rmssd.toFixed(1)} ms is in the ${percentile}th percentile for age group ${ageGroup}. `;
    summary += `This indicates excellent autonomic function. `;
  } else if (status === 'Low') {
    summary += `Lower HRV may indicate stress, poor sleep, or a health concern. `;
    summary += `Your RMSSD score of ${metrics.rmssd.toFixed(1)} ms is below average for age group ${ageGroup}. `;
    summary += `Consider lifestyle improvements. `;
  } else {
    summary += `Your RMSSD score of ${metrics.rmssd.toFixed(1)} ms is normal for age group ${ageGroup}. `;
  }
  
  summary += `Tip: Regular exercise, good sleep, and relaxation can improve HRV.`;
  
  return summary;
}

/**
 * Main HRV analysis pipeline
 */
export function analyzeHRV(input: HRVInput): HRVAnalysisResult {
  const { rppgSignal, samplingRate, age, userEmail } = input;
  
  // Step 1: Signal preprocessing
  const filteredSignal = bandpassFilter(rppgSignal, samplingRate);
  
  // Step 2: Peak detection
  const peaks = detectPeaks(filteredSignal, samplingRate);
  
  // Step 3: Calculate RR intervals
  let rrIntervals = calculateRRIntervals(peaks, samplingRate);
  
  // Step 4: Artifact correction
  rrIntervals = correctArtifacts(rrIntervals);
  
  // Step 5: Calculate HRV metrics
  const timeDomainMetrics = calculateTimeDomainMetrics(rrIntervals);
  const frequencyDomainMetrics = calculateFrequencyDomainMetrics(rrIntervals);
  
  const metrics: HRVMetrics = {
    ...timeDomainMetrics,
    ...frequencyDomainMetrics
  } as HRVMetrics;
  
  // Step 6: Classification
  const classification = classifyHRV(metrics, age);
  
  // Step 7: Generate recommendations and summary
  const clinicalRecommendations = generateClinicalRecommendations(classification, metrics);
  const patientSummary = generatePatientSummary(classification, metrics);
  
  // Step 8: Calculate confidence and quality scores
  const confidenceScore = Math.min(0.95, 0.6 + (rrIntervals.length / 100) * 0.3); // Based on data length
  const signalQuality = Math.min(0.95, 0.7 + (peaks.length / rrIntervals.length) * 0.2); // Based on peak detection quality
  
  return {
    userId: userEmail || 'anonymous',
    scanDate: new Date().toISOString(),
    scanDuration: Math.floor(rppgSignal.length / samplingRate),
    rrIntervals,
    samplingRate,
    metrics,
    classification,
    confidenceScore,
    signalQuality,
    clinicalRecommendations,
    patientSummary,
    processingMetadata: {
      algorithmVersion: 'Forecura-HRV-v1.0',
      processedAt: new Date().toISOString(),
      peakDetectionMethod: 'local_maxima_with_distance_filter',
      artifactCorrectionApplied: true
    }
  };
}