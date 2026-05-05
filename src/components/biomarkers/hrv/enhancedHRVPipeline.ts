/**
 * Enhanced HRV Analysis Pipeline - Forecura Proprietary
 * Data Pipeline: Input → Processing → Output
 * Implements age-specific thresholds and clinical decision support
 */

export interface HRVInput {
  rppgSignal: number[];
  samplingRate: number;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  userId?: string;
}

export interface HRVProcessingSteps {
  signalPreprocessing: {
    bandpassFiltered: number[];
    artifactsRemoved: number[];
    signalQuality: number;
  };
  peakDetection: {
    peaks: number[];
    intervals: number[];
    confidence: number;
  };
  artifactCorrection: {
    correctedIntervals: number[];
    artifactsDetected: number;
    interpolatedBeats: number;
  };
}

export interface HRVMetrics {
  // Time-domain metrics
  SDNN: number;
  RMSSD: number;
  pNN50: number;
  
  // Frequency-domain metrics
  LF: number;        // Low frequency power
  HF: number;        // High frequency power
  LF_HF_ratio: number;
  
  // Non-linear metrics (optional)
  SD1?: number;
  SD2?: number;
}

export interface HRVClassification {
  SDNN_status: 'Excellent HRV' | 'Normal' | 'Low HRV – Risk';
  RMSSD_status: 'Strong Parasympathetic Activity' | 'Normal' | 'Low HRV – Reduced Vagal Tone';
  LF_HF_status: 'Balanced Autonomic Function' | 'Sympathetic Dominance – Stress' | 'Parasympathetic Dominance – Fatigue Risk';
  overallStatus: 'Excellent' | 'Normal' | 'Low' | 'Abnormal';
  ageAdjustedPercentile: number;
  ageGroup: string;
}

export interface HRVOutput {
  timestamp: string;
  metrics: HRVMetrics;
  classification: HRVClassification;
  confidence: number;
  note: string;
  processingSteps: HRVProcessingSteps;
  clinicalDecisionSupport: {
    alert?: string;
    suggestions: string[];
    riskLevel: 'low' | 'medium' | 'high';
  };
  patientFriendlyReport: {
    summary: string;
    interpretation: string;
    tips: string[];
  };
}

/**
 * Age-specific HRV thresholds for classification
 */
const AGE_SPECIFIC_THRESHOLDS = {
  '20-29': { excellent: { SDNN: 100, RMSSD: 55 }, normal: { SDNN: 70, RMSSD: 40 }, low: { SDNN: 50, RMSSD: 30 } },
  '30-39': { excellent: { SDNN: 90, RMSSD: 45 }, normal: { SDNN: 65, RMSSD: 35 }, low: { SDNN: 45, RMSSD: 25 } },
  '40-49': { excellent: { SDNN: 80, RMSSD: 38 }, normal: { SDNN: 55, RMSSD: 28 }, low: { SDNN: 40, RMSSD: 20 } },
  '50-59': { excellent: { SDNN: 70, RMSSD: 30 }, normal: { SDNN: 50, RMSSD: 22 }, low: { SDNN: 35, RMSSD: 15 } },
  '60+': { excellent: { SDNN: 60, RMSSD: 25 }, normal: { SDNN: 40, RMSSD: 18 }, low: { SDNN: 30, RMSSD: 12 } }
};

export class EnhancedHRVPipeline {
  /**
   * Step 1: Signal preprocessing (bandpass filter 0.7–3.5 Hz to isolate HR)
   */
  private preprocessSignal(signal: number[], fs: number): HRVProcessingSteps['signalPreprocessing'] {
    // Apply bandpass filter (0.7-3.5 Hz)
    const filtered = this.applyBandpassFilter(signal, fs, 0.7, 3.5);
    
    // Remove artifacts using adaptive thresholding
    const artifactsRemoved = this.removeArtifacts(filtered);
    
    // Assess signal quality
    const signalQuality = this.assessSignalQuality(artifactsRemoved);
    
    return {
      bandpassFiltered: filtered,
      artifactsRemoved,
      signalQuality
    };
  }

  /**
   * Step 2: Peak detection to calculate Inter-Beat Intervals (IBIs)
   */
  private detectPeaks(signal: number[], fs: number): HRVProcessingSteps['peakDetection'] {
    const peaks: number[] = [];
    const threshold = Math.max(...signal) * 0.6;
    const minDistance = fs * 0.3; // Minimum 300ms between peaks
    
    for (let i = 1; i < signal.length - 1; i++) {
      if (signal[i] > signal[i - 1] && 
          signal[i] > signal[i + 1] && 
          signal[i] > threshold) {
        
        if (peaks.length === 0 || i - peaks[peaks.length - 1] > minDistance) {
          peaks.push(i);
        }
      }
    }
    
    // Calculate Inter-Beat Intervals (IBIs)
    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const ibi = (peaks[i] - peaks[i - 1]) / fs * 1000; // Convert to milliseconds
      intervals.push(ibi);
    }
    
