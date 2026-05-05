/**
 * HR Correction Engine
 * Main orchestrator for accurate heart rate estimation
 * Includes post-processing correction modules for underestimation fix
 * Includes RAW rPPG HR Correction Governors (pre-FFT layer)
 */

import type { 
  HRCorrectionResult, 
  HRCorrectionConfig,
  HRDiagnostics,
  HRRawWaveform,
  HRFFTEstimate,
  HRPeakEstimate,
  HRFinalEstimate
} from './types';
import { extractGreenChannelPPG } from './greenChannelExtractor';
import { computeFFTHeartRate } from './fftAnalyzer';
import { detectHeartRatePeaks } from './peakDetector';
import { 
  getCalibrationProfile, 
  computeFinalEstimate,
  updateCalibration,
  resetCalibration,
  getCalibrationStats
} from './calibrationLayer';
import { 
  applyHRPostProcessing, 
  resetPostProcessingState,
  getCorrectionLogs,
  getCorrectionStats,
  type HRPostProcessingResult,
  type HRPostProcessingConfig
} from './postProcessing';
import { resetFundamentalFrequencyState } from './fundamentalFrequencyResolver';
import { 
  applyRawGovernors, 
  resetRawGovernorState,
  type RawGovernorContext 
} from './rawGovernors';

/**
 * RAW HR PASSTHROUGH MODE
 * Set to TRUE to bypass ALL calibration and post-processing
 * Displays raw FFT HR directly without any modifications
 * Set to FALSE to re-enable processing when calibration is fixed
 */
export const RAW_HR_PASSTHROUGH = false;

// Extended configuration with post-processing options
export interface HRCorrectionConfigExtended extends HRCorrectionConfig {
  postProcessing?: Partial<HRPostProcessingConfig>;
  userAge?: number;
  userHealthData?: any;
  baselineHR?: number;
  baselineValid?: boolean;
}

// Default configuration
const DEFAULT_CONFIG: HRCorrectionConfig = {
  targetFPS: 30,
  smoothingWindowMs: 2500,
  peakThresholdAdaptive: true,
  useCalibration: true,
  minConfidenceThreshold: 0.3
};

let rollingHRBuffer: number[] = [];

export class HRCorrectionEngine {
  private config: HRCorrectionConfigExtended;
  private userId?: string;
  private deviceId?: string;
  private lastResult: HRCorrectionResult | null = null;
  private postProcessingResult: HRPostProcessingResult | null = null;

  constructor(
    config: Partial<HRCorrectionConfigExtended> = {},
    userId?: string,
    deviceId?: string
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.userId = userId;
    this.deviceId = deviceId;
  }

