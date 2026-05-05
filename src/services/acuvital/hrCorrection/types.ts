/**
 * HR Correction Module Types
 * Comprehensive type definitions for accurate heart rate estimation
 */

export interface HRRawWaveform {
  timestamps: number[];       // Timestamps in ms
  greenChannel: number[];     // Raw green channel values
  fps: number;                // Detected frames per second
  duration: number;           // Total duration in seconds
}

export interface HRFFTEstimate {
  dominantFrequency: number;  // Hz
  hrFromFFT: number;          // BPM from FFT
  spectralPower: number[];    // Power spectrum
  frequencyBins: number[];    // Frequency bins (Hz)
  snr: number;                // Signal-to-noise ratio
  confidence: number;         // 0-1 confidence
}

export interface HRPeakEstimate {
  peakIndices: number[];      // Indices of detected peaks
  rrIntervals: number[];      // RR intervals in ms
  hrFromPeaks: number;        // BPM from peak detection
  hrVariability: number;      // Standard deviation of HR
  confidence: number;         // 0-1 confidence
}

export interface HRFinalEstimate {
  hr_immediate: number;       // Instantaneous HR
  hr_rolling5s: number;       // 5-second rolling average
  hr_corrected: number;       // After calibration
  confidence: number;         // 0-1 overall confidence
  method: 'fft' | 'peaks' | 'fusion' | 'suppressed';
  calibrationApplied: boolean;
}

export interface HRCalibrationProfile {
  userId?: string;
  deviceId?: string;
  biasOffset: number;         // Additive correction
  scaleFactor: number;        // Multiplicative correction
  lastUpdated: number;        // Timestamp
  sampleCount: number;        // Number of calibration samples
  meanError: number;          // Mean error from reference
}

export interface HRCorrectionResult {
  rawWaveform: HRRawWaveform;
  fftEstimate: HRFFTEstimate;
  peakEstimate: HRPeakEstimate;
  finalEstimate: HRFinalEstimate;
  diagnostics: HRDiagnostics;
}

export interface HRDiagnostics {
  fpsDetected: number;
  fpsMismatch: boolean;
  signalQuality: 'excellent' | 'good' | 'fair' | 'poor';
  motionArtifacts: boolean;
  lightingIssues: boolean;
  processingTimeMs: number;
  hrSuppressionReason?: string; // Reason HR was suppressed by governors
}

export interface HRCorrectionConfig {
  targetFPS: number;
  smoothingWindowMs: number;    // 2000-3000ms recommended
  peakThresholdAdaptive: boolean;
  useCalibration: boolean;
  minConfidenceThreshold: number;
}
