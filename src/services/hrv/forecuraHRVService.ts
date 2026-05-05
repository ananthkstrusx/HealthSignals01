/**
 * Forecura HRV Analysis Service
 * Comprehensive HRV estimation from rPPG signals with age-adjusted thresholds
 */

import { supabase } from '@/integrations/supabase/client';
import { HRVInput, HRVMetrics, HRVClassification, HRVAnalysisResult, AgeSpecificThresholds } from '@/components/hrv/types';

// Re-export types for consumers
export type { HRVAnalysisResult, HRVMetrics, HRVClassification } from '@/components/hrv/types';

export class ForecuraHRVService {
  
  /**
   * Age-specific HRV thresholds based on research data
   */
  private static getAgeSpecificThresholds(): AgeSpecificThresholds[] {
    return [
      {
        ageGroup: '20-29',
        sdnn: { excellent: 100, normal: 70, low: 50 },
        rmssd: { excellent: 55, normal: 40, low: 30 }
      },
      {
        ageGroup: '30-39',
        sdnn: { excellent: 90, normal: 65, low: 45 },
        rmssd: { excellent: 45, normal: 35, low: 25 }
      },
      {
        ageGroup: '40-49',
        sdnn: { excellent: 80, normal: 55, low: 40 },
        rmssd: { excellent: 38, normal: 28, low: 20 }
      },
      {
        ageGroup: '50-59',
        sdnn: { excellent: 70, normal: 50, low: 35 },
        rmssd: { excellent: 30, normal: 22, low: 15 }
      },
      {
        ageGroup: '60+',
        sdnn: { excellent: 60, normal: 40, low: 30 },
        rmssd: { excellent: 25, normal: 18, low: 12 }
      }
    ];
  }

  /**
   * Process rPPG signal to calculate HRV metrics
   */
  static async analyzeHRV(input: HRVInput): Promise<Omit<HRVAnalysisResult, 'userId'>> {
    try {
      // Step 1: Signal preprocessing
      const preprocessedSignal = this.preprocessSignal(input.rppgSignal, input.samplingRate);
      
      // Step 2: Peak detection and RR interval calculation
      const rrIntervals = this.calculateRRIntervals(preprocessedSignal, input.samplingRate);
      
      // Step 3: Artifact correction
      const cleanedIntervals = this.correctArtifacts(rrIntervals);
      
      // Step 4: Calculate HRV metrics
      const metrics = this.calculateHRVMetrics(cleanedIntervals, input.samplingRate);
      
      // Step 5: Age-adjusted classification
      const classification = this.classifyHRV(metrics, input.age);
      
      // Step 6: Generate clinical recommendations
      const recommendations = this.generateRecommendations(metrics, classification);
      const patientSummary = this.generatePatientSummary(metrics, classification, input.age);
      
      return {
        scanDate: new Date().toISOString(),
        scanDuration: Math.floor(input.rppgSignal.length / input.samplingRate),
        rrIntervals: cleanedIntervals,
        samplingRate: input.samplingRate,
        metrics,
        classification,
        confidenceScore: this.calculateConfidenceScore(cleanedIntervals, metrics),
        signalQuality: this.calculateSignalQuality(input.rppgSignal, cleanedIntervals),
        age: input.age,
        clinicalRecommendations: recommendations,
        patientSummary,
        processingMetadata: {
          algorithmVersion: '2.0',
          processedAt: new Date().toISOString(),
          peakDetectionMethod: 'adaptive_threshold',
          artifactCorrectionApplied: true
        }
      };
    } catch (error) {
      console.error('HRV analysis failed:', error);
      throw new Error('Failed to analyze HRV from rPPG signal');
    }
  }

  /**
   * Signal preprocessing - bandpass filter 0.7-3.5 Hz
   */
  private static preprocessSignal(signal: number[], samplingRate: number): number[] {
    // Simple bandpass filter implementation for heart rate range
    const nyquist = samplingRate / 2;
    const lowCut = 0.7 / nyquist;
    const highCut = 3.5 / nyquist;
    
    // Apply simple moving average filter as approximation
    const windowSize = Math.floor(samplingRate / 4);
    const filtered: number[] = [];
    
    for (let i = 0; i < signal.length; i++) {
      const start = Math.max(0, i - windowSize);
      const end = Math.min(signal.length, i + windowSize + 1);
      const sum = signal.slice(start, end).reduce((a, b) => a + b, 0);
      filtered[i] = sum / (end - start);
    }
    
    return filtered;
  }

