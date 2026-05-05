/**
 * Parameter Dynamics Classification for Consistency Gating
 * 
 * Classifies all vitals and biomarkers into dynamics classes:
 * - Fast: Minor fluctuation allowed (HR, RR, SpO2, HRV)
 * - Medium: Should be stable at rest (BP, Stress)
 * - Slow: No meaningful change within minutes (HbA1c, Hemoglobin)
 */

import { ParameterDynamicsConfig, DynamicsClass } from './types';

export const PARAMETER_DYNAMICS: Record<string, ParameterDynamicsConfig> = {
  // ═══════════════════════════════════════════════════════════════════════════
  // FAST-DYNAMICS VITALS - Minor fluctuation allowed, directional coherence required
  // ═══════════════════════════════════════════════════════════════════════════
  
  heartRate: { 
    dynamicsClass: 'fast', 
    toleranceBand: { absolute: 8 },    // ±8 BPM
    minConsistentScans: 2,
    maxAllowedDeviation: 0.20,         // 20% = major inconsistency
    unit: 'bpm'
  },
  
  respiratoryRate: { 
    dynamicsClass: 'fast', 
    toleranceBand: { absolute: 3 },    // ±3 breaths/min
    minConsistentScans: 2,
    maxAllowedDeviation: 0.25,
    unit: 'breaths/min'
  },
  
  spo2: { 
    dynamicsClass: 'fast', 
    toleranceBand: { absolute: 2 },    // ±2%
    minConsistentScans: 2,
    maxAllowedDeviation: 0.05,         // 5% - tighter for SpO2 (clinical importance)
    unit: '%'
  },
  
  hrv: { 
    dynamicsClass: 'fast', 
    toleranceBand: { percentage: 0.20 }, // ±20%
    minConsistentScans: 2,
    maxAllowedDeviation: 0.40,
    unit: 'ms'
  },
  
  sdnn: { 
    dynamicsClass: 'fast', 
    toleranceBand: { percentage: 0.25 },
    minConsistentScans: 2,
    maxAllowedDeviation: 0.45,
    unit: 'ms'
  },
  
  rmssd: { 
    dynamicsClass: 'fast', 
    toleranceBand: { percentage: 0.25 },
    minConsistentScans: 2,
    maxAllowedDeviation: 0.45,
    unit: 'ms'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // MEDIUM-DYNAMICS METRICS - Should remain stable over minutes at rest
  // ═══════════════════════════════════════════════════════════════════════════
  
  systolicBP: { 
    dynamicsClass: 'medium', 
    toleranceBand: { absolute: 10 },   // ±10 mmHg
    minConsistentScans: 3,
    maxAllowedDeviation: 0.15,
    unit: 'mmHg'
  },
  
  diastolicBP: { 
    dynamicsClass: 'medium', 
    toleranceBand: { absolute: 8 },    // ±8 mmHg
    minConsistentScans: 3,
    maxAllowedDeviation: 0.15,
    unit: 'mmHg'
  },
  
  stressIndex: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.15 }, // ±15%
    minConsistentScans: 3,
    maxAllowedDeviation: 0.25,
    unit: 'index'
  },
  
  autonomicBalance: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.18 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.30,
    unit: 'ratio'
  },
  
  cardiacWorkload: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.12 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.20,
    unit: 'index'
  },
  
  meanArterialPressure: { 
    dynamicsClass: 'medium', 
    toleranceBand: { absolute: 8 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.15,
    unit: 'mmHg'
  },
  
  pulsePressure: { 
    dynamicsClass: 'medium', 
    toleranceBand: { absolute: 8 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.20,
    unit: 'mmHg'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // SLOW-DYNAMICS BIOMARKERS - No meaningful change within minutes
  // Any short-interval variance is measurement noise
  // ═══════════════════════════════════════════════════════════════════════════
  
  hemoglobin: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 0.3 },  // ±0.3 g/dL
    minConsistentScans: 3,
    maxAllowedDeviation: 0.08,         // 8% = withhold
    unit: 'g/dL'
  },
  
  hbA1c: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 0.15 }, // ±0.15%
    minConsistentScans: 3,
    maxAllowedDeviation: 0.05,         // 5% = withhold
    unit: '%'
  },
  
  totalCholesterol: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 8 },    // ±8 mg/dL
    minConsistentScans: 3,
    maxAllowedDeviation: 0.08,
    unit: 'mg/dL'
  },
  
  ldlCholesterol: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 6 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.10,
    unit: 'mg/dL'
  },
  
  hdlCholesterol: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 4 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.10,
    unit: 'mg/dL'
  },
  
  triglycerides: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 10 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.12,
    unit: 'mg/dL'
  },
  
  bilirubin: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 0.1 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.10,
    unit: 'mg/dL'
  },
  
  bloodGlucose: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 5 },    // ±5 mg/dL (fasting assumed)
    minConsistentScans: 3,
    maxAllowedDeviation: 0.08,
    unit: 'mg/dL'
  },
  
  creatinine: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 0.1 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.12,
    unit: 'mg/dL'
  },
  
  albumin: { 
    dynamicsClass: 'slow', 
    toleranceBand: { absolute: 0.2 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.08,
    unit: 'g/dL'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // DERIVED INDICES - Treat as medium dynamics (computed from multiple inputs)
  // ═══════════════════════════════════════════════════════════════════════════
  
  cardiovascularRisk: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.15 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.25,
    unit: 'score'
  },
  
  metabolicScore: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.15 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.25,
    unit: 'score'
  },
  
  overallHealthIndex: { 
    dynamicsClass: 'medium', 
    toleranceBand: { percentage: 0.12 },
    minConsistentScans: 3,
    maxAllowedDeviation: 0.20,
    unit: 'index'
  }
};

