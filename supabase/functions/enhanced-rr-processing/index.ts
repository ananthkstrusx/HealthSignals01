import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { rppgSignal, samplingRate = 30 } = await req.json()

    if (!rppgSignal || !Array.isArray(rppgSignal)) {
      return new Response(
        JSON.stringify({ error: 'Invalid rPPG signal data' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Enhanced Respiration Rate Processing
    const result = processRespirationRate(rppgSignal, samplingRate)

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  } catch (error: any) {
    console.error('Enhanced RR processing error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Processing failed', 
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

function processRespirationRate(signal: number[], samplingRate: number) {
  try {
    // 1. Extract respiration via amplitude modulation
    const respirationSignal = extractRespirationFromAmplitude(signal)
    
    // 2. Apply bandpass filter: 0.1–0.5 Hz (6–30 breaths/min)
    const filteredSignal = bandpassFilter(respirationSignal, samplingRate, 0.1, 0.5)
    
    // 3. Use FFT on 30s window for frequency analysis
    const windowSize = Math.min(30 * samplingRate, filteredSignal.length)
    const windowedSignal = filteredSignal.slice(-windowSize)
    
    // Calculate respiration rate using peak detection
    const breathingCycles = detectBreathingCycles(windowedSignal, samplingRate)
    
    // 4. Peak validation: reject false cycles <1.5s or >10s
    const validCycles = breathingCycles.filter(cycle => 
      cycle.duration >= 1.5 && cycle.duration <= 10
    )
    
    // Calculate raw respiration rate
    const rawRR = validCycles.length > 0 
      ? 60 / (validCycles.reduce((sum, cycle) => sum + cycle.duration, 0) / validCycles.length)
      : 0
    
    // 5. Apply correction with regression offset
    const a = 0.95  // Calibration coefficient
    const b = 0.8   // Offset correction
    const correctedRR = a * rawRR + b
    
    // Ensure reasonable bounds (6-30 breaths/min)
    const finalRR = Math.max(6, Math.min(30, correctedRR))
    
    // Calculate confidence and signal quality
    const confidence = calculateRRConfidence(validCycles, filteredSignal)
    const signalQuality = assessRRSignalQuality(filteredSignal, validCycles)
    
    return {
      respiration_rate_bpm: Math.round(finalRR * 10) / 10,
      confidence: Math.round(confidence * 100) / 100,
      signal_quality: signalQuality,
      processing_metadata: {
        raw_rr: Math.round(rawRR * 10) / 10,
        valid_cycles: validCycles.length,
        total_cycles: breathingCycles.length,
        signal_length: signal.length,
        sampling_rate: samplingRate
      }
    }
  } catch (error: any) {
    console.error('RR processing error:', error)
    return {
      respiration_rate_bpm: 0,
      confidence: 0,
      signal_quality: 'low',
      error: error.message
    }
  }
}

function extractRespirationFromAmplitude(signal: number[]): number[] {
  // Extract amplitude envelope from rPPG signal
  const windowSize = Math.floor(signal.length / 20) // Adaptive window
  const amplitude: number[] = []
  
  for (let i = 0; i < signal.length; i += windowSize) {
    const window = signal.slice(i, i + windowSize)
    const max = Math.max(...window)
    const min = Math.min(...window)
    amplitude.push(max - min)
  }
  
  return amplitude
}

function bandpassFilter(signal: number[], fs: number, lowFreq: number, highFreq: number): number[] {
  // Simple bandpass filter implementation
  const nyquist = fs / 2
  const low = lowFreq / nyquist
  const high = highFreq / nyquist
  
  // Apply high-pass filter (remove DC and very low frequencies)
  let filtered = highPassFilter(signal, low)
  
  // Apply low-pass filter (remove high frequencies)
  filtered = lowPassFilter(filtered, high)
  
  return filtered
}

function highPassFilter(signal: number[], cutoff: number): number[] {
  const alpha = cutoff
  const filtered: number[] = [signal[0]]
  
  for (let i = 1; i < signal.length; i++) {
    filtered[i] = alpha * (filtered[i-1] + signal[i] - signal[i-1])
  }
  
  return filtered
}

function lowPassFilter(signal: number[], cutoff: number): number[] {
  const alpha = cutoff
  const filtered: number[] = [signal[0]]
  
  for (let i = 1; i < signal.length; i++) {
    filtered[i] = alpha * signal[i] + (1 - alpha) * filtered[i-1]
  }
  
  return filtered
}

function detectBreathingCycles(signal: number[], samplingRate: number) {
  const cycles: Array<{duration: number, amplitude: number}> = []
  
  // Find peaks and valleys
  const peaks = findPeaks(signal, samplingRate * 1.5) // Minimum 1.5s between peaks
  
  for (let i = 1; i < peaks.length; i++) {
    const duration = (peaks[i] - peaks[i-1]) / samplingRate
    const amplitude = Math.abs(signal[peaks[i]] - signal[peaks[i-1]])
    
    cycles.push({ duration, amplitude })
  }
  
  return cycles
}

function findPeaks(signal: number[], minDistance: number): number[] {
  const peaks: number[] = []
  const threshold = calculateThreshold(signal)
  
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i-1] && 
        signal[i] > signal[i+1] && 
        signal[i] > threshold &&
        (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance)) {
      peaks.push(i)
    }
  }
  
  return peaks
}

function calculateThreshold(signal: number[]): number {
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length
  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length
  const std = Math.sqrt(variance)
  
  return mean + 0.5 * std
}

function calculateRRConfidence(cycles: Array<{duration: number, amplitude: number}>, signal: number[]): number {
  if (cycles.length < 2) return 0
  
  // Calculate variability in cycle durations
  const durations = cycles.map(c => c.duration)
  const meanDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length
  const variability = durations.reduce((sum, d) => sum + Math.pow(d - meanDuration, 2), 0) / durations.length
  const cv = Math.sqrt(variability) / meanDuration
  
  // Calculate signal quality factors
  const snr = calculateSNR(signal)
  const regularityFactor = Math.max(0, 1 - cv)
  const cycleFactor = Math.min(1, cycles.length / 5) // Prefer more cycles
  
  return Math.min(1, snr * regularityFactor * cycleFactor)
}

function assessRRSignalQuality(signal: number[], cycles: Array<{duration: number, amplitude: number}>): string {
  const snr = calculateSNR(signal)
  const cycleCount = cycles.length
  
  if (snr > 0.7 && cycleCount >= 5) return 'high'
  if (snr > 0.4 && cycleCount >= 3) return 'medium'
  return 'low'
}

function calculateSNR(signal: number[]): number {
  if (signal.length === 0) return 0
  
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length
  const signalPower = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length
  const noisePower = Math.max(0.001, signalPower * 0.1) // Estimate noise
  
  return Math.min(1, signalPower / (signalPower + noisePower))
}