  processGreenChannel(
    greenChannel: number[], 
    timestamps?: number[],
    rawContext?: Partial<RawGovernorContext>
  ): HRCorrectionResult {
    const startTime = performance.now();
    
    // ============================================
    // STEP 0: Apply RAW rPPG HR Correction Governors (Pre-FFT Layer)
    // These governors filter the signal BEFORE any spectral analysis
    // CRITICAL: Pass baselineHR from config to governors
    // ============================================
    const governorContext: RawGovernorContext = {
      fps: this.config.targetFPS,
      baselineHR: this.config.baselineHR,
      baselineValid: this.config.baselineValid ?? (this.config.baselineHR !== undefined && this.config.baselineHR > 0),
      ...rawContext
    };
    
    const rawGovernorResult = applyRawGovernors(greenChannel, governorContext);
    
    // Log raw governor summary
    if (rawGovernorResult.governorsApplied.length > 0) {
      console.log(`🛡️ RAW GOVERNORS APPLIED: ${rawGovernorResult.governorsApplied.join(', ')}`);
    }
    if (rawGovernorResult.rejections.length > 0) {
      console.log(`❌ RAW GOVERNOR REJECTIONS: ${rawGovernorResult.rejections.map(r => r.reason).join(', ')}`);
    }
    
    // ════════════════════════════════════════════════════════════════════════
    // CRITICAL: If pulse existence is NOT proven, SUPPRESS HR completely
    // This is the ONLY correct behavior per the Pulse-Existence System Law
    // ════════════════════════════════════════════════════════════════════════
    if (rawGovernorResult.suppressedReason || rawGovernorResult.finalHrCandidate === null || rawGovernorResult.pulseExistenceProven === false) {
      console.log(`🚫 [HR SUPPRESSION] Pulse existence NOT proven - HR MUST BE NULL`);
      console.log(`   Reason: ${rawGovernorResult.suppressedReason || 'finalHrCandidate is null'}`);
      console.log(`   Baseline: ${this.config.baselineHR || 'N/A'} bpm, Valid: ${this.config.baselineValid}`);
      
      // Return a result with null HR - signaling suppression
      const processingTime = performance.now() - startTime;
      const rawWaveform = extractGreenChannelPPG(rawGovernorResult.filteredSignal, timestamps, this.config.targetFPS);
      
      const suppressedFftEstimate: HRFFTEstimate = {
        hrFromFFT: 0,
        confidence: 0,
        dominantFrequency: 0,
        snr: 0,
        spectralPower: [],
        frequencyBins: []
      };
      
      const suppressedPeakEstimate: HRPeakEstimate = {
        hrFromPeaks: 0,
        confidence: 0,
        hrVariability: 0,
        rrIntervals: [],
        peakIndices: []
      };
      
      const suppressedFinalEstimate: HRFinalEstimate = {
        hr_immediate: 0,
        hr_rolling5s: 0,
        hr_corrected: 0,
        confidence: 0,
        method: 'suppressed',
        calibrationApplied: false
      };
      
      const diagnostics = this.generateDiagnostics(rawWaveform, suppressedFftEstimate, suppressedPeakEstimate, processingTime);
      diagnostics.signalQuality = 'poor';
      diagnostics.hrSuppressionReason = rawGovernorResult.suppressedReason || 'pulse_existence_not_proven';
      
      const suppressedResult: HRCorrectionResult = {
        rawWaveform,
        fftEstimate: suppressedFftEstimate,
        peakEstimate: suppressedPeakEstimate,
        finalEstimate: suppressedFinalEstimate,
        diagnostics
      };
      
      this.lastResult = suppressedResult;
      this.postProcessingResult = null;
      return suppressedResult;
    }
    
    // Use filtered signal from raw governors for downstream processing
    const rawWaveform = extractGreenChannelPPG(rawGovernorResult.filteredSignal, timestamps, this.config.targetFPS);
    const fftEstimate = computeFFTHeartRate(rawWaveform);
    const peakEstimate = detectHeartRatePeaks(rawWaveform);
    const processingTime = performance.now() - startTime;
    const diagnostics = this.generateDiagnostics(rawWaveform, fftEstimate, peakEstimate, processingTime);

    // RAW HR PASSTHROUGH: Return raw FFT HR directly, bypass all calibration & post-processing
    if (RAW_HR_PASSTHROUGH) {
      const rawHR = Math.round(fftEstimate.hrFromFFT);
      console.log(`🔓 RAW HR PASSTHROUGH: Using raw FFT HR = ${rawHR} bpm (bypassing calibration & post-processing)`);
      
      const finalEstimate: HRFinalEstimate = {
        hr_immediate: rawHR,
        hr_rolling5s: rawHR,
        hr_corrected: rawHR,
        confidence: fftEstimate.confidence,
        method: 'fft',
        calibrationApplied: false
      };

      const result: HRCorrectionResult = { rawWaveform, fftEstimate, peakEstimate, finalEstimate, diagnostics };
      this.lastResult = result;
      this.postProcessingResult = null;
      return result;
    }

    // Normal processing path (when RAW_HR_PASSTHROUGH = false)
    const calibrationProfile = getCalibrationProfile(this.userId, this.deviceId);
    const finalEstimate = computeFinalEstimate(
      fftEstimate.hrFromFFT, fftEstimate.confidence,
      peakEstimate.hrFromPeaks, peakEstimate.confidence,
      rollingHRBuffer, calibrationProfile
    );

    const result: HRCorrectionResult = { rawWaveform, fftEstimate, peakEstimate, finalEstimate, diagnostics };

    // Apply post-processing correction pipeline (background)
    this.postProcessingResult = applyHRPostProcessing(result, this.config.postProcessing, {
      age: this.config.userAge,
      healthData: this.config.userHealthData
    });

    result.finalEstimate = {
      ...result.finalEstimate,
      hr_corrected: this.postProcessingResult.hr_final,
      hr_immediate: this.postProcessingResult.hr_final
    };

    this.lastResult = result;
    return result;
  }

