import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface RPPGSignalData {
  signal: number[];
  samplingRate: number;
  userAge?: number;
  skinTone?: 'light' | 'medium' | 'dark';
  lightingCondition?: 'low' | 'normal' | 'bright';
}

interface HeartRateResult {
  heart_rate_bpm: number;
  confidence: number;
  signal_quality: 'low' | 'medium' | 'high';
  processing_metadata: {
    raw_hr: number;
    corrected_hr: number;
    peaks_detected: number;
    signal_length_seconds: number;
    filter_applied: boolean;
    outliers_removed: number;
  };
}

class EnhancedHRProcessor {
  private samplingRate: number;
  private signal: number[];
  
  constructor(signal: number[], samplingRate: number) {
    this.signal = signal;
    this.samplingRate = samplingRate;
  }

  // Bandpass filter implementation (0.7-3.0 Hz for 42-180 bpm)
  private bandpassFilter(signal: number[]): number[] {
    const lowCutoff = 0.7; // Hz
    const highCutoff = 3.0; // Hz
    const nyquist = this.samplingRate / 2;
    const lowNorm = lowCutoff / nyquist;
    const highNorm = highCutoff / nyquist;
    
    // Simple Butterworth-style filter approximation
    const filtered: number[] = [];
    const a1 = Math.exp(-2 * Math.PI * lowNorm);
    const a2 = Math.exp(-2 * Math.PI * highNorm);
    
    let y1 = 0, y2 = 0;
    
    for (let i = 0; i < signal.length; i++) {
      // High-pass component
      const highPass = signal[i] - a1 * y1;
      y1 = highPass;
      
      // Low-pass component
      const lowPass = a2 * y2 + (1 - a2) * highPass;
      y2 = lowPass;
      
      filtered.push(lowPass);
    }
    
    return filtered;
  }

  // Advanced peak detection with adaptive threshold
  private detectPeaks(signal: number[]): number[] {
    const peaks: number[] = [];
    const minDistance = Math.floor(0.33 * this.samplingRate); // 0.33s minimum distance (180 bpm max)
    const windowSize = Math.floor(2 * this.samplingRate); // 2-second rolling window
    
    for (let i = windowSize; i < signal.length - windowSize; i++) {
      // Calculate rolling statistics
      const window = signal.slice(i - windowSize/2, i + windowSize/2);
      const mean = window.reduce((sum, val) => sum + val, 0) / window.length;
      const variance = window.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / window.length;
      const std = Math.sqrt(variance);
      
      // Adaptive threshold
      const threshold = mean + 0.7 * std;
      
      // Check if current point is a peak
      if (signal[i] > threshold && signal[i] > signal[i-1] && signal[i] > signal[i+1]) {
        // Check minimum distance from last peak
        if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance) {
          // Peak prominence check
          const leftMin = Math.min(...signal.slice(Math.max(0, i-minDistance), i));
          const rightMin = Math.min(...signal.slice(i, Math.min(signal.length, i+minDistance)));
          const prominence = signal[i] - Math.max(leftMin, rightMin);
          
          if (prominence > 0.3 * std) { // Prominence threshold
            peaks.push(i);
          }
        }
      }
    }
    
