/**
 * Derived Biomarker Calculations
 * All parameters are derived from actual biomarkers - NO Math.random()
 * 
 * PRINCIPLE: Every value must have a traceable derivation from real measurements
 */

import { mean } from './signalStats';

// ============================================================================
// RESPIRATION DERIVED FROM PPG + HRV (Respiratory Sinus Arrhythmia)
// ============================================================================

/**
 * Calculate respiration rate from PPG signal and HRV
 * Uses respiratory sinus arrhythmia principle: HR naturally varies with breathing
 * Enhanced sensitivity to avoid clustering at fixed values (12/17)
 */
export function calculateRespirationFromBiomarkers(
  greenOD: number[],
  heartRate: number,
  hrv: number
): number {
  // Normalize HRV if it's raw R-R interval data (>200ms)
  // Convert using 8% estimation (SDNN ≈ 8% of mean R-R)
  const normalizedHRV = hrv > 200 ? hrv * 0.08 : hrv;
  
  // Base RR from resting physiology: 14-16 is typical resting adult
  const baseRR = 15;
  
  // HR Contribution: Higher HR correlates with higher RR
  // Linear scaling: each 10 bpm above 60 → +1 breath
  const hrContribution = (heartRate - 60) / 10;
  
  // HRV Contribution: Smooth scaling instead of stepped
  // Higher HRV (>40ms) indicates better respiratory coupling → slight increase
  // Lower HRV (<30ms) may indicate restricted breathing
  let hrvContribution = 0;
  if (normalizedHRV > 40) {
    hrvContribution = (normalizedHRV - 40) * 0.05;  // +0.5 per 10ms above 40
  } else if (normalizedHRV > 20) {
    hrvContribution = (normalizedHRV - 30) * 0.08;  // Scale based on deviation from 30
  } else {
    hrvContribution = -1;  // Very low HRV suggests shallow/restricted breathing
  }
  
  // Signal-based adjustment if enough data
  let signalRR = 0;
  let signalWeight = 0;
  
  if (greenOD.length >= 90) {
    // Look for low-frequency modulation (0.2-0.5 Hz = 12-30 breaths/min)
    const envelope = calculateAmplitudeEnvelope(greenOD);
    const envPeaks = findLowFrequencyPeaks(envelope);
    
    if (envPeaks.length >= 2) {
      const intervals = envPeaks.slice(1).map((p, i) => p - envPeaks[i]);
      const avgInterval = mean(intervals);
      signalRR = 60 * 30 / avgInterval; // 30fps assumed
      
      // Only use if physiologically plausible
      if (signalRR >= 10 && signalRR <= 30) {
        // Use signal-derived RR with 60% weight when available
        signalWeight = 0.6;
      } else {
        signalRR = 0;
      }
    }
  }
  
  // Calculate inferred RR from HR and HRV
  const inferredRR = baseRR + hrContribution + hrvContribution;
  
  // Blend: prioritize signal when available, otherwise use inference
  let blendedRR: number;
  if (signalWeight > 0 && signalRR > 0) {
    blendedRR = inferredRR * (1 - signalWeight) + signalRR * signalWeight;
  } else {
    blendedRR = inferredRR;
  }
  
  // Physiological bounds: 10-24 breaths/min for adults at rest
  // Expanded from 12-22 to capture wider physiological range
  const clampedRR = Math.max(10, Math.min(24, blendedRR));
  
  // Debug logging
  console.log('🫁 RR CALCULATION:', {
    heartRate,
    rawHRV: hrv,
    normalizedHRV: Math.round(normalizedHRV * 10) / 10,
    hrContribution: Math.round(hrContribution * 100) / 100,
    hrvContribution: Math.round(hrvContribution * 100) / 100,
    signalRR: signalRR > 0 ? Math.round(signalRR * 10) / 10 : 'N/A',
    signalWeight,
    inferredRR: Math.round(inferredRR * 10) / 10,
    blendedRR: Math.round(blendedRR * 10) / 10,
    finalRR: Math.round(clampedRR)
  });
  
  return Math.round(clampedRR);
}

// ============================================================================
// CARDIOVASCULAR RISK (Framingham-style from actual biomarkers)
// ============================================================================

/**
 * Calculate cardiovascular risk score from BP, HR, Cholesterol, Age
 * Based on simplified Framingham risk factors
 */