  getRawWaveform(): HRRawWaveform | null { return this.lastResult?.rawWaveform || null; }
  getFFTEstimate(): HRFFTEstimate | null { return this.lastResult?.fftEstimate || null; }
  getFinalEstimate(): HRFinalEstimate | null { return this.lastResult?.finalEstimate || null; }
  getPostProcessingResult(): HRPostProcessingResult | null { return this.postProcessingResult; }
  getCorrectionLogs() { return getCorrectionLogs(); }
  getCorrectionStats() { return getCorrectionStats(); }

  calibrateWithReference(referenceHR: number): void {
    if (this.lastResult) {
      updateCalibration(this.userId, this.deviceId, this.lastResult.finalEstimate.hr_immediate, referenceHR);
    }
  }

  resetCalibration(): void { resetCalibration(this.userId, this.deviceId); }
  getCalibrationStats() { return getCalibrationStats(); }

  resetBuffer(): void {
    rollingHRBuffer = [];
    this.lastResult = null;
    this.postProcessingResult = null;
    resetPostProcessingState();
    resetFundamentalFrequencyState(); // Reset anti-collapse tracking
    resetRawGovernorState(); // Reset raw governor state
  }

  private generateDiagnostics(waveform: HRRawWaveform, fft: HRFFTEstimate, peaks: HRPeakEstimate, processingTimeMs: number): HRDiagnostics {
    const fpsMismatch = Math.abs(waveform.fps - this.config.targetFPS) > 5;
    const avgConfidence = (fft.confidence + peaks.confidence) / 2;
    let signalQuality: 'excellent' | 'good' | 'fair' | 'poor';
    if (avgConfidence > 0.8 && fft.snr > 10) signalQuality = 'excellent';
    else if (avgConfidence > 0.6 && fft.snr > 5) signalQuality = 'good';
    else if (avgConfidence > 0.3) signalQuality = 'fair';
    else signalQuality = 'poor';
    return {
      fpsDetected: waveform.fps, fpsMismatch, signalQuality,
      motionArtifacts: peaks.hrVariability > 100 || peaks.rrIntervals.length < 3,
      lightingIssues: fft.snr < 3,
      processingTimeMs: Math.round(processingTimeMs * 100) / 100
    };
  }
}

let engineInstance: HRCorrectionEngine | null = null;

export function getHRCorrectionEngine(config?: Partial<HRCorrectionConfigExtended>, userId?: string, deviceId?: string): HRCorrectionEngine {
  if (!engineInstance || userId || deviceId) {
    engineInstance = new HRCorrectionEngine(config, userId, deviceId);
  }
  return engineInstance;
}

/**
 * v7.1.0: Fully destroy the singleton instance to prevent state carryover between scans
 * Call this at scan completion to ensure fresh state for next scan
 */
export function destroyHRCorrectionEngine(): void {
  if (engineInstance) {
    engineInstance.resetBuffer();
    engineInstance = null;
    console.log('🔥 [v7.1.0] HRCorrectionEngine singleton destroyed - ready for fresh scan');
  }
}

export function estimateHeartRate(greenChannel: number[], timestamps?: number[], userId?: string): number {
  const engine = getHRCorrectionEngine({}, userId);
  const result = engine.processGreenChannel(greenChannel, timestamps);
  return result.finalEstimate.hr_corrected;
}
