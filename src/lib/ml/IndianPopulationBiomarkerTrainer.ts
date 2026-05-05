
interface IndianPopulationProfile {
  age: number; // 15-82 years
  fitzpatrickType: 'III' | 'IV' | 'V';
  gender: 'male' | 'female' | 'other';
  bmi: number;
  hasHypertension: boolean;
  hasDiabetes: boolean;
  hasLowHb: boolean;
  region: 'north' | 'south' | 'east' | 'west' | 'central';
}

interface IndianBiomarkerData {
  profile: IndianPopulationProfile;
  vitals: {
    heartRate: number; // Adjusted for Indian population
    bloodPressure: { systolic: number; diastolic: number };
    respirationRate: number;
    spO2: number;
    temperature: number;
    hrv: number;
  };
  biomarkers: {
    hemoglobin: number; // Lower baseline for Indian population
    hematocrit: number;
    bloodGlucose: number; // Higher baseline due to diabetes prevalence
    totalCholesterol: number;
    hbA1c: number; // Adjusted for diabetes prevalence
    bilirubin: number;
    stpi: number; // Skin tone perfusion index
  };
  riskScores: {
    hypertension: number;
    diabetes: number;
    anemia: number;
    cardiovascular: number;
  };
}

export class IndianPopulationBiomarkerTrainer {
  private static readonly INDIAN_POPULATION_BASELINES = {
    hemoglobin: {
      male: { mean: 13.8, std: 1.5 }, // Lower than global average
      female: { mean: 11.9, std: 1.2 }, // Accounting for iron deficiency
      other: { mean: 12.8, std: 1.4 }
    },
    bloodPressure: {
      systolic: { mean: 128, std: 18 }, // Higher baseline due to salt intake
      diastolic: { mean: 82, std: 12 }
    },
    glucose: {
      fasting: { mean: 95, std: 15 }, // Higher due to diabetes prevalence
      postprandial: { mean: 140, std: 25 }
    },
    hbA1c: {
      normal: { mean: 5.8, std: 0.4 }, // Slightly higher baseline
      prediabetic: { mean: 6.2, std: 0.3 },
      diabetic: { mean: 8.1, std: 1.2 }
    }
  };

  static generateIndianPopulationDataset(size: number = 50000): IndianBiomarkerData[] {
    const dataset: IndianBiomarkerData[] = [];

    for (let i = 0; i < size; i++) {
      const profile = this.generateIndianProfile();
      const vitals = this.generateIndianVitals(profile);
      const biomarkers = this.generateIndianBiomarkers(profile);
      const riskScores = this.calculateIndianRiskScores(profile, vitals, biomarkers);

      dataset.push({
        profile,
        vitals,
        biomarkers,
        riskScores
      });
    }

    return dataset;
  }

  private static generateIndianProfile(): IndianPopulationProfile {
    // Age distribution weighted towards middle age (higher prevalence of conditions)
    const ageWeights = [0.15, 0.25, 0.35, 0.20, 0.05]; // 15-25, 26-40, 41-55, 56-70, 71-82
    const ageRanges = [[15, 25], [26, 40], [41, 55], [56, 70], [71, 82]];
    const selectedRange = this.weightedSelect(ageRanges, ageWeights);
    const age = Math.floor(Math.random() * (selectedRange[1] - selectedRange[0] + 1)) + selectedRange[0];

    // Fitzpatrick distribution in Indian population
    const fitzWeights = [0.6, 0.3, 0.1]; // III, IV, V
    const fitzTypes: ('III' | 'IV' | 'V')[] = ['III', 'IV', 'V'];
    const fitzpatrickType = this.weightedSelect(fitzTypes, fitzWeights);

    // Higher prevalence of conditions with age
    const hypertensionRate = Math.min(0.1 + (age - 15) * 0.008, 0.45);
    const diabetesRate = Math.min(0.05 + (age - 15) * 0.006, 0.35);
    const lowHbRate = 0.58; // High prevalence in India, especially women

    return {
      age,
      fitzpatrickType,
      gender: Math.random() < 0.48 ? 'female' : Math.random() < 0.96 ? 'male' : 'other',
      bmi: 22 + Math.random() * 8 + (age > 40 ? 2 : 0), // Indian BMI tends to be lower
      hasHypertension: Math.random() < hypertensionRate,
      hasDiabetes: Math.random() < diabetesRate,
      hasLowHb: Math.random() < lowHbRate,
      region: ['north', 'south', 'east', 'west', 'central'][Math.floor(Math.random() * 5)] as any
    };
  }