export function calculateCVRiskFromBiomarkers(
  systolicBP: number,
  diastolicBP: number,
  heartRate: number,
  totalCholesterol: number,
  age: number
): number {
  let risk = 0;
  
  // Blood pressure contribution (hypertension is major risk factor)
  if (systolicBP >= 180) risk += 20;
  else if (systolicBP >= 160) risk += 15;
  else if (systolicBP >= 140) risk += 10;
  else if (systolicBP >= 130) risk += 5;
  else risk += Math.max(0, (systolicBP - 120) * 0.3);
  
  // Pulse pressure contribution (systolic - diastolic > 60 is risk)
  const pulsePressure = systolicBP - diastolicBP;
  if (pulsePressure > 60) risk += (pulsePressure - 60) * 0.2;
  
  // Heart rate contribution (resting HR > 80 increases risk)
  risk += Math.max(0, (heartRate - 80) * 0.15);
  
  // Cholesterol contribution
  if (totalCholesterol >= 280) risk += 15;
  else if (totalCholesterol >= 240) risk += 10;
  else if (totalCholesterol >= 200) risk += 5;
  else risk += Math.max(0, (totalCholesterol - 180) * 0.1);
  
  // Age contribution (risk increases significantly after 45)
  if (age >= 65) risk += 15;
  else if (age >= 55) risk += 10;
  else if (age >= 45) risk += 5;
  else risk += Math.max(0, (age - 35) * 0.3);
  
  // Normalize to 0-100 scale
  return Math.round(Math.max(0, Math.min(100, risk)) * 100) / 100;
}

// ============================================================================
// METABOLIC RISK (from Glucose, HbA1c, BMI)
// ============================================================================

/**
 * Calculate metabolic syndrome risk from glucose, HbA1c, BMI
 */
export function calculateMetabolicRiskFromBiomarkers(
  glucose: number,
  hba1c: number,
  bmi: number
): number {
  let risk = 0;
  
  // Fasting glucose contribution (pre-diabetes starts at 100 mg/dL)
  if (glucose >= 126) risk += 25; // Diabetic range
  else if (glucose >= 110) risk += 15;
  else if (glucose >= 100) risk += 8;
  else risk += Math.max(0, (glucose - 85) * 0.3);
  
  // HbA1c contribution (pre-diabetes at 5.7%, diabetes at 6.5%)
  if (hba1c >= 6.5) risk += 30;
  else if (hba1c >= 6.0) risk += 18;
  else if (hba1c >= 5.7) risk += 10;
  else risk += Math.max(0, (hba1c - 5.0) * 5);
  
  // BMI contribution (overweight >25, obese >30)
  if (bmi >= 35) risk += 20;
  else if (bmi >= 30) risk += 12;
  else if (bmi >= 27) risk += 6;
  else if (bmi >= 25) risk += 3;
  else risk += Math.max(0, (bmi - 22) * 0.5);
  
  // Normalize to 0-100 scale
  return Math.round(Math.max(0, Math.min(100, risk)) * 100) / 100;
}

// ============================================================================
// OVERALL HEALTH RISK (Weighted combination)
// ============================================================================

/**
 * Calculate overall health risk as weighted combination of CV and Metabolic
 */
export function calculateOverallHealthRisk(
  cvRisk: number,
  metabolicRisk: number
): number {
  // CV risk weighted slightly higher as it's more immediately actionable
  const weightedRisk = cvRisk * 0.55 + metabolicRisk * 0.45;
  return Math.round(Math.max(0, Math.min(100, weightedRisk)) * 100) / 100;
}

// ============================================================================
// BODY TEMPERATURE (Inferred from HR deviation)
// ============================================================================

/**
 * Infer body temperature from heart rate deviation from baseline
 * Scientific basis: HR increases ~10 bpm per 1°C fever
 */
