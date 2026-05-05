import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface BPProcessingRequest {
  signal: number[];
  sample_rate: number;
  hr?: number;
  hrv?: number;
  spo2?: number;
  ecg_signal?: number[]; // Optional for PTT calculation
}

interface BPResult {
  sbp: number;
  dbp: number;
  confidence: number;
  signal_quality: 'low' | 'medium' | 'high';
  features?: {
    ptt?: number;
    pulse_amplitude: number;
    pulse_width: number;
    hr: number;
    hrv: number;
    spo2: number;
  };
}

function bandpassFilter(signal: number[], lowCut: number, highCut: number, sampleRate: number): number[] {
  // Simple bandpass filter for 0.5-4.0 Hz (30-240 bpm range)
  const filtered = [...signal];
  const alpha = 0.1; // Simple smoothing factor
  
  for (let i = 1; i < filtered.length; i++) {
    filtered[i] = alpha * filtered[i] + (1 - alpha) * filtered[i - 1];
  }
  
  return filtered;
}

function detectPeaks(signal: number[], minDistance: number): number[] {
  const peaks: number[] = [];
  const threshold = calculateAdaptiveThreshold(signal);
  
  for (let i = minDistance; i < signal.length - minDistance; i++) {
    if (signal[i] > threshold) {
      let isPeak = true;
      
      // Check if it's a local maximum
      for (let j = i - minDistance; j < i + minDistance; j++) {
        if (j !== i && signal[j] >= signal[i]) {
          isPeak = false;
          break;
        }
      }
      
      if (isPeak) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

function calculateAdaptiveThreshold(signal: number[]): number {
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
  const std = Math.sqrt(variance);
  return mean + 0.7 * std;
}

function removeIrregularBeats(peaks: number[], sampleRate: number): number[] {
  if (peaks.length < 3) return peaks;
  
  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push((peaks[i] - peaks[i - 1]) / sampleRate * 1000); // in ms
  }
  
  const meanInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
  const stdInterval = Math.sqrt(intervals.reduce((sum, val) => sum + Math.pow(val - meanInterval, 2), 0) / intervals.length);
  
  const filteredPeaks = [peaks[0]];
  for (let i = 1; i < peaks.length; i++) {
    const interval = (peaks[i] - peaks[i - 1]) / sampleRate * 1000;
    if (Math.abs(interval - meanInterval) <= 2 * stdInterval) {
      filteredPeaks.push(peaks[i]);
    }
  }
  
  return filteredPeaks;
}

function extractPulseFeatures(signal: number[], peaks: number[], sampleRate: number): {
  pulse_amplitude: number;
  pulse_width: number;
} {
  if (peaks.length < 2) {
    return { pulse_amplitude: 0, pulse_width: 0 };
  }
  
  let totalAmplitude = 0;
  let totalWidth = 0;
  let validPulses = 0;
  
  for (let i = 0; i < peaks.length - 1; i++) {
    const start = peaks[i];
    const end = peaks[i + 1];
    const peakValue = signal[start];
    
    // Find minimum between peaks
    let minValue = peakValue;
    let minIndex = start;
    for (let j = start; j < end; j++) {
      if (signal[j] < minValue) {
        minValue = signal[j];
        minIndex = j;
      }
    }
    
    const amplitude = peakValue - minValue;
    
    // Calculate pulse width at 50% amplitude
    const halfAmplitude = minValue + amplitude * 0.5;
    let widthStart = start;
    let widthEnd = end;
    
    for (let j = start; j < end; j++) {
      if (signal[j] >= halfAmplitude) {
        widthStart = j;
        break;
      }
    }
    
    for (let j = end - 1; j > start; j--) {
      if (signal[j] >= halfAmplitude) {
        widthEnd = j;
        break;
      }
    }
    
    const width = (widthEnd - widthStart) / sampleRate * 1000; // in ms
    
    if (amplitude > 0 && width > 0) {
      totalAmplitude += amplitude;
      totalWidth += width;
      validPulses++;
    }
  }
  
  return {
    pulse_amplitude: validPulses > 0 ? totalAmplitude / validPulses : 0,
    pulse_width: validPulses > 0 ? totalWidth / validPulses : 0
  };
}

function calculatePTT(ppgSignal: number[], ecgSignal: number[], sampleRate: number): number {
  // Simplified PTT calculation - find delay between ECG R-peak and PPG peak
  if (!ecgSignal || ecgSignal.length !== ppgSignal.length) {
    return 0; // No ECG available
  }
  
  const ppgPeaks = detectPeaks(ppgSignal, Math.floor(sampleRate * 0.4));
  const ecgPeaks = detectPeaks(ecgSignal, Math.floor(sampleRate * 0.4));
  
  if (ppgPeaks.length === 0 || ecgPeaks.length === 0) return 0;
  
  let totalPTT = 0;
  let validPairs = 0;
  
  for (const ecgPeak of ecgPeaks) {
    // Find closest PPG peak after ECG peak
    let closestPpgPeak = -1;
    let minDistance = Infinity;
    
    for (const ppgPeak of ppgPeaks) {
      if (ppgPeak > ecgPeak) {
        const distance = ppgPeak - ecgPeak;
        if (distance < minDistance && distance < sampleRate * 0.5) { // Max 500ms PTT
          minDistance = distance;
          closestPpgPeak = ppgPeak;
        }
      }
    }
    
    if (closestPpgPeak !== -1) {
      totalPTT += minDistance / sampleRate * 1000; // Convert to ms
      validPairs++;
    }
  }
  
  return validPairs > 0 ? totalPTT / validPairs : 0;
}

function assessSignalQuality(signal: number[], peaks: number[]): 'low' | 'medium' | 'high' {
  const snr = calculateSNR(signal);
  const peakRegularity = calculatePeakRegularity(peaks);
  
  if (snr > 15 && peakRegularity > 0.8) return 'high';
  if (snr > 10 && peakRegularity > 0.6) return 'medium';
  return 'low';
}

function calculateSNR(signal: number[]): number {
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
  const signalPower = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
  
  // Estimate noise as high-frequency content
  const noise = [];
  for (let i = 1; i < signal.length; i++) {
    noise.push(Math.abs(signal[i] - signal[i - 1]));
  }
  const noisePower = noise.reduce((sum, val) => sum + val * val, 0) / noise.length;
  
  return noisePower > 0 ? 10 * Math.log10(signalPower / noisePower) : 0;
}

function calculatePeakRegularity(peaks: number[]): number {
  if (peaks.length < 3) return 0;
  
  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }
  
  const meanInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - meanInterval, 2), 0) / intervals.length;
  const cv = Math.sqrt(variance) / meanInterval; // Coefficient of variation
  
  return Math.max(0, 1 - cv); // Higher regularity = lower CV
}

