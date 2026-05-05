import { faker } from '@faker-js/faker';

// FDA Performance Thresholds
export const FDA_THRESHOLDS = {
  bloodPressure: {
    meanErrorThreshold: 5, // mmHg
    sdThreshold: 8, // mmHg
    minSubjects: 85
  },
  hba1c: {
    cvThreshold: 3, // %
    biasThreshold: 0.4, // % HbA1c
    sensitivityThreshold: 95, // % at 6.5% cutoff
    specificityThreshold: 95 // % at 6.5% cutoff
  },
  hemoglobin: {
    labBiasThreshold: 0.5, // g/dL
    pocBiasThreshold: 1.0, // g/dL
    totalErrorThreshold: 7, // %
    anemiaAgreementThreshold: 95 // %
  },
  cholesterol: {
    cvThreshold: 3, // %
    biasThreshold: 3, // %
    totalErrorThreshold: 8.9, // %
    concordanceThreshold: 90 // %
  }
} as const;

// Demographics and Diversity Parameters
const DEMOGRAPHICS = {
  ethnicities: ['Caucasian', 'African American', 'Hispanic/Latino', 'Asian', 'Native American', 'Pacific Islander', 'Mixed'],
  ethnicityWeights: [0.6, 0.13, 0.18, 0.06, 0.02, 0.005, 0.005],
  regions: ['North America', 'Europe', 'Asia', 'Africa', 'South America', 'Oceania'],
  skinTones: ['Type I', 'Type II', 'Type III', 'Type IV', 'Type V', 'Type VI'], // Fitzpatrick Scale
  chronicConditions: ['None', 'Diabetes', 'Hypertension', 'CKD', 'CAD', 'COPD', 'Anemia', 'Hyperlipidemia']
} as const;

export interface SyntheticPatientData {
  patientId: string;
  age: number;
  sex: 'Male' | 'Female';
  race: string;
  ethnicity: string;
  region: string;
  skinTone: string;
  bmi: number;
  comorbidities: string[];
  deviceReading: number | { systolic: number; diastolic: number };
  referenceValue: number | { systolic: number; diastolic: number };
  visitDate: string;
  sampleType: string;
  interferenceFlags: string[];
  measurementConditions: Record<string, any>;
}

export interface ValidationMetrics {
  bias: number;
  standardDeviation: number;
  correlationCoefficient: number;
  rSquared: number;
  slope: number;
  intercept: number;
  withinThresholdPercentage: number;
  sensitivity: number;
  specificity: number;
  limitOfAgreement: { upper: number; lower: number };
  demographicBreakdown: Record<string, ValidationMetrics>;
}

export interface FDAValidationReport {
  biomarker: string;
  totalSubjects: number;
  fdaCompliance: {
    meetsThresholds: boolean;
    performanceGrade: 'A' | 'B' | 'C' | 'F';
    complianceScore: number;
  };
  overallMetrics: ValidationMetrics;
  stratifiedMetrics: {
    byAge: Record<string, ValidationMetrics>;
    bySex: Record<string, ValidationMetrics>;
    byEthnicity: Record<string, ValidationMetrics>;
    bySkinTone: Record<string, ValidationMetrics>;
    byComorbidity: Record<string, ValidationMetrics>;
  };
  clinicalThresholds: {
    normal: ValidationMetrics;
    borderline: ValidationMetrics;
    pathological: ValidationMetrics;
  };
  rawData: SyntheticPatientData[];
}

