/**
 * MODULE 1: Respiratory Signal Extraction
 * Extracts respiratory-related signals from facial video using multiple methods
 */

import { RespiratorySignalInput, RespiratorySignalOutput } from './types';

export class RespiratorySignalExtractor {
  private readonly RESPIRATORY_FREQ_MIN = 0.1; // 6 breaths/min
  private readonly RESPIRATORY_FREQ_MAX = 0.5; // 30 breaths/min

  /**
   * Extract respiratory signal from rPPG and motion data
   */
  extract(input: RespiratorySignalInput): RespiratorySignalOutput {
    // Method 1: Low-frequency modulation of rPPG pulse amplitude
    const amplitudeModulation = this.extractAmplitudeModulation(input.rppgWaveform, input.frameRate);
    
    // Method 2: Respiratory sinus arrhythmia (RSA) patterns from HRV
    const rsaPattern = this.extractRSAPattern(input.hrvData.rrIntervals);
    
    // Method 3: Facial micro-motion detection
    const motionSignal = this.extractMotionBasedSignal(input.motionData, input.frameRate);
    
    // Method 4: Green channel low-frequency oscillations
    const greenLowFreq = this.extractGreenChannelOscillations(input.greenChannelData, input.frameRate);

    // Compute quality scores for each method
    const qualities = {
      amplitude: this.computeSignalQuality(amplitudeModulation),
      rsa: this.computeSignalQuality(rsaPattern),
      motion: this.computeSignalQuality(motionSignal),
      green: this.computeSignalQuality(greenLowFreq)
    };

    // Fuse signals using quality-weighted combination
    const { fusedSignal, primaryMethod } = this.fuseSignals(
      [amplitudeModulation, rsaPattern, motionSignal, greenLowFreq],
      [qualities.amplitude, qualities.rsa, qualities.motion, qualities.green]
    );

    // Overall signal quality
    const signalQualityScore = Math.max(
      qualities.amplitude,
      qualities.rsa,
      qualities.motion,
      qualities.green
    ) * 0.7 + (qualities.amplitude + qualities.rsa + qualities.motion + qualities.green) / 4 * 0.3;

    return {
      rawRespiratorySignal: fusedSignal,
      signalQualityScore: Math.min(1, Math.max(0, signalQualityScore)),
      extractionMethod: primaryMethod
    };
  }

  /**
   * Extract respiratory signal from pulse amplitude modulation
   */
  private extractAmplitudeModulation(rppgWaveform: number[], frameRate: number): number[] {
    if (rppgWaveform.length < frameRate * 5) {
      return this.generateDefaultSignal(rppgWaveform.length);
    }

    // Compute envelope of rPPG signal
    const windowSize = Math.floor(frameRate * 0.5); // 0.5 second window
    const envelope: number[] = [];
    
    for (let i = 0; i < rppgWaveform.length; i++) {
      const start = Math.max(0, i - windowSize);
      const end = Math.min(rppgWaveform.length, i + windowSize);
      const window = rppgWaveform.slice(start, end);
      const maxVal = Math.max(...window);
      const minVal = Math.min(...window);
      envelope.push((maxVal - minVal) / 2);
    }

    // Bandpass filter to respiratory frequency range
    return this.bandpassFilter(envelope, frameRate, this.RESPIRATORY_FREQ_MIN, this.RESPIRATORY_FREQ_MAX);
  }

  /**
   * Extract respiratory pattern from RSA in HRV
   */
  private extractRSAPattern(rrIntervals: number[]): number[] {
    if (rrIntervals.length < 10) {
      return [];
    }

    // RSA manifests as HR variations synchronized with breathing
    // Detrend RR intervals
    const mean = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const detrended = rrIntervals.map(rr => rr - mean);
    
    // Apply smoothing to extract respiratory component
    const smoothed: number[] = [];
    const smoothWindow = 3;
    
    for (let i = 0; i < detrended.length; i++) {
      const start = Math.max(0, i - smoothWindow);
      const end = Math.min(detrended.length, i + smoothWindow + 1);
      const window = detrended.slice(start, end);
      smoothed.push(window.reduce((a, b) => a + b, 0) / window.length);
    }

    return smoothed;
  }

  /**
   * Extract respiratory signal from facial micro-motion
   */
  private extractMotionBasedSignal(motionData: number[], frameRate: number): number[] {
    if (motionData.length < frameRate * 3) {
      return this.generateDefaultSignal(motionData.length);
    }

    // Bandpass filter motion data to respiratory frequencies
    return this.bandpassFilter(motionData, frameRate, this.RESPIRATORY_FREQ_MIN, this.RESPIRATORY_FREQ_MAX);
  }

