/**
 * Layer 6: Demographic Modeling
 * Ticket 6.1: Demographic Feature Integration
 */

export interface DemographicProfile {
  age: number; // years
  bmi: number;
  ethnicity: EthnicityCluster;
  gender: 'M' | 'F' | 'Other';
  perfusionIndex: number; // 0-1, cardiovascular efficiency
  fitzpatrickType: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
}

export type EthnicityCluster = 
  | 'caucasian'
  | 'african'
  | 'asian'
  | 'hispanic'
  | 'middle_eastern'
  | 'south_asian'
  | 'mixed'
  | 'other';

/**
 * Demographic Correction Factors
 */
export interface DemographicCorrections {
  ageCorrection: number;
  bmiCorrection: number;
  ethnicityCorrection: number;
  genderCorrection: number;
  perfusionCorrection: number;
  fitzpatrickCorrection: number;
  totalCorrection: number;
}

/**
 * Biomarker-specific demographic adjustments
 */
interface BiomarkerDemographicWeights {
  age: number;
  bmi: number;
  ethnicity: number;
  gender: number;
  perfusion: number;
  fitzpatrick: number;
}

/**
 * Demographic Modeling Engine
 */
export class DemographicModelingEngine {
  private weights: Map<string, BiomarkerDemographicWeights>;
  
  constructor() {
    this.weights = new Map();
    this.initializeWeights();
  }
  
  /**
   * Apply demographic corrections to biomarker prediction
   */
  applyDemographicCorrections(
    biomarker: string,
    rawValue: number,
    demographics: DemographicProfile
  ): { correctedValue: number; corrections: DemographicCorrections } {
    const weights = this.weights.get(biomarker) || this.getDefaultWeights();
    
    // Calculate individual corrections
    const ageCorrection = this.calculateAgeCorrection(
      demographics.age,
      biomarker,
      weights.age
    );
    
    const bmiCorrection = this.calculateBMICorrection(
      demographics.bmi,
      biomarker,
      weights.bmi
    );
    
    const ethnicityCorrection = this.calculateEthnicityCorrection(
      demographics.ethnicity,
      biomarker,
      weights.ethnicity
    );
    
    const genderCorrection = this.calculateGenderCorrection(
      demographics.gender,
      biomarker,
      weights.gender
    );
    
    const perfusionCorrection = this.calculatePerfusionCorrection(
      demographics.perfusionIndex,
      biomarker,
      weights.perfusion
    );
    
    const fitzpatrickCorrection = this.calculateFitzpatrickCorrection(
      demographics.fitzpatrickType,
      biomarker,
      weights.fitzpatrick
    );
    
    // Total correction
    const totalCorrection = 
      ageCorrection +
      bmiCorrection +
      ethnicityCorrection +
      genderCorrection +
      perfusionCorrection +
      fitzpatrickCorrection;
    
    const correctedValue = rawValue + totalCorrection;
    
    return {
      correctedValue,
      corrections: {
        ageCorrection,
        bmiCorrection,
        ethnicityCorrection,
        genderCorrection,
        perfusionCorrection,
        fitzpatrickCorrection,
        totalCorrection
      }
    };
  }
  
  /**
   * Age-based correction
   * Accounts for age-related physiological changes
   */
  private calculateAgeCorrection(
    age: number,
    biomarker: string,
    weight: number
  ): number {
    // Reference age: 40 years
    const referenceAge = 40;
    const ageDelta = age - referenceAge;
    
    // Biomarker-specific age curves
    const ageCurves: Record<string, (delta: number) => number> = {
      heartRate: (d) => -0.1 * d, // Decreases with age
      hrv: (d) => -0.5 * d, // Decreases significantly with age
      systolicBP: (d) => 0.5 * d, // Increases with age
      diastolicBP: (d) => 0.2 * d, // Increases slightly with age
      hemoglobin: (d) => d > 0 ? -0.05 * d : 0, // Slight decrease in elderly
      hba1c: (d) => 0.02 * d, // Increases with age
      glucose: (d) => 0.1 * d, // Increases with age
      totalCholesterol: (d) => 0.3 * d, // Increases with age
      creatinine: (d) => 0.01 * d, // Increases with age
      crp: (d) => 0.05 * Math.abs(d) // Inflammation increases with age
    };
    
    const curve = ageCurves[biomarker] || ((d) => 0);
    return weight * curve(ageDelta);
  }
  
  /**
   * BMI-based correction
   * Accounts for body composition effects
   */
  private calculateBMICorrection(
    bmi: number,
    biomarker: string,
    weight: number
  ): number {
    // Reference BMI: 22 (healthy range midpoint)
    const referenceBMI = 22;
    const bmiDelta = bmi - referenceBMI;
    
    // Biomarker-specific BMI effects
    const bmiCurves: Record<string, (delta: number) => number> = {
      heartRate: (d) => d > 0 ? 0.2 * d : 0, // Increases with obesity
      systolicBP: (d) => d > 0 ? 0.8 * d : -0.3 * d, // Increases with obesity
      diastolicBP: (d) => d > 0 ? 0.5 * d : -0.2 * d,
      spO2: (d) => d > 5 ? -0.1 * (d - 5) : 0, // Decreases in severe obesity
      hemoglobin: (d) => d > 0 ? 0.05 * d : -0.1 * d, // Higher in obesity
      hba1c: (d) => d > 0 ? 0.05 * d : 0, // Insulin resistance
      glucose: (d) => d > 0 ? 0.5 * d : 0, // Higher in obesity
      totalCholesterol: (d) => d > 0 ? 1.0 * d : 0, // Dyslipidemia
      crp: (d) => d > 3 ? 0.2 * (d - 3) : 0 // Inflammation in obesity
    };
    
    const curve = bmiCurves[biomarker] || ((d) => 0);
    return weight * curve(bmiDelta);
  }
  