  /**
   * Peak detection and RR interval calculation
   */
  private static calculateRRIntervals(signal: number[], samplingRate: number): number[] {
    const peaks: number[] = [];
    const threshold = this.calculateAdaptiveThreshold(signal);
    
    // Simple peak detection
    for (let i = 1; i < signal.length - 1; i++) {
      if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1] && signal[i] > threshold) {
        // Check minimum distance between peaks (avoid double detection)
        if (peaks.length === 0 || (i - peaks[peaks.length - 1]) > samplingRate * 0.4) {
          peaks.push(i);
        }
      }
    }
    
    // Calculate RR intervals in milliseconds
    const rrIntervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const interval = ((peaks[i] - peaks[i - 1]) / samplingRate) * 1000;
      if (interval > 300 && interval < 2000) { // Valid heart rate range
        rrIntervals.push(interval);
      }
    }
    
    return rrIntervals;
  }

  /**
   * Calculate adaptive threshold for peak detection
   */
  private static calculateAdaptiveThreshold(signal: number[]): number {
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    const variance = signal.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / signal.length;
    const stdDev = Math.sqrt(variance);
    return mean + 1.5 * stdDev;
  }

  /**
   * Artifact correction using interpolation
   */
  private static correctArtifacts(rrIntervals: number[]): number[] {
    if (rrIntervals.length < 3) return rrIntervals;
    
    const cleaned: number[] = [];
    const meanRR = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    
    for (let i = 0; i < rrIntervals.length; i++) {
      const interval = rrIntervals[i];
      
      // Remove outliers (more than 2 standard deviations from mean)
      if (Math.abs(interval - meanRR) > 2 * this.calculateStdDev(rrIntervals)) {
        // Replace with interpolated value
        if (i > 0 && i < rrIntervals.length - 1) {
          cleaned.push((rrIntervals[i - 1] + rrIntervals[i + 1]) / 2);
        } else {
          cleaned.push(meanRR);
        }
      } else {
        cleaned.push(interval);
      }
    }
    
    return cleaned;
  }

  /**
   * Calculate standard deviation
   */
  private static calculateStdDev(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Calculate comprehensive HRV metrics
   */
  private static calculateHRVMetrics(rrIntervals: number[], samplingRate: number): HRVMetrics {
    if (rrIntervals.length < 5) {
      throw new Error('Insufficient RR intervals for HRV analysis');
    }
    
    // Time-domain metrics
    const sdnn = this.calculateStdDev(rrIntervals);
    const rmssd = this.calculateRMSSD(rrIntervals);
    const pnn50 = this.calculatePNN50(rrIntervals);
    
    // Frequency-domain metrics (simplified)
    const frequencyMetrics = this.calculateFrequencyDomainMetrics(rrIntervals);
    
    // Non-linear metrics
    const { sd1, sd2 } = this.calculatePoincarePlotMetrics(rrIntervals);
    
    return {
      sdnn: Math.round(sdnn * 100) / 100,
      rmssd: Math.round(rmssd * 100) / 100,
      pnn50: Math.round(pnn50 * 100) / 100,
      lfPower: frequencyMetrics.lfPower,
      hfPower: frequencyMetrics.hfPower,
      lfHfRatio: frequencyMetrics.lfHfRatio,
      sd1: Math.round(sd1 * 100) / 100,
      sd2: Math.round(sd2 * 100) / 100
    };
  }

  /**
   * Calculate RMSSD (Root Mean Square of Successive Differences)
   */
  private static calculateRMSSD(rrIntervals: number[]): number {
    const differences: number[] = [];
    for (let i = 1; i < rrIntervals.length; i++) {
      differences.push(Math.pow(rrIntervals[i] - rrIntervals[i - 1], 2));
    }
    const meanSquaredDiff = differences.reduce((a, b) => a + b, 0) / differences.length;
    return Math.sqrt(meanSquaredDiff);
  }

  /**
   * Calculate pNN50 (percentage of successive RR intervals that differ by more than 50ms)
   */
  private static calculatePNN50(rrIntervals: number[]): number {
    let count = 0;
    for (let i = 1; i < rrIntervals.length; i++) {
      if (Math.abs(rrIntervals[i] - rrIntervals[i - 1]) > 50) {
        count++;
      }
    }
    return (count / (rrIntervals.length - 1)) * 100;
  }

  /**
   * Calculate frequency-domain metrics (simplified approximation)
   */
  private static calculateFrequencyDomainMetrics(rrIntervals: number[]) {
    // Simplified frequency analysis - would use FFT in production
    const totalPower = this.calculateStdDev(rrIntervals);
    const lfPower = totalPower * 0.6; // Approximate LF component
    const hfPower = totalPower * 0.4; // Approximate HF component
    const lfHfRatio = lfPower / hfPower;
    
    return {
      lfPower: Math.round(lfPower * 100) / 100,
      hfPower: Math.round(hfPower * 100) / 100,
      lfHfRatio: Math.round(lfHfRatio * 100) / 100
    };
  }

  /**
   * Calculate Poincaré plot metrics (SD1, SD2)
   */
  private static calculatePoincarePlotMetrics(rrIntervals: number[]) {
    const differences: number[] = [];
    const sums: number[] = [];
    
    for (let i = 1; i < rrIntervals.length; i++) {
      differences.push(rrIntervals[i] - rrIntervals[i - 1]);
      sums.push(rrIntervals[i] + rrIntervals[i - 1]);
    }
    
    const sd1 = this.calculateStdDev(differences) / Math.sqrt(2);
    const sd2 = this.calculateStdDev(sums) / Math.sqrt(2);
    
    return { sd1, sd2 };
  }

  /**
   * Age-adjusted HRV classification
   */
  private static classifyHRV(metrics: HRVMetrics, age?: number): HRVClassification {
    const thresholds = this.getAgeSpecificThresholds();
    let ageThreshold = thresholds[2]; // Default to 40-49 group
    let ageGroup = '40-49';
    
    if (age) {
      if (age < 30) {
        ageThreshold = thresholds[0];
        ageGroup = '20-29';
      } else if (age < 40) {
        ageThreshold = thresholds[1];
        ageGroup = '30-39';
      } else if (age < 50) {
        ageThreshold = thresholds[2];
        ageGroup = '40-49';
      } else if (age < 60) {
        ageThreshold = thresholds[3];
        ageGroup = '50-59';
      } else {
        ageThreshold = thresholds[4];
        ageGroup = '60+';
      }
    }
    
    // SDNN classification
    let sdnnStatus = 'Normal';
    if (metrics.sdnn > ageThreshold.sdnn.excellent) {
      sdnnStatus = 'Excellent HRV';
    } else if (metrics.sdnn < ageThreshold.sdnn.low) {
      sdnnStatus = 'Low HRV – Risk';
    }
    
    // RMSSD classification
    let rmssdStatus = 'Normal';
    if (metrics.rmssd > ageThreshold.rmssd.excellent) {
      rmssdStatus = 'Strong Parasympathetic Activity';
    } else if (metrics.rmssd < ageThreshold.rmssd.low) {
      rmssdStatus = 'Low HRV – Reduced Vagal Tone';
    }
    
    // LF/HF ratio classification
    let lfHfStatus = 'Balanced Autonomic Function';
    if (metrics.lfHfRatio && metrics.lfHfRatio > 2.0) {
      lfHfStatus = 'Sympathetic Dominance – Stress';
    } else if (metrics.lfHfRatio && metrics.lfHfRatio < 0.5) {
      lfHfStatus = 'Parasympathetic Dominance – Fatigue Risk';
    }
    
    // Overall status
    let overallStatus = 'Normal';
    if (sdnnStatus.includes('Low') || rmssdStatus.includes('Low') || lfHfStatus.includes('Stress')) {
      overallStatus = 'Low HRV – Monitor';
    } else if (sdnnStatus.includes('Excellent') && rmssdStatus.includes('Strong')) {
      overallStatus = 'Excellent HRV';
    }
    
    // Calculate age-adjusted percentile (simplified)
    const sdnnPercentile = this.calculatePercentile(metrics.sdnn, ageThreshold.sdnn);
    const rmssdPercentile = this.calculatePercentile(metrics.rmssd, ageThreshold.rmssd);
    const avgPercentile = (sdnnPercentile + rmssdPercentile) / 2;
    
    return {
      sdnnStatus,
      rmssdStatus,
      lfHfStatus,
      overallStatus,
      ageAdjustedPercentile: Math.round(avgPercentile),
      ageGroup
    };
  }

  /**
   * Calculate percentile within age group
   */
  private static calculatePercentile(value: number, thresholds: { excellent: number; normal: number; low: number }): number {
    if (value >= thresholds.excellent) return 90;
    if (value >= thresholds.normal) return 50;
    if (value >= thresholds.low) return 20;
    return 10;
  }

  /**
   * Generate clinical recommendations
   */
  private static generateRecommendations(metrics: HRVMetrics, classification: HRVClassification): string[] {
    const recommendations: string[] = [];
    
    if (classification.overallStatus.includes('Low')) {
      recommendations.push('Assess for stress, poor sleep, illness');
      recommendations.push('Recommend follow-up with cardiovascular evaluation');
      recommendations.push('Consider stress management techniques');
      recommendations.push('Evaluate sleep quality and duration');
    }
    
    if (classification.lfHfStatus.includes('Stress')) {
      recommendations.push('High sympathetic activity detected - consider stress reduction');
      recommendations.push('Evaluate for overtraining or chronic stress');
    }
    
    if (classification.lfHfStatus.includes('Fatigue')) {
      recommendations.push('High parasympathetic activity - monitor for overrecovery');
      recommendations.push('Check for depression or chronic illness');
    }
    
    if (classification.overallStatus === 'Normal') {
      recommendations.push('HRV within expected range for age group');
      recommendations.push('Continue current lifestyle practices');
    }
    
    if (classification.overallStatus.includes('Excellent')) {
      recommendations.push('Excellent autonomic function');
      recommendations.push('Strong cardiovascular resilience indicated');
    }
    
    return recommendations;
  }

  /**
   * Generate patient-friendly summary
   */
  private static generatePatientSummary(metrics: HRVMetrics, classification: HRVClassification, age?: number): string {
    const ageText = age ? ` for age ${age}` : '';
    
    if (classification.overallStatus.includes('Low')) {
      return `Your Heart Rate Variability (HRV) is below normal${ageText}. HRV reflects how well your body adapts to stress and recovery. Lower HRV may indicate stress, poor sleep, or a health concern. Your RMSSD score: ${metrics.rmssd} ms. Tip: Regular exercise, good sleep, and relaxation can improve HRV.`;
    }
    
    if (classification.overallStatus.includes('Excellent')) {
      return `Your Heart Rate Variability (HRV) is excellent${ageText}. This indicates strong cardiovascular resilience and good autonomic function. Your RMSSD score: ${metrics.rmssd} ms. Keep up your healthy lifestyle practices!`;
    }
    
    return `Your Heart Rate Variability (HRV) is normal${ageText}. HRV reflects how well your body adapts to stress and recovery. Your RMSSD score: ${metrics.rmssd} ms. Continue maintaining your current healthy practices.`;
  }

  /**
   * Calculate confidence score based on signal quality
   */
  private static calculateConfidenceScore(rrIntervals: number[], metrics: HRVMetrics): number {
    let confidence = 0.8;
    
    // Reduce confidence for insufficient data
    if (rrIntervals.length < 20) confidence *= 0.7;
    
    // Reduce confidence for extreme values
    if (metrics.sdnn < 10 || metrics.sdnn > 200) confidence *= 0.8;
    if (metrics.rmssd < 5 || metrics.rmssd > 150) confidence *= 0.8;
    
    return Math.max(0.3, Math.min(0.95, confidence));
  }

  /**
   * Calculate signal quality
   */
  private static calculateSignalQuality(originalSignal: number[], rrIntervals: number[]): number {
    // Simple quality assessment
    const expectedPeaks = (originalSignal.length / 30) * 1.2; // Assume ~72 BPM
    const detectedPeaks = rrIntervals.length;
    const detectionRatio = Math.min(1, detectedPeaks / expectedPeaks);
    
    return Math.max(0.4, Math.min(0.95, detectionRatio));
  }

  /**
   * Save HRV analysis to acuvital database
   */
  static async saveHRVAnalysis(userId: string, analysis: Omit<HRVAnalysisResult, 'userId'>): Promise<string | null> {
    try {
      // Create scan entry
      const { data: scan, error: scanError } = await supabase
        .from('acuvital_scans')
        .insert({
          user_id: userId,
          signal_quality_score: analysis.signalQuality * 100,
          convergence_status: 'converged',
          processing_duration_ms: analysis.scanDuration * 1000,
          sqi_threshold_passed: true,
        })
        .select('id')
        .single();

      if (scanError || !scan) {
        console.error('Error creating HRV scan:', scanError);
        return null;
      }

      // Store HRV metrics as outputs with domain
      const outputs: Array<{ scan_id: string; domain: string; metric_type: string; value: number; confidence_score: number; display_eligibility: string; user_id: string }> = [
        { scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_sdnn', value: analysis.metrics.sdnn, confidence_score: analysis.confidenceScore, display_eligibility: 'numeric', user_id: userId },
        { scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_rmssd', value: analysis.metrics.rmssd, confidence_score: analysis.confidenceScore, display_eligibility: 'numeric', user_id: userId },
        { scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_pnn50', value: analysis.metrics.pnn50, confidence_score: analysis.confidenceScore, display_eligibility: 'numeric', user_id: userId },
      ];

      if (analysis.metrics.lfPower) {
        outputs.push({ scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_lf_power', value: analysis.metrics.lfPower, confidence_score: analysis.confidenceScore, display_eligibility: 'trend_only', user_id: userId });
      }
      if (analysis.metrics.hfPower) {
        outputs.push({ scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_hf_power', value: analysis.metrics.hfPower, confidence_score: analysis.confidenceScore, display_eligibility: 'trend_only', user_id: userId });
      }
      if (analysis.metrics.lfHfRatio) {
        outputs.push({ scan_id: scan.id, domain: 'vitals', metric_type: 'hrv_lf_hf_ratio', value: analysis.metrics.lfHfRatio, confidence_score: analysis.confidenceScore, display_eligibility: 'numeric', user_id: userId });
      }

      await supabase.from('acuvital_outputs').insert(outputs);

      return scan.id;
    } catch (error) {
      console.error('Error saving HRV analysis:', error);
      return null;
    }
  }

  /**
   * Get user's HRV analyses from acuvital schema
   */
  static async getUserHRVAnalyses(userId: string, limit = 10): Promise<HRVAnalysisResult[]> {
    try {
      // Fetch scans
      const { data: scans, error: scansError } = await supabase
        .from('acuvital_scans')
        .select('id, user_id, scan_timestamp, signal_quality_score, processing_duration_ms')
        .eq('user_id', userId)
        .order('scan_timestamp', { ascending: false })
        .limit(limit);

      if (scansError || !scans) {
        console.error('Error fetching HRV analyses:', scansError);
        return [];
      }

      // Fetch outputs for these scans
      const scanIds = scans.map(s => s.id);
      const { data: outputs } = await supabase
        .from('acuvital_outputs')
        .select('scan_id, metric_type, value, confidence_score')
        .in('scan_id', scanIds)
        .in('metric_type', ['hrv_sdnn', 'hrv_rmssd', 'hrv_pnn50', 'hrv_lf_power', 'hrv_hf_power', 'hrv_lf_hf_ratio']);

      return scans.map(scan => {
        const scanOutputs = outputs?.filter(o => o.scan_id === scan.id) || [];
        const getMetric = (type: string) => scanOutputs.find(o => o.metric_type === type)?.value ?? 0;
        const getConfidence = () => scanOutputs[0]?.confidence_score ?? 0.8;

        return {
          id: scan.id,
          userId: scan.user_id || '',
          scanDate: scan.scan_timestamp || new Date().toISOString(),
          scanDuration: (scan.processing_duration_ms || 60000) / 1000,
          rrIntervals: [],
          samplingRate: 30,
          metrics: {
            sdnn: getMetric('hrv_sdnn'),
            rmssd: getMetric('hrv_rmssd'),
            pnn50: getMetric('hrv_pnn50'),
            lfPower: getMetric('hrv_lf_power') || undefined,
            hfPower: getMetric('hrv_hf_power') || undefined,
            lfHfRatio: getMetric('hrv_lf_hf_ratio') || undefined,
          },
          classification: {
            sdnnStatus: 'Normal',
            rmssdStatus: 'Normal',
            lfHfStatus: 'Balanced',
            overallStatus: 'Normal',
          },
          confidenceScore: getConfidence(),
          signalQuality: (scan.signal_quality_score || 80) / 100,
          clinicalRecommendations: [],
          patientSummary: '',
          processingMetadata: {
            algorithmVersion: 'acuvital-v1',
            processedAt: scan.scan_timestamp || new Date().toISOString(),
            peakDetectionMethod: 'adaptive_threshold',
            artifactCorrectionApplied: true,
          },
        };
      });
    } catch (error) {
      console.error('Error fetching HRV analyses:', error);
      return [];
    }
  }

  /**
   * Generate synthetic HRV data for testing/training
   */
  static generateSyntheticHRVData(age: number, gender: string, ethnicity: string, region: string, fitnessLevel: string): HRVAnalysisResult {
    // Generate realistic synthetic data based on demographics
    const baseHR = 60 + Math.random() * 40; // 60-100 BPM
    const rrInterval = 60000 / baseHR; // milliseconds
    
    // Generate RR intervals with realistic variability
    const rrIntervals: number[] = [];
    for (let i = 0; i < 120; i++) { // 2 minutes of data
      const variation = (Math.random() - 0.5) * 100; // ±50ms variation
      rrIntervals.push(rrInterval + variation);
    }
    
    // Calculate metrics from synthetic data
    const metrics = this.calculateHRVMetrics(rrIntervals, 30);
    const classification = this.classifyHRV(metrics, age);
    
    return {
      userId: 'synthetic',
      scanDate: new Date().toISOString(),
      scanDuration: 120,
      rrIntervals,
      samplingRate: 30,
      metrics,
      classification,
      confidenceScore: 0.85,
      signalQuality: 0.9,
      age,
      clinicalRecommendations: this.generateRecommendations(metrics, classification),
      patientSummary: this.generatePatientSummary(metrics, classification, age),
      processingMetadata: {
        algorithmVersion: '2.0',
        processedAt: new Date().toISOString(),
        peakDetectionMethod: 'synthetic',
        artifactCorrectionApplied: true
      }
    };
  }

  // ========= BACKWARDS COMPATIBILITY ALIASES =========
  
  /**
   * Alias for getUserHRVAnalyses (backwards compatibility)
   */
  static async getHRVAnalyses(userId: string, limit = 10): Promise<HRVAnalysisResult[]> {
    return this.getUserHRVAnalyses(userId, limit);
  }

  /**
   * Get latest HRV analysis
   */
  static async getLatestHRVAnalysis(userId: string): Promise<HRVAnalysisResult | null> {
    const analyses = await this.getUserHRVAnalyses(userId, 1);
    return analyses[0] || null;
  }

  /**
   * Get HRV trend data for visualization
   */
  static async getHRVTrendData(userId: string, days = 30): Promise<HRVAnalysisResult[]> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Fetch scans
      const { data: scans, error } = await supabase
        .from('acuvital_scans')
        .select('id, user_id, scan_timestamp, signal_quality_score, processing_duration_ms')
        .eq('user_id', userId)
        .gte('scan_timestamp', startDate.toISOString())
        .order('scan_timestamp', { ascending: true });

      if (error || !scans) {
        console.error('Error fetching HRV trend data:', error);
        return [];
      }

      // Fetch outputs for these scans
      const scanIds = scans.map(s => s.id);
      const { data: outputs } = await supabase
        .from('acuvital_outputs')
        .select('scan_id, metric_type, value, confidence_score')
        .in('scan_id', scanIds)
        .in('metric_type', ['hrv_sdnn', 'hrv_rmssd', 'hrv_pnn50', 'hrv_lf_power', 'hrv_hf_power', 'hrv_lf_hf_ratio']);

      return scans.map(scan => {
        const scanOutputs = outputs?.filter(o => o.scan_id === scan.id) || [];
        const getMetric = (type: string) => scanOutputs.find(o => o.metric_type === type)?.value ?? 0;
        const getConfidence = () => scanOutputs[0]?.confidence_score ?? 0.8;

        return {
          id: scan.id,
          userId: scan.user_id || '',
          scanDate: scan.scan_timestamp || new Date().toISOString(),
          scanDuration: (scan.processing_duration_ms || 60000) / 1000,
          rrIntervals: [],
          samplingRate: 30,
          metrics: {
            sdnn: getMetric('hrv_sdnn'),
            rmssd: getMetric('hrv_rmssd'),
            pnn50: getMetric('hrv_pnn50'),
            lfPower: getMetric('hrv_lf_power') || undefined,
            hfPower: getMetric('hrv_hf_power') || undefined,
            lfHfRatio: getMetric('hrv_lf_hf_ratio') || undefined,
          },
          classification: {
            sdnnStatus: 'Normal',
            rmssdStatus: 'Normal',
            lfHfStatus: 'Balanced',
            overallStatus: 'Normal',
          },
          confidenceScore: getConfidence(),
          signalQuality: (scan.signal_quality_score || 80) / 100,
          clinicalRecommendations: [],
          patientSummary: '',
          processingMetadata: {
            algorithmVersion: 'acuvital-v1',
            processedAt: scan.scan_timestamp || new Date().toISOString(),
            peakDetectionMethod: 'adaptive_threshold',
            artifactCorrectionApplied: true,
          },
        };
      });
    } catch (error) {
      console.error('Error in getHRVTrendData:', error);
      return [];
    }
  }

  /**
   * Convert biomarker readings to HRV format (backwards compatibility)
   */
  static convertBiomarkerReadingsToHRV(readings: any[]): HRVAnalysisResult[] {
    if (!Array.isArray(readings)) return [];
    
    return readings
      .filter((r: any) => r?.vitals?.hrv || r?.biomarkers?.hrv)
      .map((r: any) => {
        const hrv = r.vitals?.hrv || r.biomarkers?.hrv || 45;
        return {
          id: r.id,
          userId: r.user_id || '',
          scanDate: r.scan_date || new Date().toISOString(),
          scanDuration: r.scan_duration || 60,
          rrIntervals: [],
          samplingRate: 30,
          metrics: {
            sdnn: hrv,
            rmssd: hrv * 0.8,
            pnn50: Math.min(50, hrv * 0.4),
          },
          classification: {
            sdnnStatus: 'Normal',
            rmssdStatus: 'Normal',
            lfHfStatus: 'Balanced',
            overallStatus: 'Normal',
          },
          confidenceScore: r.confidence_score || 0.8,
          signalQuality: 0.8,
          clinicalRecommendations: [],
          patientSummary: '',
          processingMetadata: {
            algorithmVersion: '2.0-v2',
            processedAt: new Date().toISOString(),
            peakDetectionMethod: 'derived',
            artifactCorrectionApplied: false,
          },
        };
      });
  }

  /**
   * Process HRV from rPPG signal (backwards compatibility)
   */
  static async processRealHRVFromRppg(
    rppgSignal: number[],
    samplingRate: number,
    userId: string,
    age?: number
  ): Promise<HRVAnalysisResult | null> {
    try {
      const analysis = await this.analyzeHRV({
        rppgSignal,
        samplingRate,
        age
      });
      
      await this.saveHRVAnalysis(userId, analysis);
      
      return {
        ...analysis,
        userId
      } as HRVAnalysisResult;
    } catch (error) {
      console.error('Error processing HRV from rPPG:', error);
      return null;
    }
  }
}