class FDASyntheticDataGenerator {
  private generateDemographics(): Pick<SyntheticPatientData, 'age' | 'sex' | 'race' | 'ethnicity' | 'region' | 'skinTone' | 'bmi' | 'comorbidities'> {
    const ethnicityIndex = this.weightedChoice(DEMOGRAPHICS.ethnicityWeights);
    const ethnicity = DEMOGRAPHICS.ethnicities[ethnicityIndex];
    
    // Enhanced age distribution for comprehensive coverage
    let age: number;
    const ageGroup = Math.random();
    if (ageGroup < 0.2) {
      age = Math.floor(Math.random() * 10) + 18; // 18-27: Young adults
    } else if (ageGroup < 0.4) {
      age = Math.floor(Math.random() * 15) + 28; // 28-42: Adults
    } else if (ageGroup < 0.7) {
      age = Math.floor(Math.random() * 20) + 43; // 43-62: Middle-aged
    } else {
      age = Math.floor(Math.random() * 18) + 63; // 63-80: Elderly
    }
    
    // Ensure balanced sex distribution
    const sex = Math.random() < 0.52 ? 'Female' : 'Male'; // Slight female bias for realism
    
    // Enhanced regional distribution
    const regionWeights = [0.35, 0.25, 0.2, 0.08, 0.07, 0.05]; // More realistic global distribution
    const regionIndex = this.weightedChoice(regionWeights);
    const region = DEMOGRAPHICS.regions[regionIndex];
    
    // Skin tone distribution aligned with ethnicity
    let skinTone: string;
    if (ethnicity.includes('African') || ethnicity.includes('Pacific')) {
      skinTone = faker.helpers.arrayElement(['Type IV', 'Type V', 'Type VI']);
    } else if (ethnicity.includes('Asian') || ethnicity.includes('Hispanic')) {
      skinTone = faker.helpers.arrayElement(['Type II', 'Type III', 'Type IV']);
    } else {
      skinTone = faker.helpers.arrayElement(['Type I', 'Type II', 'Type III']);
    }
    
    // Age-adjusted BMI distribution
    let baseBMI = faker.number.float({ min: 16, max: 45, fractionDigits: 1 });
    if (age > 40) baseBMI += faker.number.float({ min: 0, max: 5 }); // Age-related weight gain
    
    // Enhanced comorbidity selection based on demographics
    let availableConditions = DEMOGRAPHICS.chronicConditions.slice(1);
    const comorbidityCount = Math.random() < 0.3 ? 0 : 
                           Math.random() < 0.7 ? 1 : 
                           Math.random() < 0.9 ? 2 : 3;
    
    // Age-based comorbidity probability
    if (age > 60) {
      availableConditions = ['Diabetes', 'Hypertension', 'CAD', 'CKD', 'Anemia']; // Higher prevalence in elderly
    } else if (age < 30) {
      availableConditions = ['Anemia', 'Hyperlipidemia']; // Lower comorbidity in young adults
    }
    
    return {
      age,
      sex,
      race: ethnicity,
      ethnicity,
      region,
      skinTone,
      bmi: Number(baseBMI.toFixed(1)),
      comorbidities: faker.helpers.arrayElements(availableConditions, { min: 0, max: comorbidityCount })
    };
  }

