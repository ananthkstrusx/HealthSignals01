
// Function to interpret blood pressure readings
export function interpretBloodPressure(systolic: number, diastolic: number) {
  if (!systolic || !diastolic) return { status: 'unknown', message: 'No data' };

  if (systolic < 90 || diastolic < 60) {
    return { status: 'low', message: 'Low' };
  } else if (systolic < 120 && diastolic < 80) {
    return { status: 'normal', message: 'Normal' };
  } else if ((systolic >= 120 && systolic < 130) && diastolic < 80) {
    return { status: 'elevated', message: 'Elevated' };
  } else if ((systolic >= 130 && systolic < 140) || (diastolic >= 80 && diastolic < 90)) {
    return { status: 'high', message: 'Stage 1 High' };
  } else if ((systolic >= 140 && systolic < 180) || (diastolic >= 90 && diastolic < 120)) {
    return { status: 'high', message: 'Stage 2 High' };
  } else if (systolic >= 180 || diastolic >= 120) {
    return { status: 'critical', message: 'Crisis' };
  }
  
  return { status: 'unknown', message: 'Unable to determine' };
}

// Function to interpret heart rate
export function interpretHeartRate(heartRate: number) {
  if (!heartRate) return { status: 'unknown', message: 'No data' };

  if (heartRate < 60) {
    return { status: 'low', message: 'Low' };
  } else if (heartRate >= 60 && heartRate <= 100) {
    return { status: 'normal', message: 'Normal' };
  } else {
    return { status: 'high', message: 'High' };
  }
}

// Function to interpret blood oxygen levels
export function interpretBloodOxygen(bloodOxygen: number) {
  if (!bloodOxygen) return { status: 'unknown', message: 'No data' };

  if (bloodOxygen < 90) {
    return { status: 'critical', message: 'Critical' };
  } else if (bloodOxygen >= 90 && bloodOxygen < 95) {
    return { status: 'low', message: 'Low' };
  } else {
    return { status: 'normal', message: 'Normal' };
  }
}

// Function to interpret respiratory rate
export function interpretRespiratoryRate(respiratoryRate: number) {
  if (!respiratoryRate) return { status: 'unknown', message: 'No data' };

  if (respiratoryRate < 12) {
    return { status: 'low', message: 'Low' };
  } else if (respiratoryRate >= 12 && respiratoryRate <= 20) {
    return { status: 'normal', message: 'Normal' };
  } else {
    return { status: 'high', message: 'High' };
  }
}

// Function to interpret pulse rhythm
export function interpretPulseRhythm(pulseRhythm: string) {
  if (!pulseRhythm) return { status: 'unknown', message: 'No data' };

  if (pulseRhythm.toLowerCase() === 'regular') {
    return { status: 'normal', message: 'Normal' };
  } else {
    return { status: 'elevated', message: 'Irregular' };
  }
}

// Function to interpret hemoglobin levels
export function interpretHemoglobin(hemoglobin: number) {
  if (!hemoglobin) return { status: 'unknown', message: 'No data' };

  // Values for adults (may differ for children, pregnant women, etc.)
  if (hemoglobin < 12) {
    return { status: 'low', message: 'Low' };
  } else if (hemoglobin >= 12 && hemoglobin <= 16.5) {
    return { status: 'normal', message: 'Normal' };
  } else {
    return { status: 'high', message: 'High' };
  }
}

// Function to interpret HbA1c levels
export function interpretHbA1c(hba1c: number) {
  if (!hba1c) return { status: 'unknown', message: 'No data' };

  if (hba1c < 5.7) {
    return { status: 'normal', message: 'Normal' };
  } else if (hba1c >= 5.7 && hba1c < 6.5) {
    return { status: 'elevated', message: 'Prediabetic' };
  } else {
    return { status: 'high', message: 'Diabetic' };
  }
}

// Function to interpret total cholesterol levels
export function interpretTotalCholesterol(cholesterol: number) {
  if (!cholesterol) return { status: 'unknown', message: 'No data' };

  if (cholesterol < 200) {
    return { status: 'normal', message: 'Desirable' };
  } else if (cholesterol >= 200 && cholesterol < 240) {
    return { status: 'elevated', message: 'Borderline' };
  } else {
    return { status: 'high', message: 'High' };
  }
}

// Function to interpret blood glucose levels (fasting)
export function interpretBloodGlucose(glucose: number) {
  if (!glucose) return { status: 'unknown', message: 'No data' };

  if (glucose < 70) {
    return { status: 'low', message: 'Low' };
  } else if (glucose >= 70 && glucose < 100) {
    return { status: 'normal', message: 'Normal' };
  } else if (glucose >= 100 && glucose < 126) {
    return { status: 'elevated', message: 'Prediabetic' };
  } else {
    return { status: 'high', message: 'Diabetic' };
  }
}

