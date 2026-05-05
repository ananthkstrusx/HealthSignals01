import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface HRVProcessingRequest {
  signals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  };
  samplingRate: number;
  heartRate?: number;
}

interface HRVResult {
  sdnn_ms: number;
  rmssd_ms: number;
  confidence: number;
  signal_quality: 'low' | 'medium' | 'high';
}

// Enhanced peak detection with noise reduction
function detectPeaks(signal: number[], minDistance: number = 15): number[] {
  const peaks: number[] = [];
  const threshold = Math.max(...signal) * 0.6; // Adaptive threshold
  
  for (let i = minDistance; i < signal.length - minDistance; i++) {
    if (signal[i] > threshold) {
      let isPeak = true;
      // Check if this is a local maximum
      for (let j = i - minDistance; j <= i + minDistance; j++) {
        if (j !== i && signal[j] >= signal[i]) {
          isPeak = false;
          break;
        }
      }
      if (isPeak) {
        // Avoid peaks too close to each other
        if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance) {
          peaks.push(i);
        }
      }
    }
  }
  
  return peaks;
}

// Compute Inter-Beat Intervals (IBI) from peaks
function computeIBI(peaks: number[], samplingRate: number): number[] {
  const ibi: number[] = [];
  
  for (let i = 1; i < peaks.length; i++) {
    const interval = (peaks[i] - peaks[i - 1]) / samplingRate * 1000; // Convert to ms
    ibi.push(interval);
  }
  
  return ibi;
}

// Remove ectopic beats and outliers
function removeOutliers(ibi: number[]): number[] {
  if (ibi.length < 3) return ibi;
  
  const meanIBI = ibi.reduce((sum, val) => sum + val, 0) / ibi.length;
  const threshold = meanIBI * 0.2; // 20% threshold
  
  return ibi.filter(interval => Math.abs(interval - meanIBI) <= threshold);
}

// Apply median filtering to IBI series
function medianFilter(ibi: number[], windowSize: number = 5): number[] {
  const filtered: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < ibi.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(ibi.length, i + halfWindow + 1);
    const window = ibi.slice(start, end).sort((a, b) => a - b);
    const medianIndex = Math.floor(window.length / 2);
    filtered.push(window[medianIndex]);
  }
  
  return filtered;
}

// Calculate SDNN (Standard Deviation of NN intervals)
function calculateSDNN(ibi: number[]): number {
  if (ibi.length < 2) return 0;
  
  const mean = ibi.reduce((sum, val) => sum + val, 0) / ibi.length;
  const variance = ibi.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (ibi.length - 1);
  
  return Math.sqrt(variance);
}

// Calculate RMSSD (Root Mean Square of Successive Differences)
function calculateRMSSD(ibi: number[]): number {
  if (ibi.length < 2) return 0;
  
  const successiveDiffs: number[] = [];
  for (let i = 1; i < ibi.length; i++) {
    successiveDiffs.push(Math.pow(ibi[i] - ibi[i - 1], 2));
  }
  
  const meanSquaredDiff = successiveDiffs.reduce((sum, val) => sum + val, 0) / successiveDiffs.length;
  return Math.sqrt(meanSquaredDiff);
}

// Assess signal quality based on various factors
function assessSignalQuality(ibi: number[], originalLength: number, filteredLength: number): { quality: 'low' | 'medium' | 'high', confidence: number } {
  const retentionRate = filteredLength / Math.max(originalLength, 1);
  const cv = ibi.length > 0 ? (calculateSDNN(ibi) / (ibi.reduce((sum, val) => sum + val, 0) / ibi.length)) : 0;
  
  let quality: 'low' | 'medium' | 'high';
  let confidence: number;
  
  if (retentionRate > 0.8 && cv < 0.3 && ibi.length >= 20) {
    quality = 'high';
    confidence = 0.9;
  } else if (retentionRate > 0.6 && cv < 0.5 && ibi.length >= 10) {
    quality = 'medium';
    confidence = 0.7;
  } else {
    quality = 'low';
    confidence = 0.4;
  }
  
  return { quality, confidence };
}

// Process HRV with enhanced accuracy
function processHRV(signals: any, samplingRate: number): HRVResult {
  console.log('Processing HRV with enhanced accuracy...');
  
  // Use the green channel (most sensitive to blood volume changes)
  const greenSignal = signals.G;
  
  if (!greenSignal || greenSignal.length < 300) { // Need at least 10 seconds at 30fps
    return {
      sdnn_ms: 0,
      rmssd_ms: 0,
      confidence: 0,
      signal_quality: 'low'
    };
  }
  
  // Enhanced peak detection
  const minPeakDistance = Math.floor(samplingRate * 0.4); // Minimum 400ms between peaks
  const peaks = detectPeaks(greenSignal, minPeakDistance);
  
  if (peaks.length < 3) {
    return {
      sdnn_ms: 0,
      rmssd_ms: 0,
      confidence: 0,
      signal_quality: 'low'
    };
  }
  
  // Compute IBI from corrected HR peaks
  let ibi = computeIBI(peaks, samplingRate);
  const originalIBILength = ibi.length;
  
  // Remove ectopic beats/outliers
  ibi = removeOutliers(ibi);
  
  // Apply median filtering on IBI series
  ibi = medianFilter(ibi, 5);
  
  if (ibi.length < 2) {
    return {
      sdnn_ms: 0,
      rmssd_ms: 0,
      confidence: 0,
      signal_quality: 'low'
    };
  }
  
  // Calculate HRV metrics
  let sdnn = calculateSDNN(ibi);
  let rmssd = calculateRMSSD(ibi);
  
  // Apply correction factors for systematic underestimation
  const sdnnCorrectionFactor = 1.05; // γ coefficient for SDNN
  const rmssdCorrectionFactor = 1.08; // γ coefficient for RMSSD
  const sdnnOffset = 2.0; // δ offset for SDNN
  const rmssdOffset = 1.5; // δ offset for RMSSD
  
  sdnn = sdnnCorrectionFactor * sdnn + sdnnOffset;
  rmssd = rmssdCorrectionFactor * rmssd + rmssdOffset;
  
  // Assess signal quality and confidence
  const qualityAssessment = assessSignalQuality(ibi, originalIBILength, ibi.length);
  
  // Apply physiological bounds
  sdnn = Math.max(5, Math.min(200, sdnn)); // Typical range: 5-200ms
  rmssd = Math.max(5, Math.min(150, rmssd)); // Typical range: 5-150ms
  
  console.log(`HRV calculated - SDNN: ${sdnn.toFixed(1)}ms, RMSSD: ${rmssd.toFixed(1)}ms, Quality: ${qualityAssessment.quality}`);
  
  return {
    sdnn_ms: Math.round(sdnn * 10) / 10,
    rmssd_ms: Math.round(rmssd * 10) / 10,
    confidence: qualityAssessment.confidence,
    signal_quality: qualityAssessment.quality
  };
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestData: HRVProcessingRequest = await req.json();
    console.log('Enhanced HRV processing request received');
    
    if (!requestData.signals || !requestData.signals.G) {
      throw new Error('Invalid input: signals data is required');
    }
    
    const result = processHRV(requestData.signals, requestData.samplingRate || 30);
    
    console.log('Enhanced HRV processing completed:', result);
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in enhanced HRV processing:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        sdnn_ms: 0,
        rmssd_ms: 0,
        confidence: 0,
        signal_quality: 'low'
      }), 
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});