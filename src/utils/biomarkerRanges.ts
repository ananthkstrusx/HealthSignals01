
export interface ParameterRange {
  min: number;
  max: number;
  unit: string;
}

// Updated reference ranges based on medical guidelines with red flag thresholds
// Critical red flags: HR < 50 (bradycardia), HR > 100 (tachycardia)
export const VITAL_RANGES: Record<string, ParameterRange> = {
  heart_rate: { min: 55, max: 100, unit: 'bpm' }, // Red flag < 55 or > 100
  heartRate: { min: 55, max: 100, unit: 'bpm' }, // Red flag < 55 or > 100
  blood_pressure_systolic: { min: 90, max: 120, unit: 'mmHg' }, // Red flag > 120 (Elevated BP)
  blood_pressure_diastolic: { min: 60, max: 80, unit: 'mmHg' }, // Red flag > 80 (Elevated BP)
  systolic_bp: { min: 90, max: 120, unit: 'mmHg' },
  systolicBP: { min: 90, max: 120, unit: 'mmHg' },
  diastolic_bp: { min: 60, max: 80, unit: 'mmHg' },
  diastolicBP: { min: 60, max: 80, unit: 'mmHg' },
  oxygen_saturation: { min: 95, max: 100, unit: '%' },
  oxygenSaturation: { min: 95, max: 100, unit: '%' },
  spO2: { min: 95, max: 100, unit: '%' },
  respiration_rate: { min: 12, max: 20, unit: '/min' },
  respiratory_rate: { min: 12, max: 20, unit: '/min' },
  respirationRate: { min: 12, max: 20, unit: '/min' },
  body_temperature: { min: 97.0, max: 99.0, unit: '°F' },
  temperature: { min: 97.0, max: 99.0, unit: '°F' },
  heart_rate_variability: { min: 20, max: 50, unit: 'ms' },
  hrv: { min: 20, max: 50, unit: 'ms' },
  // HRV detailed metrics
  sdnn: { min: 50, max: 100, unit: 'ms' }, // <50 low, 50–100 normal, >100 excellent
  rmssd: { min: 20, max: 40, unit: 'ms' }, // <20 low, 20–40 normal, >40 strong parasympathetic
  lf_hf_ratio: { min: 0.5, max: 2.0, unit: '' }, // <0.5 parasympathetic dominance, >2.0 sympathetic dominance
  lfHfRatio: { min: 0.5, max: 2.0, unit: '' }
};

// Updated biomarker reference ranges with correct red flag thresholds
export const BIOMARKER_RANGES: Record<string, ParameterRange> = {
  hemoglobin: { min: 12.0, max: 17.5, unit: 'g/dL' }, // Combined range for both genders
  hematocrit: { min: 36, max: 50, unit: '%' },
  hba1c: { min: 4.0, max: 5.7, unit: '%' }, // Red flag beyond 5.7% per AHA
  hbA1c: { min: 4.0, max: 5.7, unit: '%' },
  total_cholesterol: { min: 125, max: 200, unit: 'mg/dL' }, // Red flag > 200
  totalCholesterol: { min: 125, max: 200, unit: 'mg/dL' },
  blood_glucose: { min: 70, max: 100, unit: 'mg/dL' }, // Fasting glucose red flag > 100
  bloodGlucose: { min: 70, max: 100, unit: 'mg/dL' },
  glucose: { min: 70, max: 100, unit: 'mg/dL' },
  glucose_post_prandial: { min: 70, max: 125, unit: 'mg/dL' }, // Post prandial red flag > 125
  bilirubin: { min: 0.3, max: 1.0, unit: 'mg/dL' }, // Updated normal range
  albumin: { min: 3.5, max: 5.0, unit: 'g/dL' },
  creatinine: { min: 0.6, max: 1.2, unit: 'mg/dL' },
  hdl_cholesterol: { min: 40, max: 60, unit: 'mg/dL' },
  ldl_cholesterol: { min: 0, max: 100, unit: 'mg/dL' },
  triglycerides: { min: 0, max: 150, unit: 'mg/dL' },
  blood_urea_nitrogen: { min: 7, max: 20, unit: 'mg/dL' }
};

// Risk score thresholds (as percentages)
export const RISK_SCORE_RANGES: Record<string, ParameterRange> = {
  cardiovascular: { min: 0, max: 20, unit: '%' },
  diabetes: { min: 0, max: 15, unit: '%' },
  metabolic: { min: 0, max: 25, unit: '%' },
  stress: { min: 0, max: 30, unit: '%' },
  overall: { min: 0, max: 20, unit: '%' }
};

export function getParameterRange(parameterName: string, parameterType: 'vital' | 'biomarker' | 'risk'): ParameterRange | null {
  let ranges;
  switch (parameterType) {
    case 'vital':
      ranges = VITAL_RANGES;
      break;
    case 'biomarker':
      ranges = BIOMARKER_RANGES;
      break;
    case 'risk':
      ranges = RISK_SCORE_RANGES;
      break;
    default:
      return null;
  }
  
  return ranges[parameterName] || null;
}

export function isParameterOutOfRange(value: number, parameterName: string, parameterType: 'vital' | 'biomarker' | 'risk'): boolean {
  const range = getParameterRange(parameterName, parameterType);
  if (!range) return false;
  return value < range.min || value > range.max;
}

export function getParameterStatus(value: number, parameterName: string, parameterType: 'vital' | 'biomarker' | 'risk'): 'normal' | 'low' | 'high' | 'unknown' {
  const range = getParameterRange(parameterName, parameterType);
  if (!range) return 'unknown';
  
  if (value < range.min) return 'low';
  if (value > range.max) return 'high';
  return 'normal';
}

