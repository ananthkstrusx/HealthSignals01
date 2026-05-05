/**
 * Adaptive Peak Detection for Heart Rate
 * Uses dynamic thresholding to detect PPG peaks
 */

import type { HRPeakEstimate, HRRawWaveform } from './types';

/**
 * Detect peaks using adaptive thresholding
 */
export function detectHeartRatePeaks(waveform: HRRawWaveform): HRPeakEstimate {
  const { greenChannel, fps } = waveform;
  
  if (greenChannel.length < fps * 2) {
    return createEmptyPeakEstimate();
  }

  // Use last 5 seconds for consistency with FFT
  const windowSamples = Math.min(greenChannel.length, Math.round(fps * 5));
  const signal = greenChannel.slice(-windowSamples);
  
  // Step 1: Find peaks with adaptive threshold
  const peakIndices = findAdaptivePeaks(signal, fps);
  
  if (peakIndices.length < 2) {
    return createEmptyPeakEstimate();
  }
  
  // Step 2: Calculate RR intervals
  const rrIntervals = calculateRRIntervals(peakIndices, fps);
  
  // Step 3: Filter outlier RR intervals
  const filteredRR = filterOutlierRR(rrIntervals);
  
  if (filteredRR.length === 0) {
    return createEmptyPeakEstimate();
  }
  
  // Step 4: Calculate HR from RR intervals
  const meanRR = filteredRR.reduce((a, b) => a + b, 0) / filteredRR.length;
  const hrFromPeaks = 60000 / meanRR; // Convert ms to BPM
  
  // Step 5: Calculate HRV (SDNN)
  const hrVariability = calculateSDNN(filteredRR);
  
  // Step 6: Calculate confidence
  const confidence = calculatePeakConfidence(
    peakIndices.length,
    rrIntervals.length,
    filteredRR.length,
    hrVariability,
    fps,
    windowSamples
  );
  
  return {
    peakIndices,
    rrIntervals: filteredRR,
    hrFromPeaks: Math.round(hrFromPeaks * 10) / 10,
    hrVariability: Math.round(hrVariability * 10) / 10,
    confidence: Math.round(confidence * 100) / 100
  };
}

/**
 * Find peaks using adaptive thresholding
 */
function findAdaptivePeaks(signal: number[], fps: number): number[] {
  const peaks: number[] = [];
  
  // Minimum distance between peaks (corresponds to max 200 BPM)
  const minPeakDistance = Math.floor(fps * 0.3);
  
  // Calculate adaptive threshold using sliding window
  const windowSize = Math.floor(fps * 2); // 2-second window
  
  for (let i = minPeakDistance; i < signal.length - minPeakDistance; i++) {
    // Get local window
    const windowStart = Math.max(0, i - Math.floor(windowSize / 2));
    const windowEnd = Math.min(signal.length, i + Math.floor(windowSize / 2));
    const localWindow = signal.slice(windowStart, windowEnd);
    
    // Calculate adaptive threshold
    const localMean = localWindow.reduce((a, b) => a + b, 0) / localWindow.length;
    const localStd = Math.sqrt(
      localWindow.reduce((sum, val) => sum + Math.pow(val - localMean, 2), 0) / localWindow.length
    );
    
    // Dynamic threshold: mean + k * std (k adapts to signal quality)
    const k = 0.5 + 0.3 * Math.min(1, localStd); // Adapt k based on signal variability
    const threshold = localMean + k * localStd;
    
    // Check if current point is a local maximum above threshold
    if (signal[i] > threshold) {
      let isLocalMax = true;
      
      // Check neighborhood for local maximum
      for (let j = i - 3; j <= i + 3; j++) {
        if (j !== i && j >= 0 && j < signal.length && signal[j] >= signal[i]) {
          isLocalMax = false;
          break;
        }
      }
      
      if (isLocalMax) {
        // Check minimum distance from last peak
        if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minPeakDistance) {
          peaks.push(i);
        } else if (signal[i] > signal[peaks[peaks.length - 1]]) {
          // Replace last peak if current is higher
          peaks[peaks.length - 1] = i;
        }
      }
    }
  }
  
  return peaks;
}

/**
 * Calculate RR intervals from peak indices
 */
function calculateRRIntervals(peakIndices: number[], fps: number): number[] {
  const rrIntervals: number[] = [];
  
  for (let i = 1; i < peakIndices.length; i++) {
    const intervalSamples = peakIndices[i] - peakIndices[i - 1];
    const intervalMs = (intervalSamples / fps) * 1000;
    rrIntervals.push(intervalMs);
  }
  
  return rrIntervals;
}

/**
 * Filter outlier RR intervals using IQR method
 */
function filterOutlierRR(rrIntervals: number[]): number[] {
  if (rrIntervals.length < 3) return rrIntervals;
  
  // Calculate quartiles
  const sorted = [...rrIntervals].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  
  // Filter using 1.5 * IQR rule
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  // Also apply physiological bounds (300-1500 ms = 40-200 BPM)
  const physLower = 300;
  const physUpper = 1500;
  
  return rrIntervals.filter(rr => 
    rr >= Math.max(lowerBound, physLower) && 
    rr <= Math.min(upperBound, physUpper)
  );
}

/**
 * Calculate SDNN (standard deviation of NN intervals)
 */
function calculateSDNN(rrIntervals: number[]): number {
  if (rrIntervals.length < 2) return 0;
  
  const mean = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
  const variance = rrIntervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rrIntervals.length;
  
  return Math.sqrt(variance);
}

/**
 * Calculate peak detection confidence
 */
function calculatePeakConfidence(
  totalPeaks: number,
  totalRR: number,
  filteredRR: number,
  hrv: number,
  fps: number,
  windowSamples: number
): number {
  // Expected peaks based on typical HR (60-100 BPM)
  const duration = windowSamples / fps;
  const expectedPeaksMin = duration * (60 / 60); // 1 per second
  const expectedPeaksMax = duration * (100 / 60); // 1.67 per second
  
  // Peak count score
  const peakCountScore = totalPeaks >= expectedPeaksMin && totalPeaks <= expectedPeaksMax * 1.5
    ? 1 - Math.abs(totalPeaks - (expectedPeaksMin + expectedPeaksMax) / 2) / expectedPeaksMax
    : 0.3;
  
  // Retention rate (how many RR intervals passed filtering)
  const retentionRate = totalRR > 0 ? filteredRR / totalRR : 0;
  
  // HRV reasonableness (too high or too low is suspicious)
  const hrvScore = hrv > 10 && hrv < 200 ? 1 - Math.abs(hrv - 50) / 200 : 0.3;
  
  // Weighted combination
  const confidence = 0.4 * peakCountScore + 0.4 * retentionRate + 0.2 * hrvScore;
  
  return Math.max(0, Math.min(1, confidence));
}

/**
 * Create empty peak estimate for invalid input
 */
function createEmptyPeakEstimate(): HRPeakEstimate {
  return {
    peakIndices: [],
    rrIntervals: [],
    hrFromPeaks: 0,
    hrVariability: 0,
    confidence: 0
  };
}