  /**
   * Extract low-frequency oscillations from green channel
   */
  private extractGreenChannelOscillations(greenChannel: number[], frameRate: number): number[] {
    if (greenChannel.length < frameRate * 5) {
      return this.generateDefaultSignal(greenChannel.length);
    }

    // Remove DC component
    const mean = greenChannel.reduce((a, b) => a + b, 0) / greenChannel.length;
    const centered = greenChannel.map(v => v - mean);

    // Bandpass filter to respiratory range
    return this.bandpassFilter(centered, frameRate, this.RESPIRATORY_FREQ_MIN, this.RESPIRATORY_FREQ_MAX);
  }

  /**
   * Simple bandpass filter using moving average difference
   */
  private bandpassFilter(signal: number[], sampleRate: number, lowFreq: number, highFreq: number): number[] {
    if (signal.length === 0) return [];

    // Low-pass filter (remove high frequencies)
    const lowPassWindow = Math.floor(sampleRate / (2 * highFreq));
    const lowPassed = this.movingAverage(signal, Math.max(1, lowPassWindow));

    // High-pass filter (remove DC and very low frequencies)
    const highPassWindow = Math.floor(sampleRate / (2 * lowFreq));
    const highPassed: number[] = [];
    
    for (let i = 0; i < lowPassed.length; i++) {
      const start = Math.max(0, i - highPassWindow);
      const end = Math.min(lowPassed.length, i + highPassWindow + 1);
      const window = lowPassed.slice(start, end);
      const localMean = window.reduce((a, b) => a + b, 0) / window.length;
      highPassed.push(lowPassed[i] - localMean);
    }

    return highPassed;
  }

  /**
   * Moving average filter
   */
  private movingAverage(signal: number[], windowSize: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < signal.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(signal.length, i + Math.floor(windowSize / 2) + 1);
      const window = signal.slice(start, end);
      result.push(window.reduce((a, b) => a + b, 0) / window.length);
    }
    return result;
  }

  /**
   * Compute signal quality based on periodicity and SNR
   */
  private computeSignalQuality(signal: number[]): number {
    if (signal.length < 10) return 0;

    // Compute variance (signal power)
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    const variance = signal.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / signal.length;
    
    if (variance < 1e-10) return 0;

    // Simple periodicity check using autocorrelation at expected respiratory lag
    const expectedPeriod = Math.floor(signal.length / 4); // ~15 breaths/min equivalent
    let autocorr = 0;
    let count = 0;
    
    for (let i = 0; i < signal.length - expectedPeriod; i++) {
      autocorr += (signal[i] - mean) * (signal[i + expectedPeriod] - mean);
      count++;
    }
    
    const normalizedAutocorr = count > 0 ? autocorr / (count * variance) : 0;
    
    // Quality based on autocorrelation strength
    return Math.min(1, Math.max(0, (normalizedAutocorr + 1) / 2));
  }

  /**
   * Fuse multiple respiratory signals using quality weights
   */
  private fuseSignals(
    signals: number[][],
    qualities: number[]
  ): { fusedSignal: number[]; primaryMethod: RespiratorySignalOutput['extractionMethod'] } {
    const methods: RespiratorySignalOutput['extractionMethod'][] = [
      'amplitude_modulation', 'rsa_pattern', 'motion_detection', 'fusion'
    ];
    
    // Find best single method
    const bestIdx = qualities.indexOf(Math.max(...qualities));
    
    // If best quality is high enough, use that method
    if (qualities[bestIdx] > 0.7) {
      return {
        fusedSignal: signals[bestIdx],
        primaryMethod: methods[bestIdx]
      };
    }

    // Otherwise, fuse signals
    const totalQuality = qualities.reduce((a, b) => a + b, 0);
    if (totalQuality < 0.1) {
      return {
        fusedSignal: signals[0].length > 0 ? signals[0] : [],
        primaryMethod: 'fusion'
      };
    }

    const weights = qualities.map(q => q / totalQuality);
    const maxLen = Math.max(...signals.map(s => s.length));
    const fusedSignal: number[] = new Array(maxLen).fill(0);

    for (let i = 0; i < maxLen; i++) {
      for (let j = 0; j < signals.length; j++) {
        if (i < signals[j].length) {
          fusedSignal[i] += signals[j][i] * weights[j];
        }
      }
    }

    return { fusedSignal, primaryMethod: 'fusion' };
  }

  /**
   * Generate default signal when input is insufficient
   */
  private generateDefaultSignal(length: number): number[] {
    return new Array(Math.max(0, length)).fill(0);
  }
}

export const respiratorySignalExtractor = new RespiratorySignalExtractor();
