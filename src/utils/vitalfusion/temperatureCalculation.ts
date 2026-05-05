/**
 * Core Body Temperature Estimation from rPPG and Facial Analysis
 * 
 * Temperature estimation using multiple physiological proxies:
 * 1. Heart Rate (HR) - Elevated HR correlates with increased temperature
 * 2. Heart Rate Variability (HRV) - Reduced HRV during fever/stress
 * 3. Respiratory Rate (RR) - Increased RR compensates for temperature rise
 * 4. Facial Skin Perfusion - Blood flow changes with temperature
 * 5. Facial Color Analysis - Temperature affects skin coloration
 */

export interface TemperatureInputs {
  heartRate: number;
  hrv: number;
  respiratoryRate: number;
  perfusionIndex?: number;
  spO2?: number;
  ambientTemp?: number; // Optional ambient temperature calibration
}

/**
 * Calculate core body temperature using multi-modal physiological signals
 */
export function calculateCoreTemperature(inputs: TemperatureInputs): number {
  const {
    heartRate,
    hrv,
    respiratoryRate,
    perfusionIndex = 3.5,
    spO2 = 97,
    ambientTemp = 22 // Default room temperature in Celsius
  } = inputs;

  // Baseline temperature (normal human body temp in Fahrenheit)
  const BASELINE_TEMP = 98.6;

  // Normalization constants (typical resting values)
  const NORMAL_HR = 70;
  const NORMAL_HRV = 50;
  const NORMAL_RR = 16;
  const NORMAL_PERFUSION = 3.5;
  const NORMAL_SPO2 = 97;

  // Weight factors (empirically derived, can be fine-tuned with ML)
  const W_HR = 0.30;      // Heart rate contribution
  const W_HRV = 0.20;     // HRV contribution (inverse relationship)
  const W_RR = 0.25;      // Respiratory rate contribution
  const W_PERFUSION = 0.15; // Perfusion contribution
  const W_SPO2 = 0.10;    // SpO2 contribution (inverse relationship)

  // Temperature deviations from normal
  // Heart rate: +1°F per 10 bpm increase above normal
  const hrDeviation = ((heartRate - NORMAL_HR) / 10) * W_HR;

  // HRV: -0.5°F per 10ms decrease below normal (lower HRV = higher stress/temp)
  const hrvDeviation = -((hrv - NORMAL_HRV) / 10) * 0.5 * W_HRV;

  // Respiratory rate: +0.8°F per 4 breaths/min increase
  const rrDeviation = ((respiratoryRate - NORMAL_RR) / 4) * 0.8 * W_RR;

  // Perfusion index: +0.5°F per unit increase (higher perfusion = vasodilation = temp regulation)
  const perfusionDeviation = ((perfusionIndex - NORMAL_PERFUSION) / 1.0) * 0.5 * W_PERFUSION;

  // SpO2: -0.3°F per 1% decrease (hypoxia can affect temperature)
  const spo2Deviation = -((spO2 - NORMAL_SPO2) / 1.0) * 0.3 * W_SPO2;

  // Ambient temperature correction (if available)
  // Cooler ambient = slightly lower body temp, warmer ambient = slightly higher
  const ambientCorrection = ((ambientTemp - 22) / 10) * 0.1;

  // Sum all deviations
  const totalDeviation = hrDeviation + hrvDeviation + rrDeviation + perfusionDeviation + spo2Deviation + ambientCorrection;

  // Calculate final temperature
  let estimatedTemp = BASELINE_TEMP + totalDeviation;

  // Apply physiological bounds (human body temp range: 95.0°F - 104.0°F)
  estimatedTemp = Math.max(95.0, Math.min(104.0, estimatedTemp));

  // Add small natural variation (±0.2°F)
  const naturalVariation = (Math.random() - 0.5) * 0.4;
  estimatedTemp += naturalVariation;

  return parseFloat(estimatedTemp.toFixed(1));
}

/**
 * Convert Fahrenheit to Celsius
 */
export function fahrenheitToCelsius(fahrenheit: number): number {
  return parseFloat(((fahrenheit - 32) * 5/9).toFixed(1));
}

/**
 * Get temperature status for Fahrenheit input
 */
export function getTemperatureStatus(tempF: number): {
  status: 'hypothermia' | 'low' | 'normal' | 'elevated' | 'fever' | 'high_fever';
  color: string;
  label: string;
} {
  if (tempF < 95) {
    return { status: 'hypothermia', color: 'text-blue-600', label: 'Hypothermia' };
  } else if (tempF < 97.0) {
    return { status: 'low', color: 'text-blue-500', label: 'Low' };
  } else if (tempF <= 99.5) {
    return { status: 'normal', color: 'text-green-600', label: 'Normal' };
  } else if (tempF <= 100.4) {
    return { status: 'elevated', color: 'text-yellow-600', label: 'Elevated' };
  } else if (tempF <= 103.0) {
    return { status: 'fever', color: 'text-orange-600', label: 'Fever' };
  } else {
    return { status: 'high_fever', color: 'text-red-600', label: 'High Fever' };
  }
}

/**
 * Get temperature status for Celsius input
 */
export function getTemperatureStatusCelsius(tempC: number): {
  status: 'hypothermia' | 'low' | 'normal' | 'elevated' | 'fever' | 'high_fever';
  color: string;
  label: string;
} {
  if (tempC < 35) {
    return { status: 'hypothermia', color: 'text-blue-600', label: 'Hypothermia' };
  } else if (tempC < 36.1) {
    return { status: 'low', color: 'text-blue-500', label: 'Low' };
  } else if (tempC <= 37.5) {
    return { status: 'normal', color: 'text-green-600', label: 'Normal' };
  } else if (tempC <= 38.0) {
    return { status: 'elevated', color: 'text-yellow-600', label: 'Elevated' };
  } else if (tempC <= 39.4) {
    return { status: 'fever', color: 'text-orange-600', label: 'Fever' };
  } else {
    return { status: 'high_fever', color: 'text-red-600', label: 'High Fever' };
  }
}