  /**
   * Ethnicity-based correction
   * Population-specific baseline differences
   */
  private calculateEthnicityCorrection(
    ethnicity: EthnicityCluster,
    biomarker: string,
    weight: number
  ): number {
    // Ethnicity correction factors (learned from population data)
    const corrections: Record<string, Record<EthnicityCluster, number>> = {
      heartRate: {
        caucasian: 0,
        african: -2,
        asian: 1,
        hispanic: 0.5,
        middle_eastern: 0,
        south_asian: 1.5,
        mixed: 0,
        other: 0
      },
      systolicBP: {
        caucasian: 0,
        african: 5, // Higher prevalence of hypertension
        asian: -2,
        hispanic: 2,
        middle_eastern: 3,
        south_asian: 4,
        mixed: 1,
        other: 0
      },
      hemoglobin: {
        caucasian: 0,
        african: -0.5, // Lower reference range
        asian: -0.3,
        hispanic: 0,
        middle_eastern: 0,
        south_asian: -0.4,
        mixed: -0.2,
        other: 0
      },
      hba1c: {
        caucasian: 0,
        african: 0.2,
        asian: 0.3,
        hispanic: 0.2,
        middle_eastern: 0.25,
        south_asian: 0.4, // Higher diabetes risk
        mixed: 0.1,
        other: 0
      }
    };
    
    const biomarkerCorrections = corrections[biomarker];
    if (!biomarkerCorrections) return 0;
    
    return weight * (biomarkerCorrections[ethnicity] || 0);
  }
  
  /**
   * Gender-based correction
   * Sex-specific physiological differences
   */
  private calculateGenderCorrection(
    gender: 'M' | 'F' | 'Other',
    biomarker: string,
    weight: number
  ): number {
    // Reference: Male
    if (gender === 'M') return 0;
    
    // Female corrections (vs male baseline)
    const femaleCorrections: Record<string, number> = {
      heartRate: 3, // Higher in females
      hrv: -5, // Lower in females
      systolicBP: -5, // Lower in females (premenopausal)
      diastolicBP: -3,
      hemoglobin: -1.5, // Lower in females
      creatinine: -0.2, // Lower muscle mass
      bilirubin: -0.1
    };
    
    return weight * (femaleCorrections[biomarker] || 0);
  }
  
  /**
   * Perfusion index correction
   * Cardiovascular efficiency effects
   */
  private calculatePerfusionCorrection(
    perfusionIndex: number,
    biomarker: string,
    weight: number
  ): number {
    // Reference perfusion: 0.5 (moderate)
    const referencePerfusion = 0.5;
    const perfusionDelta = perfusionIndex - referencePerfusion;
    
    // Higher perfusion = better signal quality for most biomarkers
    const perfusionCurves: Record<string, (delta: number) => number> = {
      heartRate: (d) => 0, // Minimal effect
      spO2: (d) => d * 2, // Significant effect
      hemoglobin: (d) => d * 0.5,
      crp: (d) => d < 0 ? -d * 0.3 : 0 // Poor perfusion = inflammation
    };
    
    const curve = perfusionCurves[biomarker] || ((d) => 0);
    return weight * curve(perfusionDelta);
  }
  
  /**
   * Fitzpatrick skin type correction
   * Optical absorption/scattering effects
   */
  private calculateFitzpatrickCorrection(
    fitzpatrickType: string,
    biomarker: string,
    weight: number
  ): number {
    // Optical-based biomarkers need Fitzpatrick correction
    const opticalBiomarkers = [
      'hemoglobin', 'spO2', 'bilirubin', 'glucose', 'totalCholesterol'
    ];
    
    if (!opticalBiomarkers.includes(biomarker)) return 0;
    
    // Correction increases with melanin content (Types I-VI)
    const fitzpatrickCorrections: Record<string, number> = {
      'I': 0.0,
      'II': 0.05,
      'III': 0.10,
      'IV': 0.18,
      'V': 0.28,
      'VI': 0.40
    };
    
    const correction = fitzpatrickCorrections[fitzpatrickType] || 0;
    
    // Biomarker-specific scaling
    const biomarkerScaling: Record<string, number> = {
      hemoglobin: 0.8,
      spO2: 0.5,
      bilirubin: 1.2,
      glucose: 0.6,
      totalCholesterol: 0.7
    };
    
    const scaling = biomarkerScaling[biomarker] || 1.0;
    
    return weight * correction * scaling;
  }
  
  /**
   * Initialize demographic weights for all biomarkers
   */
  private initializeWeights(): void {
    const biomarkers = [
      'heartRate', 'hrv', 'spO2', 'respiratoryRate',
      'systolicBP', 'diastolicBP',
      'hemoglobin', 'hba1c', 'glucose', 'totalCholesterol',
      'bilirubin', 'creatinine', 'crp'
    ];
    
    for (const biomarker of biomarkers) {
      this.weights.set(biomarker, this.getDefaultWeights());
    }
  }
  
  /**
   * Default demographic weights
   */
  private getDefaultWeights(): BiomarkerDemographicWeights {
    return {
      age: 1.0,
      bmi: 0.8,
      ethnicity: 0.9,
      gender: 0.7,
      perfusion: 0.6,
      fitzpatrick: 0.85
    };
  }
  
  /**
   * Set custom weights for a biomarker
   */
  setWeights(biomarker: string, weights: BiomarkerDemographicWeights): void {
    this.weights.set(biomarker, weights);
  }
}

/**
 * Create demographic modeling engine
 */
export const createDemographicEngine = (): DemographicModelingEngine => {
  return new DemographicModelingEngine();
};