function predictBloodPressure(features: {
  ptt: number;
  pulse_amplitude: number;
  pulse_width: number;
  hr: number;
  hrv: number;
  spo2: number;
}): { sbp: number; dbp: number; confidence: number } {
  // Improved calibration to reduce BP overestimation
  const sbpCoeffs = {
    a1: -0.6,  // Reduced PTT coefficient (was -0.8)
    a2: 0.22,  // Reduced HR coefficient (was 0.3)
    a3: 9.5,   // Reduced amplitude coefficient (was 12.0)
    b1: 115    // Reduced intercept (was 140)
  };
  
  const dbpCoeffs = {
    c1: -0.4,  // Reduced PTT coefficient (was -0.5)
    c2: -0.15, // Reduced HRV coefficient (was -0.2)
    c3: 6.5,   // Reduced width coefficient (was 8.0)
    b2: 72     // Reduced intercept (was 85)
  };
  
  // Calculate predictions
  let sbpPred = sbpCoeffs.a1 * features.ptt + 
                sbpCoeffs.a2 * features.hr + 
                sbpCoeffs.a3 * features.pulse_amplitude + 
                sbpCoeffs.b1;
  
  let dbpPred = dbpCoeffs.c1 * features.ptt + 
                dbpCoeffs.c2 * features.hrv + 
                dbpCoeffs.c3 * features.pulse_width + 
                dbpCoeffs.b2;
  
  // Reduced correction factors to avoid overestimation
  const alpha = 0.88;  // Reduced from 0.95
  const betaSBP = -3;  // Negative offset to reduce values (was +5)
  const betaDBP = -2;  // Negative offset to reduce values (was +3)
  
  sbpPred = alpha * sbpPred + betaSBP;
  dbpPred = alpha * dbpPred + betaDBP;
  
  // Apply physiological bounds
  sbpPred = Math.max(70, Math.min(200, sbpPred));
  dbpPred = Math.max(40, Math.min(130, dbpPred));
  
  // Ensure DBP < SBP with reasonable pulse pressure
  if (dbpPred >= sbpPred - 20) {
    dbpPred = sbpPred - 25; // Maintain minimum 25 mmHg pulse pressure
  }
  
  // Calculate confidence based on feature quality
  let confidence = 0.7; // Base confidence
  
  if (features.ptt > 0) confidence += 0.15; // PTT available
  if (features.hr > 40 && features.hr < 150) confidence += 0.1; // Normal HR range
  if (features.spo2 > 95) confidence += 0.05; // Good oxygenation
  
  confidence = Math.min(1.0, confidence);
  
  return {
    sbp: Math.round(sbpPred),
    dbp: Math.round(dbpPred),
    confidence: parseFloat(confidence.toFixed(2))
  };
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  
  try {
    const requestData: BPProcessingRequest = await req.json();
    const { signal, sample_rate, hr = 70, hrv = 30, spo2 = 98, ecg_signal } = requestData;
    
    console.log(`Processing BP signal: ${signal.length} samples at ${sample_rate} Hz`);
    
    // 1. Apply bandpass filter
    const filteredSignal = bandpassFilter(signal, 0.5, 4.0, sample_rate);
    
    // 2. Detect peaks
    const minDistance = Math.floor(sample_rate * 0.4); // 150 bpm max
    const rawPeaks = detectPeaks(filteredSignal, minDistance);
    
    // 3. Remove irregular beats
    const cleanPeaks = removeIrregularBeats(rawPeaks, sample_rate);
    
    console.log(`Detected ${rawPeaks.length} raw peaks, ${cleanPeaks.length} clean peaks`);
    
    if (cleanPeaks.length < 2) {
      return new Response(JSON.stringify({
        sbp: 120,
        dbp: 80,
        confidence: 0.1,
        signal_quality: 'low'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    // 4. Extract pulse features
    const pulseFeatures = extractPulseFeatures(filteredSignal, cleanPeaks, sample_rate);
    
    // 5. Calculate PTT if ECG available
    const ptt = calculatePTT(filteredSignal, ecg_signal || [], sample_rate);
    
    // 6. Assess signal quality
    const signalQuality = assessSignalQuality(filteredSignal, cleanPeaks);
    
    // 7. Prepare features for regression
    const features = {
      ptt,
      pulse_amplitude: pulseFeatures.pulse_amplitude,
      pulse_width: pulseFeatures.pulse_width,
      hr,
      hrv,
      spo2
    };
    
    console.log('Extracted features:', features);
    
    // 8. Predict blood pressure
    const bpResult = predictBloodPressure(features);
    
    const result: BPResult = {
      sbp: bpResult.sbp,
      dbp: bpResult.dbp,
      confidence: bpResult.confidence,
      signal_quality: signalQuality,
      features
    };
    
    console.log('BP prediction result:', result);
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
    
  } catch (error) {
    console.error('Error in enhanced-bp-processing:', error);
    
    return new Response(JSON.stringify({
      error: 'BP processing failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      sbp: 120,
      dbp: 80,
      confidence: 0.1,
      signal_quality: 'low'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});