export function calculateTemperatureFromHR(
  currentHR: number,
  baselineHR: number = 72
): number {
  const hrDeviation = currentHR - baselineHR;
  
  // MORE SENSITIVE: Adjust for ANY HR deviation above 5 bpm
  // Each 10 bpm above baseline suggests ~0.3°F increase
  let tempAdjustment = 0;
  if (hrDeviation > 5) {
    tempAdjustment = (hrDeviation - 5) * 0.03; // +0.3°F per 10 bpm above threshold
  } else if (hrDeviation < -5) {
    tempAdjustment = (hrDeviation + 5) * 0.02; // Slight cooling for low HR
  }
  
  const inferredTemp = 98.6 + tempAdjustment;
  
  // Clamp to reasonable range (hypothermia to fever)
  return Math.round(Math.max(97.0, Math.min(101.0, inferredTemp)) * 10) / 10;
}

// ============================================================================
// SKIN TISSUE PERFUSION INDEX (STPI) - Derived from Hb + SpO2
// ============================================================================

/**
 * Calculate STPI from hemoglobin and SpO2
 * Represents tissue perfusion quality
 */
export function calculateSTPIFromBiomarkers(
  hemoglobin: number,
  spo2: number
): number {
  // Normalized hemoglobin (14 g/dL as reference)
  const hbFactor = hemoglobin / 14.0;
  
  // Normalized SpO2 (98% as reference)
  const spo2Factor = spo2 / 98.0;
  
  // STPI is product of oxygen-carrying capacity and saturation
  const stpi = hbFactor * spo2Factor * 1.5;
  
  return Math.round(Math.max(0.5, Math.min(3.0, stpi)) * 1000) / 1000;
}

// ============================================================================
// MELANIN INDEX (MI) - Derived from R/G channel ratio
// ============================================================================

/**
 * Calculate melanin index from red/green optical density ratio
 */
export function calculateMelaninIndexFromOD(
  redOD: number[],
  greenOD: number[]
): number {
  if (redOD.length === 0 || greenOD.length === 0) {
    return 0.35; // Default for medium skin tone
  }
  
  const redMean = mean(redOD) || 0.5;
  const greenMean = mean(greenOD) || 0.5;
  
  // R/G ratio correlates with melanin content
  const rgRatio = redMean / greenMean;
  
  // Scale to typical MI range (0.2 - 0.7)
  const mi = rgRatio * 0.4;
  
  return Math.round(Math.max(0.2, Math.min(0.7, mi)) * 100) / 100;
}

// ============================================================================
// BLOOD PRESSURE VARIABILITY - Derived from PTT signal variance
// ============================================================================

/**
 * Calculate BP variability from pulse transit time variance + systolic/diastolic spread
 */
export function calculateBPVariabilityFromBiomarkers(
  systolicBP: number,
  diastolicBP: number,
  greenOD: number[],
  redOD: number[]
): number {
  // Pulse pressure component
  const pulsePressure = systolicBP - diastolicBP;
  const ppVariability = (pulsePressure / systolicBP) * 100;
  
  // Signal variance component (if available)
  let signalVariability = 0;
  if (greenOD.length > 30 && redOD.length > 30) {
    const greenVar = calculateVariance(greenOD);
    const redVar = calculateVariance(redOD);
    signalVariability = (greenVar + redVar) * 5; // Scale to reasonable range
  }
  
  // Combine both sources
  const bpVariability = ppVariability * 0.7 + signalVariability * 0.3;
  
  return Math.round(Math.max(3, Math.min(15, bpVariability)) * 100) / 100;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function calculateAmplitudeEnvelope(signal: number[]): number[] {
  const windowSize = 10;
  const envelope: number[] = [];
  
  for (let i = 0; i < signal.length - windowSize; i++) {
    const window = signal.slice(i, i + windowSize);
    const max = Math.max(...window);
    const min = Math.min(...window);
    envelope.push(max - min);
  }
  
  return envelope;
}

function findLowFrequencyPeaks(signal: number[]): number[] {
  const peaks: number[] = [];
  const minDistance = 30; // Minimum 1 second apart at 30fps (for breathing ~0.2-0.5 Hz)
  
  for (let i = 5; i < signal.length - 5; i++) {
    if (signal[i] > signal[i-1] && signal[i] > signal[i+1] &&
        signal[i] > signal[i-3] && signal[i] > signal[i+3]) {
      // Check minimum distance from last peak
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

function calculateVariance(arr: number[]): number {
  if (arr.length === 0) return 0;
  const avg = mean(arr);
  const squareDiffs = arr.map(x => Math.pow(x - avg, 2));
  return mean(squareDiffs);
}
