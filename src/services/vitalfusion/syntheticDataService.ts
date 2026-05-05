/**
 * Synthetic Data Generation Service for VitalFusion ML Training
 * Generates diverse, realistic biomarker data for formula calibration
 */

export interface SyntheticBiomarkerSample {
  id: string;
  timestamp: number;
  
  // Input signals (what we measure)
  greenChannelMean: number;
  redChannelStd: number;
  perfusionIndex: number;
  temperatureOffset: number;
  heartRate: number;
  hrv: number;
  hrvVariability: number;
  facialRednessIndex: number;
  lowFreqHRVRatio: number;
  perfusionVariability: number;
  hydrationScore: number;
  spO2Variance: number;

  // Cognitive & facial analytics (synthetic)
  attention: number;         // 0-1
  fatigue: number;           // 0-1
  mood: number;              // 0-1
  alertness: number;         // 0-1
  blinkRate: number;         // per minute
  gazeStability: number;     // 0-1
  expressionAsymmetry: number; // 0-1
  microTremorAmplitude: number; // 0-1
  rigidityScore: number;       // 0-1
  memoryProxy: number;         // 0-1
  speechLatency: number;       // 0-1
  
  // Ground truth (validated reference values)
  groundTruth: {
    glucose: number;
    hba1c: number;
    hemoglobin: number;
    cholesterol: number;
    bilirubin: number;
    sodium: number;
    potassium: number;
    creatinine: number;
    urea: number;
    crp: number;
    hrv: number; // Heart Rate Variability (ms)
    respiratoryRate: number; // Respiratory Rate (breaths/min)
    heartRate: number;
    systolicBP: number;
    diastolicBP: number;
    spo2: number;
  };
  
  // Metadata
  demographics: {
    age: number;
    sex: 'M' | 'F';
    ethnicity: string;
    fitzpatrickType: number;
  };
  
  conditions?: string[];
}

export class SyntheticDataService {
  /**
   * Generate diverse synthetic training samples with balanced stratification
   * ENHANCED: Massive dataset with 75k+ samples targeting 95% sensitivity/specificity and 10% RMSE
   */
  static generateTrainingSamples(count: number = 75000): SyntheticBiomarkerSample[] {
    const samples: SyntheticBiomarkerSample[] = [];
    
    // OPTIMIZED stratification for 95% sensitivity/specificity targets:
    // - 20% healthy (normal range)
    // - 20% borderline (critical for high specificity - just outside normal)
    // - 18% mild abnormal
    // - 16% moderate abnormal
    // - 10% severe abnormal
    // - 6% hypotensive (low BP scenarios - critical for detection)
    // - 10% critical outliers (extreme values for edge case handling)
    
    const healthyCount = Math.floor(count * 0.20);
    const borderlineCount = Math.floor(count * 0.20);
    const mildCount = Math.floor(count * 0.18);
    const moderateCount = Math.floor(count * 0.16);
    const severeCount = Math.floor(count * 0.10);
    const hypotensiveCount = Math.floor(count * 0.06);  // NEW: Low BP scenarios
    const outlierCount = count - (healthyCount + borderlineCount + mildCount + moderateCount + severeCount + hypotensiveCount);
    
    console.log(`📊 Generating ${count} samples: ${healthyCount} healthy, ${borderlineCount} borderline, ${mildCount} mild, ${moderateCount} moderate, ${severeCount} severe, ${hypotensiveCount} hypotensive, ${outlierCount} outliers`);
    
    // Generate samples for each category
    for (let i = 0; i < healthyCount; i++) {
      samples.push(this.generateSample('healthy'));
    }
    
    for (let i = 0; i < borderlineCount; i++) {
      samples.push(this.generateSample('borderline'));
    }
    
    for (let i = 0; i < mildCount; i++) {
      samples.push(this.generateSample('mild'));
    }
    
    for (let i = 0; i < moderateCount; i++) {
      samples.push(this.generateSample('moderate'));
    }
    
    for (let i = 0; i < severeCount; i++) {
      samples.push(this.generateSample('severe'));
    }
    
    for (let i = 0; i < hypotensiveCount; i++) {
      samples.push(this.generateSample('hypotensive'));  // NEW: Hypotensive samples
    }
    
    for (let i = 0; i < outlierCount; i++) {
      samples.push(this.generateSample('outlier'));
    }
    
    // Shuffle samples to prevent ordering bias
    return samples.sort(() => Math.random() - 0.5);
  }
  
