/**
 * Age- and Sex-Specific HRV Reference Ranges
 * Based on clinical research and population studies
 */

export interface AgeSexSpecificThresholds {
  ageRange: string;
  sex: 'male' | 'female';
  rmssd: {
    excellent: number; // >90th percentile
    normal: number;    // ~50th percentile
    low: number;       // <10th percentile
  };
  sdnn: {
    excellent: number; // >90th percentile
    normal: number;    // ~50th percentile
    low: number;       // <10th percentile
  };
  lfHfRatio: {
    min: number;
    max: number;
  };
  hfPower: {
    min: number;
    max: number;
  };
}

export interface HRVPersonalizedInterpretation {
  age: number;
  sex: 'male' | 'female';
  metric: string;
  value: number;
  status: 'excellent' | 'normal' | 'low' | 'abnormal';
  percentile?: number;
  note: string;
  description: string;
  clinicalSignificance: string;
}

// Age- and sex-specific reference ranges
export const AGE_SEX_HRV_RANGES: AgeSexSpecificThresholds[] = [
  // Males 20-29
  {
    ageRange: '20-29',
    sex: 'male',
    rmssd: { excellent: 55, normal: 42, low: 25 },
    sdnn: { excellent: 95, normal: 75, low: 45 },
    lfHfRatio: { min: 0.7, max: 2.5 },
    hfPower: { min: 120, max: 900 }
  },
  // Females 20-29
  {
    ageRange: '20-29',
    sex: 'female',
    rmssd: { excellent: 50, normal: 38, low: 22 },
    sdnn: { excellent: 88, normal: 70, low: 42 },
    lfHfRatio: { min: 0.5, max: 2.0 },
    hfPower: { min: 150, max: 1200 }
  },
  // Males 30-39
  {
    ageRange: '30-39',
    sex: 'male',
    rmssd: { excellent: 45, normal: 35, low: 20 },
    sdnn: { excellent: 82, normal: 65, low: 38 },
    lfHfRatio: { min: 0.7, max: 2.5 },
    hfPower: { min: 120, max: 900 }
  },
  // Females 30-39
  {
    ageRange: '30-39',
    sex: 'female',
    rmssd: { excellent: 42, normal: 32, low: 18 },
    sdnn: { excellent: 75, normal: 60, low: 35 },
    lfHfRatio: { min: 0.5, max: 2.0 },
    hfPower: { min: 150, max: 1200 }
  },
  // Males 40-49
  {
    ageRange: '40-49',
    sex: 'male',
    rmssd: { excellent: 38, normal: 28, low: 16 },
    sdnn: { excellent: 70, normal: 55, low: 32 },
    lfHfRatio: { min: 0.7, max: 2.5 },
    hfPower: { min: 120, max: 900 }
  },
  // Females 40-49
  {
    ageRange: '40-49',
    sex: 'female',
    rmssd: { excellent: 35, normal: 26, low: 15 },
    sdnn: { excellent: 63, normal: 50, low: 30 },
    lfHfRatio: { min: 0.5, max: 2.0 },
    hfPower: { min: 150, max: 1200 }
  },
  // Males 50-59
  {
    ageRange: '50-59',
    sex: 'male',
    rmssd: { excellent: 30, normal: 22, low: 13 },
    sdnn: { excellent: 63, normal: 50, low: 28 },
    lfHfRatio: { min: 0.7, max: 2.5 },
    hfPower: { min: 120, max: 900 }
  },
  // Females 50-59
  {
    ageRange: '50-59',
    sex: 'female',
    rmssd: { excellent: 27, normal: 20, low: 12 },
    sdnn: { excellent: 57, normal: 45, low: 26 },
    lfHfRatio: { min: 0.5, max: 2.0 },
    hfPower: { min: 150, max: 1200 }
  },
  // Males 60+
  {
    ageRange: '60+',
    sex: 'male',
    rmssd: { excellent: 25, normal: 18, low: 10 },
    sdnn: { excellent: 52, normal: 40, low: 22 },
    lfHfRatio: { min: 0.7, max: 2.5 },
    hfPower: { min: 120, max: 900 }
  },
  // Females 60+
  {
    ageRange: '60+',
    sex: 'female',
    rmssd: { excellent: 22, normal: 16, low: 9 },
    sdnn: { excellent: 45, normal: 35, low: 20 },
    lfHfRatio: { min: 0.5, max: 2.0 },
    hfPower: { min: 150, max: 1200 }
  }
];