// Function to interpret HRV with detailed descriptions
export function interpretHRV(hrv: number) {
  if (!hrv) return { 
    status: 'unknown', 
    message: 'No data',
    description: 'Heart Rate Variability (HRV) measures the variation in time between heartbeats, reflecting autonomic nervous system function.',
    clinicalSignificance: 'HRV is an important indicator of cardiac health, stress levels, and recovery capacity.'
  };

  // HRV interpretation: Higher HRV = better health, Lower HRV = stress/fatigue
  if (hrv < 20) {
    return { 
      status: 'low', 
      message: 'Low - May suggest stress, illness, fatigue, or overtraining',
      description: 'Low HRV indicates reduced heart rate variability, suggesting decreased autonomic nervous system flexibility.',
      clinicalSignificance: 'This may indicate chronic stress, overtraining, illness, or reduced cardiac autonomic function. Consider stress management and recovery strategies.'
    };
  } else if (hrv >= 20 && hrv <= 50) {
    return { 
      status: 'normal', 
      message: 'Normal - Good adaptability to stress',
      description: 'Normal HRV indicates balanced autonomic nervous system function with good adaptability to stress.',
      clinicalSignificance: 'This suggests healthy cardiac autonomic function and appropriate stress response. Maintain current lifestyle habits.'
    };
  } else {
    return { 
      status: 'high', 
      message: 'High - Excellent adaptability to stress and physical recovery',
      description: 'High HRV indicates excellent heart rate variability and superior autonomic nervous system function.',
      clinicalSignificance: 'This suggests optimal cardiac health, excellent stress recovery, and superior adaptability to physical and mental challenges.'
    };
  }
}

// Enhanced biomarker interpretation with detailed descriptions
export const BIOMARKER_DESCRIPTIONS = {
  heart_rate: {
    description: 'Heart rate measures how many times your heart beats per minute. It reflects cardiac fitness and autonomic nervous system activity.',
    normal: 'A resting heart rate between 60-100 BPM is considered normal for adults.',
    low: 'Bradycardia (<60 BPM) may indicate excellent fitness, medication effects, or cardiac conditions.',
    high: 'Tachycardia (>100 BPM) may suggest stress, dehydration, fever, or cardiac issues.'
  },
  systolic_bp: {
    description: 'Systolic blood pressure is the pressure in arteries when the heart beats, indicating the force your heart exerts on artery walls.',
    normal: 'Normal systolic pressure is less than 120 mmHg.',
    low: 'Low systolic pressure (<90 mmHg) may cause dizziness and indicate dehydration or heart problems.',
    high: 'High systolic pressure (≥130 mmHg) increases risk of heart disease, stroke, and kidney problems.'
  },
  diastolic_bp: {
    description: 'Diastolic blood pressure is the pressure in arteries when the heart rests between beats.',
    normal: 'Normal diastolic pressure is less than 80 mmHg.',
    low: 'Low diastolic pressure (<60 mmHg) may indicate heart valve problems or severe dehydration.',
    high: 'High diastolic pressure (≥80 mmHg) indicates increased cardiovascular risk.'
  },
  spO2: {
    description: 'Blood oxygen saturation measures the percentage of hemoglobin carrying oxygen in your blood.',
    normal: 'Normal oxygen saturation is 95-100%, indicating adequate oxygen delivery to tissues.',
    low: 'Low oxygen saturation (<95%) may indicate respiratory or cardiac problems requiring immediate attention.',
    high: 'Oxygen saturation above 100% is not physiologically possible with pulse oximetry.'
  },
  respiration_rate: {
    description: 'Respiratory rate measures how many breaths you take per minute, reflecting lung function and metabolic needs.',
    normal: 'Normal respiratory rate for adults is 12-20 breaths per minute.',
    low: 'Low respiratory rate (<12/min) may indicate medication effects or neurological issues.',
    high: 'High respiratory rate (>20/min) may suggest fever, pain, anxiety, or respiratory problems.'
  },
  hemoglobin: {
    description: 'Hemoglobin is the iron-rich protein in red blood cells that carries oxygen throughout your body.',
    normal: 'Normal hemoglobin levels are 12-16.5 g/dL for adults, varying by sex and age.',
    low: 'Low hemoglobin indicates anemia, which can cause fatigue, weakness, and shortness of breath.',
    high: 'High hemoglobin may indicate dehydration, lung disease, or bone marrow disorders.'
  },
  hbA1c: {
    description: 'HbA1c reflects average blood sugar levels over the past 2-3 months, indicating diabetes risk and control.',
    normal: 'Normal HbA1c is less than 5.7%, indicating good glucose metabolism.',
    elevated: 'HbA1c 5.7-6.4% indicates prediabetes and increased risk of developing type 2 diabetes.',
    high: 'HbA1c ≥6.5% indicates diabetes and requires medical management to prevent complications.'
  },
  total_cholesterol: {
    description: 'Total cholesterol measures all cholesterol in your blood, including beneficial HDL and harmful LDL cholesterol.',
    normal: 'Desirable total cholesterol is less than 200 mg/dL, supporting cardiovascular health.',
    elevated: 'Borderline high cholesterol (200-239 mg/dL) increases cardiovascular risk.',
    high: 'High cholesterol (≥240 mg/dL) significantly increases risk of heart disease and stroke.'
  },
  blood_glucose: {
    description: 'Blood glucose measures sugar levels in your blood, reflecting how well your body processes carbohydrates.',
    normal: 'Normal fasting glucose is 70-99 mg/dL, indicating healthy glucose metabolism.',
    low: 'Low glucose (<70 mg/dL) can cause hypoglycemic symptoms and requires immediate attention.',
    elevated: 'Elevated glucose (100-125 mg/dL) indicates prediabetes risk.',
    high: 'High glucose (≥126 mg/dL) suggests diabetes and requires medical evaluation.'
  },
  hrv: {
    description: 'Heart Rate Variability measures the variation in time between heartbeats, reflecting autonomic nervous system health.',
    normal: 'Good HRV indicates balanced autonomic function and stress adaptability.',
    low: 'Low HRV may suggest stress, overtraining, or reduced cardiac autonomic function.',
    high: 'High HRV indicates excellent stress recovery and cardiovascular health.'
  }
};