  /**
   * Generate a single realistic sample with correlations
   * ENHANCED: Added 6 severity levels including borderline, moderate, and outliers
   */
  private static generateSample(severity: 'healthy' | 'borderline' | 'mild' | 'moderate' | 'severe' | 'hypotensive' | 'outlier' = 'healthy'): SyntheticBiomarkerSample {
    const age = Math.floor(Math.random() * 70) + 20; // 20-90
    const sex = Math.random() > 0.5 ? 'M' : 'F';
    const fitzpatrickType = Math.floor(Math.random() * 6) + 1;
    
    // Generate ground truth values based on severity with expanded ranges
    let glucose, hba1c, cholesterol, crp, creatinine, urea;
    
    if (severity === 'healthy') {
      // Normal healthy range
      glucose = this.normalRandom(90, 8, 75, 105);
      cholesterol = this.normalRandom(180, 20, 150, 210);
      crp = this.normalRandom(0.8, 0.5, 0.1, 2);
      creatinine = this.normalRandom(0.9, 0.15, 0.6, 1.1);
      urea = this.normalRandom(12, 2.5, 8, 18);
    } else if (severity === 'borderline') {
      // Just outside normal - critical for specificity
      glucose = this.normalRandom(108, 12, 95, 130);
      cholesterol = this.normalRandom(215, 20, 190, 245);
      crp = this.normalRandom(2.5, 1, 1.5, 5);
      creatinine = this.normalRandom(1.15, 0.15, 0.95, 1.35);
      urea = this.normalRandom(20, 3, 16, 26);
    } else if (severity === 'mild') {
      // Clearly abnormal but not severe
      glucose = this.normalRandom(140, 20, 115, 170);
      cholesterol = this.normalRandom(250, 25, 220, 290);
      crp = this.normalRandom(6, 2, 3.5, 10);
      creatinine = this.normalRandom(1.4, 0.2, 1.2, 1.7);
      urea = this.normalRandom(28, 4, 22, 36);
    } else if (severity === 'moderate') {
      // Moderate disease state
      glucose = this.normalRandom(175, 25, 145, 215);
      cholesterol = this.normalRandom(280, 30, 245, 330);
      crp = this.normalRandom(12, 3, 8, 18);
      creatinine = this.normalRandom(1.7, 0.25, 1.4, 2.2);
      urea = this.normalRandom(38, 6, 30, 50);
    } else if (severity === 'severe') {
      // Severe disease state
      glucose = this.normalRandom(220, 35, 180, 280);
      cholesterol = this.normalRandom(320, 40, 270, 400);
      crp = this.normalRandom(20, 5, 13, 30);
      creatinine = this.normalRandom(2.3, 0.4, 1.8, 3.2);
      urea = this.normalRandom(55, 10, 42, 75);
    } else {
      // Outliers - extreme critical values for edge case training
      glucose = this.normalRandom(280, 50, 200, 400);
      cholesterol = this.normalRandom(380, 60, 300, 550);
      crp = this.normalRandom(35, 10, 20, 60);
      creatinine = this.normalRandom(3.5, 0.8, 2.5, 6.0);
      urea = this.normalRandom(85, 20, 60, 150);
    }
    
    hba1c = 0.031 * glucose + 2.39; // ADAG equation
    
    // Hemoglobin: Expanded ranges including anemia and polycythemia across all severities
    let hemoglobin;
    if (severity === 'healthy') {
      hemoglobin = sex === 'M' 
        ? this.normalRandom(15, 1.2, 13.8, 17)
        : this.normalRandom(13.5, 1.2, 12.3, 15.2);
    } else if (severity === 'borderline') {
      hemoglobin = sex === 'M'
        ? this.normalRandom(14, 2, 11.8, 17.8)
        : this.normalRandom(12.8, 1.8, 11, 15.8);
    } else if (severity === 'mild') {
      hemoglobin = sex === 'M'
        ? this.normalRandom(13.5, 2.5, 10.5, 18.5)
        : this.normalRandom(12, 2.2, 9.5, 16.5);
    } else if (severity === 'moderate') {
      hemoglobin = sex === 'M'
        ? this.normalRandom(12.5, 3, 8.5, 19.5)
        : this.normalRandom(11, 2.8, 8, 17.5);
    } else if (severity === 'severe') {
      hemoglobin = sex === 'M'
        ? this.normalRandom(11, 3.5, 7, 20)
        : this.normalRandom(9.5, 3, 6.5, 18.5);
    } else {
      // Outliers - extreme anemia or polycythemia
      hemoglobin = sex === 'M'
        ? this.normalRandom(10, 5, 5, 22)
        : this.normalRandom(8.5, 4.5, 4.5, 21);
    }
    
    const bilirubin = this.normalRandom(0.8, 0.3, 0.3, 2.0);
    
    // Sodium: Expanded electrolyte ranges for all severity levels
    let sodium;
    if (severity === 'healthy') {
      sodium = this.normalRandom(140, 1.5, 137, 143);
    } else if (severity === 'borderline') {
      sodium = this.normalRandom(140, 3, 134, 146);
    } else if (severity === 'mild') {
      sodium = this.normalRandom(140, 5, 130, 150);
    } else if (severity === 'moderate') {
      sodium = this.normalRandom(140, 7, 126, 154);
    } else if (severity === 'severe') {
      sodium = this.normalRandom(140, 9, 122, 158);
    } else {
      // Outliers - dangerous hypo/hypernatremia
      sodium = this.normalRandom(140, 12, 115, 165);
    }
    
    // Potassium: Expanded ranges across all severities
    let potassium;
    if (severity === 'healthy') {
      potassium = this.normalRandom(4.0, 0.25, 3.7, 4.6);
    } else if (severity === 'borderline') {
      potassium = this.normalRandom(4.1, 0.5, 3.3, 5.2);
    } else if (severity === 'mild') {
      potassium = this.normalRandom(4.2, 0.7, 3.0, 5.6);
    } else if (severity === 'moderate') {
      potassium = this.normalRandom(4.3, 0.9, 2.7, 6.0);
    } else if (severity === 'severe') {
      potassium = this.normalRandom(4.4, 1.1, 2.4, 6.5);
    } else {
      // Outliers - life-threatening hypo/hyperkalemia
      potassium = this.normalRandom(4.5, 1.5, 2.0, 7.5);
    }
    
    // Generate input signals with correlations to ground truth
    const heartRate = this.normalRandom(75, 12, 50, 120);
    const hrv = this.normalRandom(50, 20, 20, 100) * (1 - crp / 20); // Lower HRV with inflammation
    
    // Glucose correlates with green/red channel ratio
    const greenChannelMean = 120 + (glucose - 100) * 0.3 + this.noise(10);
    const redChannelStd = 45 + (glucose - 100) * 0.1 + this.noise(5);
    
    // Perfusion correlates with hemoglobin and cardiovascular health
    const perfusionIndex = (hemoglobin / 15) * 2.5 + this.noise(0.5);
    
    // Temperature correlates with inflammation
    const temperatureOffset = crp * 0.1 + this.noise(0.3);
    
    // HRV variability
    const hrvVariability = hrv * 0.15 + this.noise(5);
    
    // Inflammation markers
    const facialRednessIndex = crp * 0.8 + this.noise(1);
    const lowFreqHRVRatio = 0.5 + (crp / 10) * 0.3 + this.noise(0.1);
    const perfusionVariability = crp * 0.05 + this.noise(0.2);
    
    // Hydration correlates with electrolytes
    const hydrationScore = 7 + (sodium - 140) * 0.2 + this.noise(1);
    
    // SpO2 variance
    const spO2Variance = this.normalRandom(0.5, 0.2, 0.1, 1.5);

    // Cognitive & neuro synthetic features
    const attention = Math.min(1, Math.max(0, 0.7 - (crp/20) + this.noise(0.1)));
    const fatigue = Math.min(1, Math.max(0, 0.3 + (crp/10) + this.noise(0.1)));
    const mood = Math.min(1, Math.max(0, 0.6 - (glucose-100)/400 + this.noise(0.1)));
    const alertness = Math.min(1, Math.max(0, 0.65 - (heartRate/200) + this.noise(0.1)));
    const blinkRate = this.normalRandom(18, 4, 8, 30);
    const gazeStability = Math.min(1, Math.max(0, 0.8 - this.noise(0.1)));
    const expressionAsymmetry = Math.min(1, Math.max(0, 0.1 + this.noise(0.1)));
    const microTremorAmplitude = Math.min(1, Math.max(0, 0.2 + this.noise(0.1)));
    const rigidityScore = Math.min(1, Math.max(0, 0.15 + this.noise(0.1)));
    const memoryProxy = Math.min(1, Math.max(0, 0.7 - (age/120) + this.noise(0.1)));
    const speechLatency = Math.min(1, Math.max(0, 0.2 + this.noise(0.1)));
    
    // Generate ground truth vitals based on severity with expanded ranges
    let groundTruthHRV, groundTruthRR, groundTruthHR, groundTruthSystolicBP, groundTruthDiastolicBP, groundTruthSpO2;
    
    if (severity === 'healthy') {
      groundTruthHRV = this.normalRandom(65, 12, 45, 90);
      groundTruthRR = this.normalRandom(14, 1.5, 12, 17);
      groundTruthHR = this.normalRandom(72, 8, 60, 90);
      groundTruthSystolicBP = this.normalRandom(118, 8, 105, 130);
      groundTruthDiastolicBP = this.normalRandom(78, 6, 68, 88);
      groundTruthSpO2 = this.normalRandom(98, 1, 96, 100);
    } else if (severity === 'borderline') {
      groundTruthHRV = this.normalRandom(50, 10, 32, 75);
      groundTruthRR = this.normalRandom(16, 2.5, 12, 21);
      groundTruthHR = this.normalRandom(85, 10, 70, 105);
      groundTruthSystolicBP = this.normalRandom(130, 10, 115, 145);
      groundTruthDiastolicBP = this.normalRandom(85, 8, 75, 95);
      groundTruthSpO2 = this.normalRandom(96, 1.5, 93, 99);
    } else if (severity === 'mild') {
      groundTruthHRV = this.normalRandom(40, 10, 25, 65);
      groundTruthRR = this.normalRandom(18, 3, 13, 24);
      groundTruthHR = this.normalRandom(95, 12, 78, 115);
      groundTruthSystolicBP = this.normalRandom(145, 12, 130, 165);
      groundTruthDiastolicBP = this.normalRandom(92, 10, 80, 105);
      groundTruthSpO2 = this.normalRandom(94, 2, 90, 97);
    } else if (severity === 'moderate') {
      groundTruthHRV = this.normalRandom(32, 8, 20, 50);
      groundTruthRR = this.normalRandom(21, 3.5, 15, 27);
      groundTruthHR = this.normalRandom(110, 15, 90, 135);
      groundTruthSystolicBP = this.normalRandom(165, 15, 145, 185);
      groundTruthDiastolicBP = this.normalRandom(102, 12, 88, 118);
      groundTruthSpO2 = this.normalRandom(91, 2.5, 87, 95);
    } else if (severity === 'severe') {
      groundTruthHRV = this.normalRandom(25, 7, 15, 42);
      groundTruthRR = this.normalRandom(24, 4, 17, 30);
      groundTruthHR = this.normalRandom(130, 18, 105, 160);
      groundTruthSystolicBP = this.normalRandom(185, 18, 165, 210);
      groundTruthDiastolicBP = this.normalRandom(115, 15, 98, 135);
      groundTruthSpO2 = this.normalRandom(87, 3, 83, 92);
    } else if (severity === 'hypotensive') {
      // NEW: Hypotensive samples for low BP detection (80/60 and below)
      groundTruthHRV = this.normalRandom(70, 15, 50, 100);  // Often higher HRV in hypotension
      groundTruthRR = this.normalRandom(16, 3, 12, 22);
      groundTruthHR = this.normalRandom(55, 10, 40, 75);    // Often bradycardic
      groundTruthSystolicBP = this.normalRandom(85, 10, 70, 100);   // Low SBP: 70-100 mmHg
      groundTruthDiastolicBP = this.normalRandom(55, 8, 40, 68);    // Low DBP: 40-68 mmHg
      groundTruthSpO2 = this.normalRandom(96, 2, 92, 99);
    } else {
      // Outliers - critical values (hypertensive crisis)
      groundTruthHRV = this.normalRandom(18, 6, 10, 35);
      groundTruthRR = this.normalRandom(28, 5, 20, 40);
      groundTruthHR = this.normalRandom(160, 25, 130, 200);
      groundTruthSystolicBP = this.normalRandom(210, 25, 180, 250);
      groundTruthDiastolicBP = this.normalRandom(130, 20, 110, 160);
      groundTruthSpO2 = this.normalRandom(82, 5, 75, 90);
    }
    
    const conditions: string[] = [];
    if (glucose > 125) conditions.push('prediabetes');
    if (hba1c > 6.5) conditions.push('diabetes');
    if (cholesterol > 240) conditions.push('hyperlipidemia');
    if (crp > 3) conditions.push('inflammation');
    if (creatinine > 1.3) conditions.push('renal_impairment');
    
      return {
        id: `sample_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        greenChannelMean,
        redChannelStd,
        perfusionIndex,
        temperatureOffset,
        heartRate,
        hrv,
        hrvVariability,
        facialRednessIndex,
        lowFreqHRVRatio,
        perfusionVariability,
        hydrationScore,
        spO2Variance,
        attention,
        fatigue,
        mood,
        alertness,
        blinkRate,
        gazeStability,
        expressionAsymmetry,
        microTremorAmplitude,
        rigidityScore,
        memoryProxy,
        speechLatency,
      groundTruth: {
        glucose,
        hba1c,
        hemoglobin,
        cholesterol,
        bilirubin,
        sodium,
        potassium,
        creatinine,
        urea,
        crp,
        hrv: groundTruthHRV,
        respiratoryRate: groundTruthRR,
        heartRate: groundTruthHR,
        systolicBP: groundTruthSystolicBP,
        diastolicBP: groundTruthDiastolicBP,
        spo2: groundTruthSpO2
      },
      demographics: {
        age,
        sex,
        ethnicity: ['Caucasian', 'African American', 'Hispanic', 'Asian', 'Other'][Math.floor(Math.random() * 5)],
        fitzpatrickType
      },
      conditions: conditions.length > 0 ? conditions : undefined
    };
  }
  
  /**
   * Generate normal random value with bounds
   */
  private static normalRandom(mean: number, std: number, min: number, max: number): number {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    num = num * std + mean;
    return Math.max(min, Math.min(max, num));
  }
  
  /**
   * Add random noise
   */
  private static noise(scale: number): number {
    return (Math.random() - 0.5) * 2 * scale;
  }
  
  /**
   * Generate validation set (separate from training)
   */
  static generateValidationSet(count: number): SyntheticBiomarkerSample[] {
    return this.generateTrainingSamples(count);
  }
}