export function getAgeRange(age: number): string {
  if (age < 30) return '20-29';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  return '60+';
}

export function getHRVReferenceRange(age: number, sex: 'male' | 'female'): AgeSexSpecificThresholds | null {
  const ageRange = getAgeRange(age);
  return AGE_SEX_HRV_RANGES.find(range => range.ageRange === ageRange && range.sex === sex) || null;
}

export function calculatePercentile(value: number, excellent: number, normal: number, low: number): number {
  if (value >= excellent) return 90;
  if (value >= normal) return 50;
  if (value >= low) return 25;
  return 10;
}

export function interpretHRVMetric(
  metric: 'rmssd' | 'sdnn' | 'lfHfRatio' | 'hfPower',
  value: number,
  age: number,
  sex: 'male' | 'female'
): HRVPersonalizedInterpretation {
  const refRange = getHRVReferenceRange(age, sex);
  
  if (!refRange) {
    return {
      age,
      sex,
      metric,
      value,
      status: 'normal',
      note: 'Reference range not available',
      description: 'Unable to determine age/sex-specific interpretation',
      clinicalSignificance: 'Please consult a healthcare provider for interpretation'
    };
  }

  const ageRange = getAgeRange(age);
  
  switch (metric) {
    case 'rmssd':
      const rmssdPercentile = calculatePercentile(value, refRange.rmssd.excellent, refRange.rmssd.normal, refRange.rmssd.low);
      let rmssdStatus: 'excellent' | 'normal' | 'low' = 'normal';
      if (value >= refRange.rmssd.excellent) rmssdStatus = 'excellent';
      else if (value < refRange.rmssd.low) rmssdStatus = 'low';
      
      return {
        age,
        sex,
        metric: 'RMSSD',
        value,
        status: rmssdStatus,
        percentile: rmssdPercentile,
        note: `Your RMSSD = ${value} ms → ${rmssdPercentile}th percentile for ${sex}s age ${ageRange}`,
        description: 'RMSSD (Root Mean Square of Successive Differences) measures short-term heart rate variability, primarily reflecting parasympathetic nervous system activity.',
        clinicalSignificance: rmssdStatus === 'excellent' 
          ? 'Excellent parasympathetic activity, indicating good stress recovery and cardiac health'
          : rmssdStatus === 'low'
          ? 'Low parasympathetic activity may indicate stress, fatigue, or reduced cardiac autonomic function'
          : 'Normal parasympathetic activity for your age and sex'
      };

    case 'sdnn':
      const sdnnPercentile = calculatePercentile(value, refRange.sdnn.excellent, refRange.sdnn.normal, refRange.sdnn.low);
      let sdnnStatus: 'excellent' | 'normal' | 'low' = 'normal';
      if (value >= refRange.sdnn.excellent) sdnnStatus = 'excellent';
      else if (value < refRange.sdnn.low) sdnnStatus = 'low';
      
      return {
        age,
        sex,
        metric: 'SDNN',
        value,
        status: sdnnStatus,
        percentile: sdnnPercentile,
        note: `Your SDNN = ${value} ms → ${sdnnPercentile}th percentile for ${sex}s age ${ageRange}`,
        description: 'SDNN (Standard Deviation of Normal-to-Normal intervals) reflects overall heart rate variability and autonomic nervous system balance.',
        clinicalSignificance: sdnnStatus === 'excellent' 
          ? 'Excellent overall cardiac autonomic function and adaptability'
          : sdnnStatus === 'low'
          ? 'Reduced overall heart rate variability may indicate autonomic dysfunction or cardiovascular risk'
          : 'Normal overall heart rate variability for your age and sex'
      };

    case 'lfHfRatio':
      const isInRange = value >= refRange.lfHfRatio.min && value <= refRange.lfHfRatio.max;
      const isHighForSex = sex === 'female' && value > 2.0;
      
      return {
        age,
        sex,
        metric: 'LF/HF Ratio',
        value,
        status: isInRange && !isHighForSex ? 'normal' : 'abnormal',
        note: isHighForSex 
          ? `LF/HF = ${value.toFixed(2)} → Above normal for females (suggests sympathetic dominance)`
          : `LF/HF = ${value.toFixed(2)} → ${isInRange ? 'Normal' : 'Outside normal'} range for ${sex}s`,
        description: 'LF/HF Ratio compares low-frequency to high-frequency power, indicating the balance between sympathetic and parasympathetic nervous system activity.',
        clinicalSignificance: isInRange && !isHighForSex
          ? 'Balanced autonomic nervous system activity'
          : value > refRange.lfHfRatio.max
          ? 'Elevated ratio suggests sympathetic dominance, possibly indicating stress or cardiovascular strain'
          : 'Low ratio may indicate parasympathetic dominance or reduced sympathetic activity'
      };

    case 'hfPower':
      const isHfInRange = value >= refRange.hfPower.min && value <= refRange.hfPower.max;
      
      return {
        age,
        sex,
        metric: 'HF Power',
        value,
        status: isHfInRange ? 'normal' : value < refRange.hfPower.min ? 'low' : 'excellent',
        note: `HF Power = ${value.toFixed(0)} ms² → ${isHfInRange ? 'Normal' : value < refRange.hfPower.min ? 'Below' : 'Above'} range for ${sex}s`,
        description: 'HF Power (High-Frequency Power) represents parasympathetic nervous system activity and respiratory-related heart rate variations.',
        clinicalSignificance: isHfInRange
          ? 'Normal parasympathetic activity'
          : value < refRange.hfPower.min
          ? 'Reduced parasympathetic activity may indicate stress or autonomic dysfunction'
          : 'High parasympathetic activity indicates excellent stress recovery capacity'
      };

    default:
      return {
        age,
        sex,
        metric,
        value,
        status: 'normal',
        note: 'Metric not recognized',
        description: 'Unknown HRV metric',
        clinicalSignificance: 'Please consult a healthcare provider'
      };
  }
}