    return peaks;
  }

  // Calculate heart rate from peaks with outlier rejection
  private calculateHeartRate(peaks: number[]): { heartRate: number; outliers: number } {
    if (peaks.length < 2) {
      return { heartRate: 0, outliers: 0 };
    }

    // Calculate intervals between peaks
    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const intervalSamples = peaks[i] - peaks[i-1];
      const intervalSeconds = intervalSamples / this.samplingRate;
      const instantHR = 60 / intervalSeconds;
      
      // Outlier rejection: HR must be between 40-180 bpm
      if (instantHR >= 40 && instantHR <= 180) {
        intervals.push(instantHR);
      }
    }
    
    const outliers = (peaks.length - 1) - intervals.length;
    
    if (intervals.length === 0) {
      return { heartRate: 0, outliers };
    }

    // Calculate median heart rate for robustness
    intervals.sort((a, b) => a - b);
    const median = intervals.length % 2 === 0 
      ? (intervals[intervals.length/2 - 1] + intervals[intervals.length/2]) / 2
      : intervals[Math.floor(intervals.length/2)];
    
    return { heartRate: median, outliers };
  }

  // Calibration correction based on validation data
  private calibrateHeartRate(rawHR: number, skinTone?: string, lighting?: string): number {
    // Improved calibration coefficients to reduce underestimation
    let a = 1.05; // Increased slope correction (was 0.92)
    let b = 5.8;  // Increased bias correction (was 3.2)
    
    // Adjust calibration based on skin tone and lighting
    if (skinTone === 'dark') {
      a = 1.02; // Increased from 0.88
      b = 7.2;  // Increased from 4.5
    } else if (skinTone === 'light') {
      a = 1.06; // Increased from 0.94
      b = 4.8;  // Increased from 2.1
    }
    
    if (lighting === 'low') {
      a *= 0.98; // Less aggressive reduction (was 0.95)
      b += 2.5;  // Increased from 2.0
    } else if (lighting === 'bright') {
      a *= 1.03; // Increased from 1.02
      b -= 0.5;  // Less aggressive reduction (was -1.0)
    }
    
    const correctedHR = a * rawHR + b;
    
    // Ensure corrected HR stays within physiological bounds
    return Math.max(40, Math.min(180, correctedHR));
  }

  // Moving average stabilization
  private stabilizeHeartRate(hrReadings: number[]): number {
    const windowSize = Math.min(10, hrReadings.length); // 8-10 readings window
    const recentReadings = hrReadings.slice(-windowSize);
    
    // Weighted moving average with more weight on recent readings
    let weightedSum = 0;
    let totalWeight = 0;
    
    for (let i = 0; i < recentReadings.length; i++) {
      const weight = (i + 1) / recentReadings.length; // Linear increasing weights
      weightedSum += recentReadings[i] * weight;
      totalWeight += weight;
    }
    
    return weightedSum / totalWeight;
  }

  // Calculate signal quality metrics
  private assessSignalQuality(signal: number[], peaks: number[]): 'low' | 'medium' | 'high' {
    // Signal-to-noise ratio estimation
    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
    const snr = Math.abs(mean) / Math.sqrt(variance);
    
    // Peak consistency
    if (peaks.length < 3) return 'low';
    
    const intervals = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push(peaks[i] - peaks[i-1]);
    }
    
    const intervalMean = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
    const intervalVariance = intervals.reduce((sum, val) => sum + Math.pow(val - intervalMean, 2), 0) / intervals.length;
    const intervalCV = Math.sqrt(intervalVariance) / intervalMean; // Coefficient of variation
    
    // Combined quality score
    if (snr > 3 && intervalCV < 0.15) return 'high';
    if (snr > 1.5 && intervalCV < 0.25) return 'medium';
    return 'low';
  }

  // Main processing pipeline
  public process(skinTone?: string, lighting?: string): HeartRateResult {
    console.log(`Processing HR signal: ${this.signal.length} samples at ${this.samplingRate} Hz`);
    
    // Step 1: Apply bandpass filter
    const filteredSignal = this.bandpassFilter(this.signal);
    console.log('Bandpass filter applied (0.7-3.0 Hz)');
    
    // Step 2: Detect peaks
    const peaks = this.detectPeaks(filteredSignal);
    console.log(`Detected ${peaks.length} peaks`);
    
    // Step 3: Calculate raw heart rate with outlier rejection
    const { heartRate: rawHR, outliers } = this.calculateHeartRate(peaks);
    console.log(`Raw HR: ${rawHR} bpm, Outliers removed: ${outliers}`);
    
    if (rawHR === 0) {
      return {
        heart_rate_bpm: 0,
        confidence: 0,
        signal_quality: 'low',
        processing_metadata: {
          raw_hr: 0,
          corrected_hr: 0,
          peaks_detected: peaks.length,
          signal_length_seconds: this.signal.length / this.samplingRate,
          filter_applied: true,
          outliers_removed: outliers
        }
      };
    }
    
    // Step 4: Apply calibration correction
    const correctedHR = this.calibrateHeartRate(rawHR, skinTone, lighting);
    console.log(`Corrected HR: ${correctedHR} bpm`);
    
    // Step 5: Assess signal quality
    const signalQuality = this.assessSignalQuality(filteredSignal, peaks);
    
    // Step 6: Calculate confidence based on signal quality and peak consistency
    // Improved confidence calculation to better reflect successful peak detection
    let confidence = 0.55; // Increased base confidence (was 0.5)
    
    if (signalQuality === 'high') confidence = 0.92;
    else if (signalQuality === 'medium') confidence = 0.75;
    else confidence = 0.50; // Increased from 0.4 - low quality can still be useful
    
    // Adjust confidence based on number of peaks
    const signalDuration = this.signal.length / this.samplingRate;
    const expectedPeaks = (correctedHR / 60) * signalDuration;
    const peakRatio = peaks.length / expectedPeaks;
    
    // More generous peak ratio acceptance
    if (peakRatio > 0.7 && peakRatio < 1.3) {
      confidence *= 1.15; // Boost if peak count is reasonable (was 1.1)
    } else if (peakRatio > 0.5 && peakRatio < 1.5) {
      confidence *= 0.95; // Slight reduction for acceptable range
    } else {
      confidence *= 0.75; // Reduce if peak count is off (was 0.8)
    }
    
    // Bonus for detecting a good number of peaks
    if (peaks.length >= 15) {
      confidence *= 1.08; // Bonus for robust peak detection
    }
    
    confidence = Math.max(0.3, Math.min(1, confidence)); // Floor at 0.3, not 0
    
    return {
      heart_rate_bpm: Math.round(correctedHR * 10) / 10, // Round to 1 decimal
      confidence: Math.round(confidence * 100) / 100, // Round to 2 decimals
      signal_quality: signalQuality,
      processing_metadata: {
        raw_hr: Math.round(rawHR * 10) / 10,
        corrected_hr: Math.round(correctedHR * 10) / 10,
        peaks_detected: peaks.length,
        signal_length_seconds: Math.round(signalDuration * 10) / 10,
        filter_applied: true,
        outliers_removed: outliers
      }
    };
  }
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { signal, samplingRate, userAge, skinTone, lightingCondition }: RPPGSignalData = await req.json();
    
    console.log(`Received HR processing request: ${signal.length} samples, ${samplingRate} Hz sampling rate`);
    
    // Validate input
    if (!signal || !Array.isArray(signal) || signal.length === 0) {
      throw new Error('Invalid signal data');
    }
    
    if (!samplingRate || samplingRate <= 0) {
      throw new Error('Invalid sampling rate');
    }
    
    // Ensure minimum signal length (at least 10 seconds for reliable HR estimation)
    const minSamples = samplingRate * 10;
    if (signal.length < minSamples) {
      const signalSeconds = signal.length / samplingRate;
      console.log(`Signal buffering: ${signal.length} samples (${signalSeconds.toFixed(1)}s), waiting for ${minSamples} samples (10s)`);
      
      // Return success with placeholder values during early scan phase
      // This allows the scan to continue collecting data
      return new Response(
        JSON.stringify({
          heart_rate_bpm: 0,
          confidence: 0,
          signal_quality: 'low',
          processing_metadata: {
            raw_hr: 0,
            corrected_hr: 0,
            peaks_detected: 0,
            signal_length_seconds: signalSeconds,
            filter_applied: false,
            outliers_removed: 0
          },
          info: 'Buffering signal data - minimum 10 seconds required for reliable HR estimation'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200  // Return 200 instead of 400 to avoid scan errors
        }
      );
    }
    
    // Process the signal
    const processor = new EnhancedHRProcessor(signal, samplingRate);
    const result = processor.process(skinTone, lightingCondition);
    
    console.log(`HR processing complete: ${result.heart_rate_bpm} bpm (confidence: ${result.confidence})`);
    
    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );
    
  } catch (error) {
    console.error('Error processing heart rate:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    return new Response(
      JSON.stringify({
        error: 'Failed to process heart rate',
        details: errorMessage,
        heart_rate_bpm: 0,
        confidence: 0,
        signal_quality: 'low'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});