export function isRedFlag(value: number, parameterName: string, parameterType: 'vital' | 'biomarker' | 'risk'): boolean {
  return isParameterOutOfRange(value, parameterName, parameterType);
}

// Hypertensive severity levels per ACC/AHA guidelines
export type HypertensiveSeverity = 'normal' | 'elevated' | 'stage1' | 'stage2' | 'urgency' | 'emergency';

export function getHypertensiveSeverity(systolic: number, diastolic: number): {
  severity: HypertensiveSeverity;
  label: string;
  action: string;
  isCritical: boolean;
} {
  // Hypertensive emergency (>220/>140) - Immediate ER
  if (systolic > 220 || diastolic > 140) {
    return {
      severity: 'emergency',
      label: 'Hypertensive Emergency',
      action: 'CALL 911 IMMEDIATELY - Risk of organ damage',
      isCritical: true
    };
  }
  
  // Hypertensive urgency (>180/>120) - Urgent care within hours
  if (systolic > 180 || diastolic > 120) {
    return {
      severity: 'urgency',
      label: 'Hypertensive Crisis',
      action: 'Seek emergency care within 1-2 hours',
      isCritical: true
    };
  }
  
  // Stage 2 Hypertension (≥140/≥90)
  if (systolic >= 140 || diastolic >= 90) {
    return {
      severity: 'stage2',
      label: 'Stage 2 Hypertension',
      action: 'Consult physician - medication typically required',
      isCritical: false
    };
  }
  
  // Stage 1 Hypertension (130-139/80-89)
  if (systolic >= 130 || diastolic >= 80) {
    return {
      severity: 'stage1',
      label: 'Stage 1 Hypertension',
      action: 'Lifestyle changes recommended, monitor regularly',
      isCritical: false
    };
  }
  
  // Elevated (120-129/<80)
  if (systolic >= 120 && systolic < 130 && diastolic < 80) {
    return {
      severity: 'elevated',
      label: 'Elevated Blood Pressure',
      action: 'Implement lifestyle modifications',
      isCritical: false
    };
  }
  
  // Normal
  return {
    severity: 'normal',
    label: 'Normal Blood Pressure',
    action: 'Maintain healthy lifestyle',
    isCritical: false
  };
}

// Red flag grading system: Green (0-0.33), Amber (0.34-0.66), Red (0.67-1.0), Critical (emergency)
// Enhanced with critical value detection for immediate medical attention
export function getRiskGrade(value: number, parameterName: string, parameterType: 'vital' | 'biomarker' | 'risk'): 'green' | 'amber' | 'red' | 'critical' {
  const range = getParameterRange(parameterName, parameterType);
  if (!range) return 'green';
  
  // Critical thresholds requiring immediate attention (CRITICAL - emergency level)
  const normalizedParam = parameterName.toLowerCase();
  
  // Critical BP - Hypertensive emergency
  if ((normalizedParam.includes('systolic') || normalizedParam === 'systolicbp') && value > 220) return 'critical';
  if ((normalizedParam.includes('diastolic') || normalizedParam === 'diastolicbp') && value > 140) return 'critical';
  
  // Critical heart conditions - HR < 55 is RED FLAG
  if (normalizedParam.includes('heart') || normalizedParam === 'heartrate' || normalizedParam === 'heart_rate') {
    if (value < 40 || value > 150) return 'critical'; // Severe bradycardia or tachycardia
    if (value < 55 || value > 120) return 'red'; // RED FLAG: HR < 55 (bradycardia) or > 120 (tachycardia)
    if (value < 60 || value > 110) return 'amber'; // Concerning but not critical
  }
  
  // Hypertensive urgency (180-220/>120-140)
  if ((normalizedParam.includes('systolic') || normalizedParam === 'systolicbp') && value > 180) return 'red';
  if ((normalizedParam.includes('diastolic') || normalizedParam === 'diastolicbp') && value > 120) return 'red';
  
  // Stage 2 Hypertension
  if ((normalizedParam.includes('systolic') || normalizedParam === 'systolicbp') && value > 140) return 'red';
  if ((normalizedParam.includes('diastolic') || normalizedParam === 'diastolicbp') && value > 90) return 'red';
  
  // Other critical values
  if ((normalizedParam.includes('spo2') || normalizedParam.includes('oxygen')) && value < 85) return 'critical';
  if ((normalizedParam.includes('spo2') || normalizedParam.includes('oxygen')) && value < 90) return 'red';
  if ((normalizedParam.includes('glucose') || normalizedParam === 'bloodglucose') && (value < 50 || value > 250)) return 'critical';
  if ((normalizedParam.includes('glucose') || normalizedParam === 'bloodglucose') && (value < 60 || value > 180)) return 'red';
  if ((normalizedParam.includes('hba1c') || normalizedParam === 'hba1c') && value > 8.0) return 'red';
  if ((normalizedParam.includes('hba1c') || normalizedParam === 'hba1c') && value > 6.5) return 'amber';
  
  // Calculate deviation from normal range
  let deviation = 0;
  if (value < range.min) {
    deviation = (range.min - value) / range.min;
  } else if (value > range.max) {
    deviation = (value - range.max) / range.max;
  }
  
  // Risk thresholds for color coding
  if (deviation <= 0.10) return 'green';  // Normal or minimal deviation
  if (deviation <= 0.25) return 'amber';  // Moderate risk - needs monitoring
  return 'red';  // High risk - needs attention
}

export function getRiskColor(grade: 'green' | 'amber' | 'red' | 'critical'): string {
  switch (grade) {
    case 'green': return 'text-green-600 bg-green-50 border-green-200';
    case 'amber': return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'red': return 'text-red-600 bg-red-50 border-red-200';
    case 'critical': return 'text-red-900 bg-red-100 border-red-600';
  }
}