    const confidence = this.calculatePeakConfidence(signal, peaks);
    
    return { peaks, intervals, confidence };
  }

  /**
   * Step 3: Artifact correction (interpolation of missed peaks, noise suppression)
   */
  private correctArtifacts(intervals: number[]): HRVProcessingSteps['artifactCorrection'] {
    let correctedIntervals = [...intervals];
    let artifactsDetected = 0;
    let interpolatedBeats = 0;
    
    // Remove outliers (intervals > 2000ms or < 300ms)
    const validRange = { min: 300, max: 2000 };
    const meanRR = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    
    correctedIntervals = correctedIntervals.filter((interval, index) => {
      const isOutlier = interval < validRange.min || 
                       interval > validRange.max || 
                       Math.abs(interval - meanRR) > meanRR * 0.5;
      
      if (isOutlier) {
        artifactsDetected++;
        // Interpolate missing beat
        if (index > 0 && index < intervals.length - 1) {
          const interpolated = (intervals[index - 1] + intervals[index + 1]) / 2;
          correctedIntervals[index] = interpolated;
          interpolatedBeats++;
          return true;
        }
        return false;
      }
      return true;
    });
    
    return { correctedIntervals, artifactsDetected, interpolatedBeats };
  }

  /**
   * Step 4: HRV metrics calculation
   */
  private calculateHRVMetrics(intervals: number[]): HRVMetrics {
    if (intervals.length < 2) {
      return {
        SDNN: 0, RMSSD: 0, pNN50: 0,
        LF: 0, HF: 0, LF_HF_ratio: 0
      };
    }

    // Time-domain metrics
    const SDNN = this.calculateSDNN(intervals);
    const RMSSD = this.calculateRMSSD(intervals);
    const pNN50 = this.calculatePNN50(intervals);
    
    // Frequency-domain metrics
    const { LF, HF } = this.calculateFrequencyDomain(intervals);
    const LF_HF_ratio = HF > 0 ? LF / HF : 0;
    
    // Non-linear metrics
    const SD1 = RMSSD / Math.sqrt(2);
    const SD2 = Math.sqrt(2 * Math.pow(SDNN, 2) - Math.pow(RMSSD, 2) / 2);
    
    return {
      SDNN: Math.round(SDNN * 100) / 100,
      RMSSD: Math.round(RMSSD * 100) / 100,
      pNN50: Math.round(pNN50 * 100) / 100,
      LF: Math.round(LF),
      HF: Math.round(HF),
      LF_HF_ratio: Math.round(LF_HF_ratio * 100) / 100,
      SD1: Math.round(SD1 * 100) / 100,
      SD2: Math.round(SD2 * 100) / 100
    };
  }

  /**
   * Age-adjusted classification with thresholds
   */
  private classifyHRV(metrics: HRVMetrics, age?: number): HRVClassification {
    const ageGroup = this.getAgeGroup(age || 35);
    const thresholds = AGE_SPECIFIC_THRESHOLDS[ageGroup];
    
    // SDNN Classification
    let SDNN_status: HRVClassification['SDNN_status'];
    if (metrics.SDNN >= thresholds.excellent.SDNN) SDNN_status = 'Excellent HRV';
    else if (metrics.SDNN >= thresholds.low.SDNN) SDNN_status = 'Normal';
    else SDNN_status = 'Low HRV – Risk';
    
    // RMSSD Classification
    let RMSSD_status: HRVClassification['RMSSD_status'];
    if (metrics.RMSSD >= thresholds.excellent.RMSSD) RMSSD_status = 'Strong Parasympathetic Activity';
    else if (metrics.RMSSD >= thresholds.low.RMSSD) RMSSD_status = 'Normal';
    else RMSSD_status = 'Low HRV – Reduced Vagal Tone';
    
    // LF/HF Classification
    let LF_HF_status: HRVClassification['LF_HF_status'];
    if (metrics.LF_HF_ratio >= 0.5 && metrics.LF_HF_ratio <= 2.0) LF_HF_status = 'Balanced Autonomic Function';
    else if (metrics.LF_HF_ratio > 2.0) LF_HF_status = 'Sympathetic Dominance – Stress';
    else LF_HF_status = 'Parasympathetic Dominance – Fatigue Risk';
    
    // Overall status
    const overallStatus = this.determineOverallStatus(SDNN_status, RMSSD_status, LF_HF_status);
    
    // Calculate age-adjusted percentile
    const ageAdjustedPercentile = this.calculatePercentile(metrics, thresholds);
    
    return {
      SDNN_status,
      RMSSD_status,
      LF_HF_status,
      overallStatus,
      ageAdjustedPercentile,
      ageGroup
    };
  }

  /**
   * Main processing pipeline
   */
  public async processHRV(input: HRVInput): Promise<HRVOutput> {
    const { rppgSignal, samplingRate, age, userId } = input;
    
    // Step 1: Preprocessing
    const preprocessing = this.preprocessSignal(rppgSignal, samplingRate);
    
    // Step 2: Peak detection
    const peakDetection = this.detectPeaks(preprocessing.artifactsRemoved, samplingRate);
    
    // Step 3: Artifact correction
    const artifactCorrection = this.correctArtifacts(peakDetection.intervals);
    
    // Step 4: Calculate metrics
    const metrics = this.calculateHRVMetrics(artifactCorrection.correctedIntervals);
    
    // Step 5: Classification
    const classification = this.classifyHRV(metrics, age);
    
    // Step 6: Clinical decision support
    const clinicalDecisionSupport = this.generateClinicalSupport(classification, metrics);
    
    // Step 7: Patient-friendly report
    const patientFriendlyReport = this.generatePatientReport(classification, metrics);
    
    return {
      timestamp: new Date().toISOString(),
      metrics,
      classification,
      confidence: Math.min(peakDetection.confidence, preprocessing.signalQuality),
      note: this.generateNote(classification, metrics),
      processingSteps: {
        signalPreprocessing: preprocessing,
        peakDetection,
        artifactCorrection
      },
      clinicalDecisionSupport,
      patientFriendlyReport
    };
  }

  // Helper methods
  private applyBandpassFilter(signal: number[], fs: number, lowCut: number, highCut: number): number[] {
    // Simplified bandpass filter implementation
    const lowWindow = Math.floor(fs / highCut);
    const highWindow = Math.floor(fs / lowCut);
    
    return signal.map((val, i) => {
      let sum = 0;
      let count = 0;
      
      for (let j = Math.max(0, i - lowWindow); j <= Math.min(signal.length - 1, i + lowWindow); j++) {
        sum += signal[j];
        count++;
      }
      
      const lowPassed = sum / count;
      
      // High-pass by subtracting trend
      let trend = 0;
      let trendCount = 0;
      for (let j = Math.max(0, i - highWindow); j <= Math.min(signal.length - 1, i + highWindow); j++) {
        trend += signal[j];
        trendCount++;
      }
      trend /= trendCount;
      
      return lowPassed - trend;
    });
  }

  private removeArtifacts(signal: number[]): number[] {
    // Simple artifact removal using median filtering
    const window = 5;
    return signal.map((val, i) => {
      const start = Math.max(0, i - Math.floor(window / 2));
      const end = Math.min(signal.length - 1, i + Math.floor(window / 2));
      const segment = signal.slice(start, end + 1).sort((a, b) => a - b);
      return segment[Math.floor(segment.length / 2)];
    });
  }

  private assessSignalQuality(signal: number[]): number {
    if (signal.length === 0) return 0;
    
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    const variance = signal.reduce((a, val) => a + Math.pow(val - mean, 2), 0) / signal.length;
    const snr = variance > 0 ? Math.abs(mean) / Math.sqrt(variance) : 0;
    
    return Math.min(1.0, snr / 10);
  }

  private calculatePeakConfidence(signal: number[], peaks: number[]): number {
    if (peaks.length < 2) return 0;
    
    // Calculate confidence based on peak prominence
    const avgPeakHeight = peaks.reduce((sum, peak) => sum + signal[peak], 0) / peaks.length;
    const signalMean = signal.reduce((a, b) => a + b, 0) / signal.length;
    
    return Math.min(1.0, (avgPeakHeight - signalMean) / avgPeakHeight);
  }

  private calculateSDNN(intervals: number[]): number {
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((a, interval) => a + Math.pow(interval - mean, 2), 0) / intervals.length;
    return Math.sqrt(variance);
  }

  private calculateRMSSD(intervals: number[]): number {
    if (intervals.length < 2) return 0;
    
    let sumSquaredDiffs = 0;
    for (let i = 1; i < intervals.length; i++) {
      sumSquaredDiffs += Math.pow(intervals[i] - intervals[i - 1], 2);
    }
    
    return Math.sqrt(sumSquaredDiffs / (intervals.length - 1));
  }

  private calculatePNN50(intervals: number[]): number {
    if (intervals.length < 2) return 0;
    
    let count = 0;
    for (let i = 1; i < intervals.length; i++) {
      if (Math.abs(intervals[i] - intervals[i - 1]) > 50) {
        count++;
      }
    }
    
    return (count / (intervals.length - 1)) * 100;
  }

  private calculateFrequencyDomain(intervals: number[]): { LF: number; HF: number } {
    // Simplified frequency domain analysis
    // In a real implementation, this would use FFT
    const variance = this.calculateSDNN(intervals);
    
    // Estimate LF and HF based on RMSSD and SDNN
    const rmssd = this.calculateRMSSD(intervals);
    const LF = variance * 0.6; // Rough approximation
    const HF = rmssd * 0.8;    // Rough approximation
    
    return { LF, HF };
  }

  private getAgeGroup(age: number): keyof typeof AGE_SPECIFIC_THRESHOLDS {
    if (age < 30) return '20-29';
    if (age < 40) return '30-39';
    if (age < 50) return '40-49';
    if (age < 60) return '50-59';
    return '60+';
  }

  private determineOverallStatus(sdnn: string, rmssd: string, lfhf: string): HRVClassification['overallStatus'] {
    const lowCount = [sdnn, rmssd, lfhf].filter(status => status.includes('Low') || status.includes('Risk')).length;
    const excellentCount = [sdnn, rmssd].filter(status => status.includes('Excellent') || status.includes('Strong')).length;
    
    if (lowCount >= 2) return 'Low';
    if (excellentCount >= 1 && lowCount === 0) return 'Excellent';
    if (lfhf.includes('Stress') || lfhf.includes('Fatigue')) return 'Abnormal';
    return 'Normal';
  }

  private calculatePercentile(metrics: HRVMetrics, thresholds: any): number {
    // Calculate percentile based on SDNN primarily
    const { SDNN } = metrics;
    const { excellent, normal, low } = thresholds;
    
    if (SDNN >= excellent.SDNN) return 90 + Math.min(10, (SDNN - excellent.SDNN) / excellent.SDNN * 10);
    if (SDNN >= normal.SDNN) return 50 + (SDNN - normal.SDNN) / (excellent.SDNN - normal.SDNN) * 40;
    if (SDNN >= low.SDNN) return 10 + (SDNN - low.SDNN) / (normal.SDNN - low.SDNN) * 40;
    return Math.max(1, SDNN / low.SDNN * 10);
  }

  private generateClinicalSupport(classification: HRVClassification, metrics: HRVMetrics) {
    const suggestions: string[] = [];
    let alert: string | undefined;
    let riskLevel: 'low' | 'medium' | 'high' = 'low';

    if (classification.overallStatus === 'Low' || classification.overallStatus === 'Abnormal') {
      alert = 'Low HRV detected. Possible autonomic imbalance.';
      riskLevel = 'high';
      suggestions.push(
        'Assess for stress, poor sleep, illness',
        'Recommend follow-up with cardiovascular evaluation',
        'Integrate with other Forecura biomarkers (BP, HbA1c, Cholesterol)'
      );
    } else if (classification.LF_HF_status.includes('Stress')) {
      riskLevel = 'medium';
      suggestions.push(
        'Consider stress management techniques',
        'Evaluate sleep quality and duration',
        'Monitor for signs of overtraining or burnout'
      );
    } else {
      suggestions.push(
        'Maintain regular exercise routine',
        'Continue good sleep hygiene practices',
        'Monitor trends over time'
      );
    }

    return { alert, suggestions, riskLevel };
  }

  private generatePatientReport(classification: HRVClassification, metrics: HRVMetrics) {
    const status = classification.overallStatus;
    const score = metrics.RMSSD;
    
    let summary: string;
    let interpretation: string;
    
    if (status === 'Excellent') {
      summary = 'Your Heart Rate Variability (HRV) is Excellent.';
      interpretation = 'High HRV indicates excellent resilience and cardiovascular health.';
    } else if (status === 'Normal') {
      summary = 'Your Heart Rate Variability (HRV) is Normal.';
      interpretation = 'Your HRV is within expected range for your age group.';
    } else {
      summary = 'Your Heart Rate Variability (HRV) is Low.';
      interpretation = 'Lower HRV may indicate stress, poor sleep, or a health concern.';
    }
    
    const tips = [
      'Regular exercise, good sleep, and relaxation can improve HRV',
      'Aim for 7-9 hours of quality sleep per night',
      'Practice stress management techniques like meditation or deep breathing',
      'Maintain a consistent exercise routine'
    ];

    return {
      summary: `${summary}\nHRV reflects how well your body adapts to stress and recovery.\nYour score: ${score} ms.\nInterpretation: ${interpretation}`,
      interpretation,
      tips
    };
  }

  private generateNote(classification: HRVClassification, metrics: HRVMetrics): string {
    return `HRV analysis shows ${classification.overallStatus.toLowerCase()} heart rate variability. ` +
           `RMSSD: ${metrics.RMSSD}ms (${classification.RMSSD_status}). ` +
           `Age-adjusted percentile: ${classification.ageAdjustedPercentile}th for ${classification.ageGroup} age group.`;
  }
}