/**
 * Get dynamics classification for a parameter
 */
export function getParameterDynamics(paramName: string): ParameterDynamicsConfig | null {
  // Normalize parameter name (handle variations)
  const normalized = normalizeParameterName(paramName);
  return PARAMETER_DYNAMICS[normalized] || null;
}

/**
 * Normalize parameter names to match our config keys
 */
export function normalizeParameterName(name: string): string {
  const mappings: Record<string, string> = {
    'heart_rate': 'heartRate',
    'heartrate': 'heartRate',
    'hr': 'heartRate',
    'respiratory_rate': 'respiratoryRate',
    'respiratoryrate': 'respiratoryRate',
    'rr': 'respiratoryRate',
    'spo2': 'spo2',
    'oxygen_saturation': 'spo2',
    'oxygensaturation': 'spo2',
    'systolic_bp': 'systolicBP',
    'systolicbp': 'systolicBP',
    'systolic': 'systolicBP',
    'diastolic_bp': 'diastolicBP',
    'diastolicbp': 'diastolicBP',
    'diastolic': 'diastolicBP',
    'stress_index': 'stressIndex',
    'stressindex': 'stressIndex',
    'hba1c': 'hbA1c',
    'hb_a1c': 'hbA1c',
    'glycated_hemoglobin': 'hbA1c',
    'total_cholesterol': 'totalCholesterol',
    'totalcholesterol': 'totalCholesterol',
    'cholesterol': 'totalCholesterol',
    'ldl_cholesterol': 'ldlCholesterol',
    'ldl': 'ldlCholesterol',
    'hdl_cholesterol': 'hdlCholesterol',
    'hdl': 'hdlCholesterol',
    'blood_glucose': 'bloodGlucose',
    'bloodglucose': 'bloodGlucose',
    'glucose': 'bloodGlucose',
    'mean_arterial_pressure': 'meanArterialPressure',
    'map': 'meanArterialPressure',
    'pulse_pressure': 'pulsePressure',
    'pp': 'pulsePressure',
  };
  
  const lower = name.toLowerCase().replace(/[_\s-]/g, '');
  return mappings[lower] || name;
}

/**
 * Get all parameters by dynamics class
 */
export function getParametersByClass(dynamicsClass: DynamicsClass): string[] {
  return Object.entries(PARAMETER_DYNAMICS)
    .filter(([_, config]) => config.dynamicsClass === dynamicsClass)
    .map(([name]) => name);
}