  private weightedChoice(weights: readonly number[]): number {
    const random = Math.random();
    let cumulative = 0;
    for (let i = 0; i < weights.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) return i;
    }
    return weights.length - 1;
  }

  private addMeasurementNoise(value: number, errorPercent: number): number {
    const noise = (Math.random() - 0.5) * 2 * errorPercent * value / 100;
    return value + noise;
  }

  private addMeasurementBias(value: number, bias: number): number {
    return value + bias;
  }

  // Blood Pressure Generation (ISO 81060-2 compliant)
  generateBloodPressureData(count: number = 500): SyntheticPatientData[] {
    const patients: SyntheticPatientData[] = [];
    
    for (let i = 0; i < count; i++) {
      const demographics = this.generateDemographics();
      
      // Generate reference BP based on age and comorbidities
      let baseSystolic = 90 + Math.random() * 110; // 90-200 mmHg
      let baseDiastolic = 60 + Math.random() * 60;  // 60-120 mmHg
      
      // Adjust for age and conditions
      if (demographics.age > 60) {
        baseSystolic += 10 + Math.random() * 20;
      }
      if (demographics.comorbidities.includes('Hypertension')) {
        baseSystolic += 20 + Math.random() * 30;
        baseDiastolic += 10 + Math.random() * 15;
      }
      
      const referenceValue = {
        systolic: Math.round(baseSystolic),
        diastolic: Math.round(baseDiastolic)
      };
      
      // Add device error within FDA limits (±5 mmHg mean, ±8 mmHg SD)
      const systolicError = faker.number.float({ min: -8, max: 8 });
      const diastolicError = faker.number.float({ min: -8, max: 8 });
      
      const deviceReading = {
        systolic: Math.round(referenceValue.systolic + systolicError),
        diastolic: Math.round(referenceValue.diastolic + diastolicError)
      };
      
      // Interference flags
      const interferenceFlags: string[] = [];
      if (Math.random() < 0.05) interferenceFlags.push('arrhythmia');
      if (Math.random() < 0.1) interferenceFlags.push('motion_artifact');
      if (Math.random() < 0.05) interferenceFlags.push('incorrect_cuff_size');
      
      patients.push({
        patientId: `BP-${String(i + 1).padStart(4, '0')}`,
        ...demographics,
        deviceReading,
        referenceValue,
        visitDate: faker.date.recent({ days: 365 }).toISOString(),
        sampleType: 'cuffless_optical',
        interferenceFlags,
        measurementConditions: {
          temperature: faker.number.float({ min: 18, max: 25 }),
          humidity: faker.number.float({ min: 30, max: 70 }),
          lightingCondition: faker.helpers.arrayElement(['optimal', 'suboptimal', 'poor'])
        }
      });
    }
    
    return patients;
  }

  // HbA1c Generation (NGSP compliant)
  generateHbA1cData(count: number = 1000): SyntheticPatientData[] {
    const patients: SyntheticPatientData[] = [];
    
    for (let i = 0; i < count; i++) {
      const demographics = this.generateDemographics();
      
      // Generate reference HbA1c across diagnostic thresholds
      let baseHbA1c: number;
      const rand = Math.random();
      if (rand < 0.33) {
        baseHbA1c = 4.5 + Math.random() * 1.2; // Normal: 4.5-5.7%
      } else if (rand < 0.66) {
        baseHbA1c = 5.7 + Math.random() * 0.8; // Prediabetes: 5.7-6.5%
      } else {
        baseHbA1c = 6.5 + Math.random() * 6.5; // Diabetes: 6.5-13%
      }
      
      // Adjust for demographics and conditions
      if (demographics.comorbidities.includes('Diabetes')) {
        baseHbA1c = Math.max(baseHbA1c, 6.5 + Math.random() * 5);
      }
      
      const referenceValue = Number(baseHbA1c.toFixed(1));
      
      // Add device error within FDA limits (CV ≤3%, bias ≤0.4%)
      const cvError = faker.number.float({ min: -0.03, max: 0.03 }) * referenceValue;
      const bias = faker.number.float({ min: -0.4, max: 0.4 });
      const deviceReading = Number((referenceValue + cvError + bias).toFixed(1));
      
      // Interference flags
      const interferenceFlags: string[] = [];
      if (Math.random() < 0.1 && demographics.comorbidities.includes('Anemia')) {
        interferenceFlags.push('anemia_interference');
      }
      if (Math.random() < 0.05) interferenceFlags.push('hemoglobin_variant');
      if (Math.random() < 0.05) interferenceFlags.push('hemolysis');
      if (Math.random() < 0.03) interferenceFlags.push('lipemia');
      
      patients.push({
        patientId: `HBA1C-${String(i + 1).padStart(4, '0')}`,
        ...demographics,
        deviceReading,
        referenceValue,
        visitDate: faker.date.recent({ days: 365 }).toISOString(),
        sampleType: faker.helpers.arrayElement(['venous', 'capillary']),
        interferenceFlags,
        measurementConditions: {
          fastingStatus: faker.helpers.arrayElement(['fasting', 'non_fasting']),
          sampleStorage: faker.helpers.arrayElement(['fresh', 'refrigerated_24h', 'frozen'])
        }
      });
    }
    
    return patients;
  }

  // Hemoglobin Generation (CLSI EP9-A3 compliant)
  generateHemoglobinData(count: number = 800): SyntheticPatientData[] {
    const patients: SyntheticPatientData[] = [];
    
    for (let i = 0; i < count; i++) {
      const demographics = this.generateDemographics();
      
      // Generate reference Hb with emphasis on anemia detection
      let baseHb: number;
      const rand = Math.random();
      const anemiaThreshold = demographics.sex === 'Female' ? 12 : 13;
      
      if (rand < 0.3) {
        baseHb = 6 + Math.random() * (anemiaThreshold - 6); // Anemic range
      } else {
        baseHb = anemiaThreshold + Math.random() * (18 - anemiaThreshold); // Normal/high
      }
      
      // Adjust for conditions
      if (demographics.comorbidities.includes('Anemia')) {
        baseHb = Math.min(baseHb, anemiaThreshold - 1);
      }
      
      const referenceValue = Number(baseHb.toFixed(1));
      
      // Add device error within FDA limits (±1.0 g/dL for POC)
      const bias = faker.number.float({ min: -1.0, max: 1.0 });
      const deviceReading = Number((referenceValue + bias).toFixed(1));
      
      // Interference flags
      const interferenceFlags: string[] = [];
      if (Math.random() < 0.05) interferenceFlags.push('dehydration');
      if (Math.random() < 0.03) interferenceFlags.push('high_wbc');
      if (Math.random() < 0.05) interferenceFlags.push('lipemia');
      
      patients.push({
        patientId: `HB-${String(i + 1).padStart(4, '0')}`,
        ...demographics,
        deviceReading,
        referenceValue,
        visitDate: faker.date.recent({ days: 365 }).toISOString(),
        sampleType: faker.helpers.arrayElement(['venous', 'capillary']),
        interferenceFlags,
        measurementConditions: {
          hydrationStatus: faker.helpers.arrayElement(['normal', 'dehydrated', 'overhydrated']),
          altitudeEffect: faker.helpers.arrayElement(['sea_level', 'moderate_altitude', 'high_altitude'])
        }
      });
    }
    
    return patients;
  }

  // Cholesterol Generation (NCEP compliant)
  generateCholesterolData(count: number = 1200): SyntheticPatientData[] {
    const patients: SyntheticPatientData[] = [];
    
    for (let i = 0; i < count; i++) {
      const demographics = this.generateDemographics();
      
      // Generate reference total cholesterol
      let baseCholesterol = 120 + Math.random() * 180; // 120-300 mg/dL
      
      // Adjust for age and conditions
      if (demographics.age > 50) {
        baseCholesterol += 20 + Math.random() * 40;
      }
      if (demographics.comorbidities.includes('Hyperlipidemia')) {
        baseCholesterol = Math.max(baseCholesterol, 200 + Math.random() * 100);
      }
      
      const referenceValue = Math.round(baseCholesterol);
      
      // Add device error within FDA limits (CV ≤3%, total error ≤8.9%)
      const cvError = faker.number.float({ min: -0.03, max: 0.03 }) * referenceValue;
      const bias = faker.number.float({ min: -0.03, max: 0.03 }) * referenceValue;
      const deviceReading = Math.round(referenceValue + cvError + bias);
      
      // Interference flags
      const interferenceFlags: string[] = [];
      if (Math.random() < 0.05) interferenceFlags.push('hemolysis');
      if (Math.random() < 0.3) interferenceFlags.push('non_fasting');
      if (Math.random() < 0.02) interferenceFlags.push('lipemia');
      
      patients.push({
        patientId: `CHOL-${String(i + 1).padStart(4, '0')}`,
        ...demographics,
        deviceReading,
        referenceValue,
        visitDate: faker.date.recent({ days: 365 }).toISOString(),
        sampleType: faker.helpers.arrayElement(['venous', 'capillary']),
        interferenceFlags,
        measurementConditions: {
          fastingStatus: faker.helpers.arrayElement(['fasting_12h', 'fasting_8h', 'non_fasting']),
          timeOfDay: faker.helpers.arrayElement(['morning', 'afternoon', 'evening'])
        }
      });
    }
    
    return patients;
  }

  // Generate complete FDA validation dataset with 20,000+ samples
  generateComprehensiveDataset(): Record<string, SyntheticPatientData[]> {
    return {
      bloodPressure: this.generateBloodPressureData(5000),
      hba1c: this.generateHbA1cData(6000),
      hemoglobin: this.generateHemoglobinData(4500),
      cholesterol: this.generateCholesterolData(5500)
    };
  }

  // Generate large-scale training dataset for ML fine-tuning
  generateMLTrainingDataset(): Record<string, SyntheticPatientData[]> {
    return {
      bloodPressure: this.generateBloodPressureData(8000),
      hba1c: this.generateHbA1cData(10000),
      hemoglobin: this.generateHemoglobinData(7000),
      cholesterol: this.generateCholesterolData(9000)
    };
  }
}

export const fdaSyntheticDataGenerator = new FDASyntheticDataGenerator();