export function generateClinicalDecisionSupport(interpretations: HRVPersonalizedInterpretation[]): string[] {
  const recommendations: string[] = [];
  
  const femaleWithHighLfHf = interpretations.find(i => 
    i.sex === 'female' && i.metric === 'LF/HF Ratio' && i.value > 2.0
  );
  
  const maleWithLowRmssd = interpretations.find(i => 
    i.sex === 'male' && i.metric === 'RMSSD' && i.age < 40 && i.value < 20
  );
  
  const lowOverallHrv = interpretations.filter(i => 
    (i.metric === 'RMSSD' || i.metric === 'SDNN') && i.status === 'low'
  );
  
  if (femaleWithHighLfHf) {
    recommendations.push('🚨 Female with elevated LF/HF ratio detected - earlier screening for sympathetic dominance recommended');
  }
  
  if (maleWithLowRmssd) {
    recommendations.push('🚨 Young male with very low RMSSD - stronger red flag than for women of same age, consider cardiac evaluation');
  }
  
  if (lowOverallHrv.length >= 2) {
    recommendations.push('⚠️ Multiple low HRV metrics detected - recommend stress management and lifestyle modifications');
  }
  
  const excellentMetrics = interpretations.filter(i => i.status === 'excellent');
  if (excellentMetrics.length >= 2) {
    recommendations.push('✅ Excellent HRV profile - maintain current lifestyle and stress management practices');
  }
  
  return recommendations;
}