  private static generateIndianVitals(profile: IndianPopulationProfile) {
    const baselines = this.INDIAN_POPULATION_BASELINES;
    
    // Heart rate adjusted for climate and lifestyle
    let heartRate = 72 + Math.random() * 16 - 8;
    if (profile.age > 60) heartRate += 5;
    if (profile.hasDiabetes) heartRate += 8;

    // Blood pressure with Indian population characteristics
    let systolic = this.normalRandom(baselines.bloodPressure.systolic.mean, baselines.bloodPressure.systolic.std);
    let diastolic = this.normalRandom(baselines.bloodPressure.diastolic.mean, baselines.bloodPressure.diastolic.std);
    
    if (profile.hasHypertension) {
      systolic += 20 + Math.random() * 30;
      diastolic += 10 + Math.random() * 20;
    }

    return {
      heartRate: Math.round(heartRate),
      bloodPressure: {
        systolic: Math.round(Math.max(90, Math.min(200, systolic))),
        diastolic: Math.round(Math.max(60, Math.min(120, diastolic)))
      },
      respirationRate: Math.round(14 + Math.random() * 6),
      spO2: Math.round(96 + Math.random() * 4),
      temperature: 98.2 + Math.random() * 1.6,
      hrv: Math.round(35 + Math.random() * 25 - (profile.age - 30) * 0.3)
    };
  }

  private static generateIndianBiomarkers(profile: IndianPopulationProfile) {
    const baselines = this.INDIAN_POPULATION_BASELINES;
    
    // Hemoglobin with Indian population characteristics
    const hbBaseline = baselines.hemoglobin[profile.gender];
    let hemoglobin = this.normalRandom(hbBaseline.mean, hbBaseline.std);
    
    if (profile.hasLowHb) {
      hemoglobin = Math.min(hemoglobin, hbBaseline.mean - 1.5);
    }

    // HbA1c based on diabetes status
    let hbA1c;
    if (profile.hasDiabetes) {
      hbA1c = this.normalRandom(baselines.hbA1c.diabetic.mean, baselines.hbA1c.diabetic.std);
    } else {
      hbA1c = this.normalRandom(baselines.hbA1c.normal.mean, baselines.hbA1c.normal.std);
    }

    // Blood glucose with higher baseline
    let bloodGlucose = this.normalRandom(baselines.glucose.fasting.mean, baselines.glucose.fasting.std);
    if (profile.hasDiabetes) {
      bloodGlucose += 40 + Math.random() * 60;
    }

    // STPI adjusted for Fitzpatrick type
    const stpiBase = profile.fitzpatrickType === 'III' ? 2.1 : 
                     profile.fitzpatrickType === 'IV' ? 2.6 : 3.2;

    return {
      hemoglobin: Math.round(Math.max(6, hemoglobin) * 10) / 10,
      hematocrit: Math.round(hemoglobin * 3.1 * 10) / 10,
      bloodGlucose: Math.round(Math.max(70, bloodGlucose)),
      totalCholesterol: Math.round(170 + Math.random() * 80 + (profile.age > 50 ? 20 : 0)),
      hbA1c: Math.round(Math.max(4.5, hbA1c) * 10) / 10,
      bilirubin: Math.round((0.4 + Math.random() * 1.6) * 100) / 100,
      stpi: Math.round((stpiBase + Math.random() * 0.8) * 10) / 10
    };
  }

  private static calculateIndianRiskScores(
    profile: IndianPopulationProfile,
    vitals: any,
    biomarkers: any
  ) {
    // Hypertension risk
    let hypertensionRisk = 10;
    if (vitals.bloodPressure.systolic > 140) hypertensionRisk += 30;
    if (vitals.bloodPressure.diastolic > 90) hypertensionRisk += 20;
    if (profile.age > 50) hypertensionRisk += 15;
    if (profile.bmi > 25) hypertensionRisk += 10;

    // Diabetes risk
    let diabetesRisk = 8;
    if (biomarkers.bloodGlucose > 126) diabetesRisk += 35;
    if (biomarkers.hbA1c > 6.5) diabetesRisk += 40;
    if (profile.age > 45) diabetesRisk += 12;
    if (profile.bmi > 23) diabetesRisk += 8; // Lower BMI threshold for Indians

    // Anemia risk
    let anemiaRisk = 15;
    if (biomarkers.hemoglobin < 12) anemiaRisk += 25;
    if (biomarkers.hemoglobin < 10) anemiaRisk += 35;
    if (profile.gender === 'female') anemiaRisk += 10;

    // Cardiovascular risk
    let cardiovascularRisk = 5;
    cardiovascularRisk += hypertensionRisk * 0.4;
    cardiovascularRisk += diabetesRisk * 0.3;
    if (biomarkers.totalCholesterol > 200) cardiovascularRisk += 15;

    return {
      hypertension: Math.min(100, Math.round(hypertensionRisk)),
      diabetes: Math.min(100, Math.round(diabetesRisk)),
      anemia: Math.min(100, Math.round(anemiaRisk)),
      cardiovascular: Math.min(100, Math.round(cardiovascularRisk))
    };
  }

  private static weightedSelect<T>(items: T[], weights: number[]): T {
    const random = Math.random();
    let cumulative = 0;
    
    for (let i = 0; i < weights.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return items[i];
      }
    }
    return items[items.length - 1];
  }

  private static normalRandom(mean: number, std: number): number {
    // Box-Muller transform for normal distribution
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * std + mean;
  }
}
