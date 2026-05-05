import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { odSignals, enhancedResults, userId, sessionId, scanDuration = 60 } = await req.json()

    console.log('Bio-resilience processing request received')

    if (!odSignals) {
      return new Response(
        JSON.stringify({ error: 'OD signals data is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Extract rPPG signal from OD signals (use Green channel primarily)
    const rppgSignal = odSignals.G || odSignals.R || []
    
    // Extract vitals from enhanced results if available
    const heartRate = enhancedResults?.vitals?.heartRate?.value || enhancedResults?.HeartRate_bpm?.value || 70
    const hrv = enhancedResults?.vitals?.hrv || enhancedResults?.HRV_ms || {}
    const respirationRate = enhancedResults?.vitals?.respirationRate?.value || enhancedResults?.RespirationRate_bpm?.value || 12

    // Bio-resilience Processing with Novel Metrics
    const result = processBioResilience(rppgSignal, { heartRate, hrv, respirationRate }, 30)

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  } catch (error: any) {
    console.error('Bio-resilience processing error:', error)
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

function processBioResilience(signal: number[], vitals: any, samplingRate: number) {
  try {
    // 1. Preprocessing - ROI detection and normalization already done
    const normalizedSignal = normalizeSignal(signal)
    
    // 2. Extract derived features
    const derivedFeatures = extractDerivedFeatures(normalizedSignal, vitals, samplingRate)
    
    // 3. Calculate novel metrics
    const hydrationIndex = calculateHydrationIndex(derivedFeatures)
    const fatigueIndex = calculateFatigueIndex(derivedFeatures)
    const stressLoadIndex = calculateStressLoadIndex(derivedFeatures)
    const bioResilienceScore = calculateBioResilienceScore(hydrationIndex, fatigueIndex, stressLoadIndex)
    
    // 4. Apply red flag thresholds and alerts
    const alerts = calculateAlerts(hydrationIndex, fatigueIndex, stressLoadIndex, bioResilienceScore)
    
    // 5. Calculate confidence and signal quality
    const confidence = calculateBioResilienceConfidence(derivedFeatures, signal)
    const signalQuality = assessBioResilienceSignalQuality(signal, derivedFeatures)
    
    return {
      hydration_index_percent: Math.round(hydrationIndex * 10) / 10,
      fatigue_index_score: Math.round(fatigueIndex * 10) / 10,
      stress_load_index: Math.round(stressLoadIndex * 10) / 10,
      bioresilience_score: Math.round(bioResilienceScore * 10) / 10,
      alerts,
      confidence: Math.round(confidence * 100) / 100,
      signal_quality: signalQuality,
      derived_features: derivedFeatures
    }
  } catch (error: any) {
    console.error('Bio-resilience processing error:', error)
    return {
      hydration_index_percent: 0,
      fatigue_index_score: 0,
      stress_load_index: 0,
      bioresilience_score: 0,
      alerts: {
        hydration: 'red_flag',
        fatigue: 'red_flag',
        stress: 'red_flag',
        bioresilience: 'red_flag'
      },
      confidence: 0,
      signal_quality: 'low',
      error: error.message
    }
  }
}

function normalizeSignal(signal: number[]): number[] {
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length
  const std = Math.sqrt(signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length)
  
  return signal.map(val => (val - mean) / (std || 1))
}

function extractDerivedFeatures(signal: number[], vitals: any, samplingRate: number) {
  // Pulse Amplitude Ratio (AC/DC)
  const acComponent = calculateACComponent(signal)
  const dcComponent = calculateDCComponent(signal)
  const pulseAmplitudeRatio = acComponent / (dcComponent || 1)
  
  // Pulse Transit Time (estimated from signal characteristics)
  const ptt = estimatePulseTransitTime(signal, samplingRate)
  
  // Spectral Energy Shift
  const ses = calculateSpectralEnergyShift(signal, samplingRate)
  
  // HRV metrics from vitals or calculate
  const hrvMetrics = vitals?.hrv || calculateHRVFromSignal(signal, samplingRate)
  const lfHfRatio = hrvMetrics.lf_hf_ratio || calculateLFHFRatio(signal, samplingRate)
  
  // Respiration variability
  const respirationVariability = calculateRespirationVariability(signal, samplingRate)
  
  // Pulse Shape Distortion
  const psd = calculatePulseShapeDistortion(signal, samplingRate)
  
  // Heart rate change
  const deltaHR = calculateHeartRateChange(vitals?.heartRate || 70, signal, samplingRate)
  
  return {
    pulseAmplitudeRatio,
    ptt,
    ses,
    sdnn: hrvMetrics.sdnn || 30,
    rmssd: hrvMetrics.rmssd || 25,
    lfHfRatio,
    respirationVariability,
    psd,
    deltaHR
  }
}

function calculateACComponent(signal: number[]): number {
  // Calculate AC component as standard deviation
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length
  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length
  return Math.sqrt(variance)
}

function calculateDCComponent(signal: number[]): number {
  // DC component is the mean value
  return Math.abs(signal.reduce((sum, val) => sum + val, 0) / signal.length)
}

function estimatePulseTransitTime(signal: number[], samplingRate: number): number {
  // Estimate PTT from signal characteristics and pulse wave velocity
  const peaks = findSignalPeaks(signal, samplingRate)
  if (peaks.length < 2) return 150 // Default PTT in ms
  
  const avgInterval = peaks.slice(1).reduce((sum, peak, i) => {
    return sum + (peak - peaks[i]) / samplingRate * 1000
  }, 0) / (peaks.length - 1)
  
  // Estimate PTT as a fraction of heart period
  return avgInterval * 0.3 // Typical PTT is about 30% of RR interval
}

function calculateSpectralEnergyShift(signal: number[], samplingRate: number): number {
  // Calculate energy distribution shift in frequency domain
  const fft = simpleFFT(signal)
  const totalEnergy = fft.reduce((sum, val) => sum + val * val, 0)
  
  // Calculate centroid frequency shift
  const centroid = fft.reduce((sum, val, i) => sum + val * val * i, 0) / totalEnergy
  const normalizedCentroid = centroid / (samplingRate / 2)
  
  return normalizedCentroid * 100 // Scale 0-100
}

function calculateLFHFRatio(signal: number[], samplingRate: number): number {
  // Calculate LF/HF ratio from HRV analysis
  const hrvSignal = extractHRVFromSignal(signal, samplingRate)
  const powerSpectrum = calculatePowerSpectrum(hrvSignal, samplingRate)
  
  // LF: 0.04-0.15 Hz, HF: 0.15-0.4 Hz
  const lfPower = powerSpectrum.slice(1, 4).reduce((sum, val) => sum + val, 0)
  const hfPower = powerSpectrum.slice(4, 10).reduce((sum, val) => sum + val, 0)
  
  return lfPower / (hfPower || 1)
}

function calculateRespirationVariability(signal: number[], samplingRate: number): number {
  // Extract respiration variability from amplitude modulation
  const respirationSignal = extractRespirationFromSignal(signal, samplingRate)
  const mean = respirationSignal.reduce((sum, val) => sum + val, 0) / respirationSignal.length
  const variance = respirationSignal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / respirationSignal.length
  
  return Math.sqrt(variance) / (Math.abs(mean) || 1) * 100
}

function calculatePulseShapeDistortion(signal: number[], samplingRate: number): number {
  // Calculate pulse shape distortion from rise time and dicrotic notch
  const peaks = findSignalPeaks(signal, samplingRate)
  if (peaks.length < 2) return 0
  
  let totalDistortion = 0
  let validPulses = 0
  
  for (let i = 1; i < peaks.length; i++) {
    const pulseSegment = signal.slice(peaks[i-1], peaks[i])
    const riseTime = calculateRiseTime(pulseSegment)
    const dicrotricDepth = calculateDicrotricNotchDepth(pulseSegment)
    
    const distortion = Math.abs(riseTime - 0.3) + Math.abs(dicrotricDepth - 0.1)
    totalDistortion += distortion
    validPulses++
  }
  
  return validPulses > 0 ? (totalDistortion / validPulses) * 100 : 0
}

function calculateHeartRateChange(baselineHR: number, signal: number[], samplingRate: number): number {
  // Calculate instantaneous HR change from baseline
  const currentHR = estimateCurrentHeartRate(signal, samplingRate)
  return Math.abs(currentHR - baselineHR)
}

// Novel Metric Calculations

function calculateHydrationIndex(features: any): number {
  // HI = w1 * (AC/DC) + w2 * PTT + w3 * SES
  const w1 = 40.0  // Weight for pulse amplitude ratio
  const w2 = 0.3   // Weight for PTT
  const w3 = 0.5   // Weight for spectral energy shift
  
  const hi = w1 * features.pulseAmplitudeRatio + w2 * features.ptt + w3 * features.ses
  
  // Normalize to 0-100% scale
  return Math.max(0, Math.min(100, hi))
}

function calculateFatigueIndex(features: any): number {
  // FI = α * (LF/HF) - β * RMSSD - γ * RR_var
  const alpha = 2.0   // Weight for LF/HF ratio
  const beta = 0.1    // Weight for RMSSD
  const gamma = 0.05  // Weight for respiration variability
  
  const fi = alpha * features.lfHfRatio - beta * features.rmssd - gamma * features.respirationVariability
  
  // Normalize to 0-10 scale
  return Math.max(0, Math.min(10, fi))
}

function calculateStressLoadIndex(features: any): number {
  // SLI = m1 * ΔHR + m2 * (LF/HF) + m3 * PSD
  const m1 = 0.8   // Weight for heart rate change
  const m2 = 15.0  // Weight for LF/HF ratio
  const m3 = 0.3   // Weight for pulse shape distortion
  
  const sli = m1 * features.deltaHR + m2 * features.lfHfRatio + m3 * features.psd
  
  // Normalize to 0-100 scale
  return Math.max(0, Math.min(100, sli))
}

function calculateBioResilienceScore(hi: number, fi: number, sli: number): number {
  // BRS = θ1 * HI + θ2 * (10 - FI) + θ3 * (100 - SLI)
  const theta1 = 0.4  // Weight for hydration
  const theta2 = 4.0  // Weight for inverse fatigue
  const theta3 = 0.4  // Weight for inverse stress
  
  const brs = theta1 * hi + theta2 * (10 - fi) + theta3 * (100 - sli)
  
  // Normalize to 0-100 scale
  return Math.max(0, Math.min(100, brs))
}

function calculateAlerts(hi: number, fi: number, sli: number, brs: number) {
  return {
    hydration: hi >= 70 ? 'normal' : hi >= 60 ? 'mild_risk' : 'red_flag',
    fatigue: fi <= 4 ? 'normal' : fi <= 6 ? 'elevated' : 'red_flag',
    stress: sli < 50 ? 'normal' : sli < 70 ? 'elevated' : 'red_flag',
    bioresilience: brs >= 75 ? 'optimal' : brs >= 50 ? 'borderline' : 'red_flag'
  }
}

// Helper Functions

function findSignalPeaks(signal: number[], samplingRate: number): number[] {
  const peaks: number[] = []
  const minDistance = Math.floor(samplingRate * 0.4) // Minimum 400ms between peaks
  
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i-1] && signal[i] > signal[i+1] &&
        (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance)) {
      peaks.push(i)
    }
  }
  
  return peaks
}

function simpleFFT(signal: number[]): number[] {
  // Simplified FFT implementation for frequency analysis
  const N = signal.length
  const result: number[] = []
  
  for (let k = 0; k < N / 2; k++) {
    let real = 0, imag = 0
    for (let n = 0; n < N; n++) {
      const angle = -2 * Math.PI * k * n / N
      real += signal[n] * Math.cos(angle)
      imag += signal[n] * Math.sin(angle)
    }
    result[k] = Math.sqrt(real * real + imag * imag)
  }
  
  return result
}

function calculateHRVFromSignal(signal: number[], samplingRate: number): any {
  const peaks = findSignalPeaks(signal, samplingRate)
  if (peaks.length < 3) return { sdnn: 30, rmssd: 25 }
  
  // Calculate RR intervals
  const rrIntervals = []
  for (let i = 1; i < peaks.length; i++) {
    rrIntervals.push((peaks[i] - peaks[i-1]) / samplingRate * 1000)
  }
  
  // Calculate SDNN
  const meanRR = rrIntervals.reduce((sum, rr) => sum + rr, 0) / rrIntervals.length
  const sdnn = Math.sqrt(rrIntervals.reduce((sum, rr) => sum + Math.pow(rr - meanRR, 2), 0) / rrIntervals.length)
  
  // Calculate RMSSD
  const diffRR = []
  for (let i = 1; i < rrIntervals.length; i++) {
    diffRR.push(rrIntervals[i] - rrIntervals[i-1])
  }
  const rmssd = Math.sqrt(diffRR.reduce((sum, diff) => sum + diff * diff, 0) / diffRR.length)
  
  return { sdnn, rmssd }
}

function extractHRVFromSignal(signal: number[], samplingRate: number): number[] {
  const peaks = findSignalPeaks(signal, samplingRate)
  const rrIntervals = []
  
  for (let i = 1; i < peaks.length; i++) {
    rrIntervals.push((peaks[i] - peaks[i-1]) / samplingRate)
  }
  
  return rrIntervals
}

function calculatePowerSpectrum(signal: number[], samplingRate: number): number[] {
  const fft = simpleFFT(signal)
  return fft.map(val => val * val)
}

function extractRespirationFromSignal(signal: number[], samplingRate: number): number[] {
  // Extract respiration from amplitude envelope
  const windowSize = Math.floor(samplingRate)
  const respiration: number[] = []
  
  for (let i = 0; i < signal.length - windowSize; i += windowSize) {
    const window = signal.slice(i, i + windowSize)
    const amplitude = Math.max(...window) - Math.min(...window)
    respiration.push(amplitude)
  }
  
  return respiration
}

function calculateRiseTime(pulse: number[]): number {
  const max = Math.max(...pulse)
  const maxIndex = pulse.indexOf(max)
  const tenPercent = max * 0.1
  const ninetyPercent = max * 0.9
  
  let startIndex = 0, endIndex = maxIndex
  
  for (let i = 0; i < maxIndex; i++) {
    if (pulse[i] >= tenPercent) {
      startIndex = i
      break
    }
  }
  
  for (let i = startIndex; i < maxIndex; i++) {
    if (pulse[i] >= ninetyPercent) {
      endIndex = i
      break
    }
  }
  
  return (endIndex - startIndex) / pulse.length
}

function calculateDicrotricNotchDepth(pulse: number[]): number {
  const max = Math.max(...pulse)
  const maxIndex = pulse.indexOf(max)
  
  if (maxIndex >= pulse.length - 2) return 0
  
  // Look for dicrotic notch after peak
  const postPeak = pulse.slice(maxIndex)
  const min = Math.min(...postPeak)
  
  return (max - min) / max
}

function estimateCurrentHeartRate(signal: number[], samplingRate: number): number {
  const peaks = findSignalPeaks(signal, samplingRate)
  if (peaks.length < 2) return 70
  
  const avgInterval = (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1) / samplingRate
  return 60 / avgInterval
}

function calculateBioResilienceConfidence(features: any, signal: number[]): number {
  // Calculate confidence based on signal quality and feature consistency
  const snr = calculateSNR(signal)
  const featureStability = assessFeatureStability(features)
  const signalLength = signal.length
  
  const lengthFactor = Math.min(1, signalLength / 1000) // Prefer longer signals
  
  return Math.min(1, snr * featureStability * lengthFactor)
}

function assessBioResilienceSignalQuality(signal: number[], features: any): string {
  const snr = calculateSNR(signal)
  const featureQuality = assessFeatureQuality(features)
  
  if (snr > 0.7 && featureQuality > 0.8) return 'high'
  if (snr > 0.4 && featureQuality > 0.5) return 'medium'
  return 'low'
}

function calculateSNR(signal: number[]): number {
  if (signal.length === 0) return 0
  
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length
  const signalPower = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length
  const noisePower = Math.max(0.001, signalPower * 0.1)
  
  return Math.min(1, signalPower / (signalPower + noisePower))
}

function assessFeatureStability(features: any): number {
  // Assess if extracted features are within reasonable ranges
  const checks = [
    features.pulseAmplitudeRatio > 0 && features.pulseAmplitudeRatio < 10,
    features.ptt > 50 && features.ptt < 300,
    features.ses >= 0 && features.ses <= 100,
    features.sdnn > 0 && features.sdnn < 200,
    features.rmssd > 0 && features.rmssd < 200
  ]
  
  return checks.filter(check => check).length / checks.length
}

function assessFeatureQuality(features: any): number {
  // Similar to stability but focuses on quality indicators
  return assessFeatureStability(features)
}