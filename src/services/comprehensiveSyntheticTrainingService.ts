import { supabase } from '@/integrations/supabase/client';
import { generateSyntheticBiomarkerData } from './syntheticDataGenerator';

export interface ComprehensiveDataGenerationOptions {
  includeVitals: boolean;
  includeBiomarkers: boolean;
  includeRiskScores: boolean;
  includeChronicConditions: boolean;
  includeExtremeValues: boolean;
  extremeValuePercentage: number;
  dataSourceMultiplier: number; // 2 = double the data sources
}

export interface GlobalDemographics {
  ethnicities: string[];
  regions: string[];
  genders: string[];
  ageGroups: string[];
  fitzpatrickTypes: string[];
  chronicConditions: string[];
  extremeConditions: string[];
}

export class ComprehensiveSyntheticTrainingService {
  private static readonly GLOBAL_DEMOGRAPHICS: GlobalDemographics = {
    ethnicities: [
      // Expanded global coverage
      'Caucasian', 'African American', 'Hispanic/Latino', 'East Asian', 'South Asian', 
      'Middle Eastern', 'Southeast Asian', 'Native American', 'Pacific Islander',
      'Caribbean', 'North African', 'Sub-Saharan African', 'Central Asian',
      'Eastern European', 'Scandinavian', 'Mediterranean', 'Mixed/Multiracial'
    ],
    regions: [
      'North America', 'South America', 'Europe', 'Africa', 'Asia', 
      'Middle East', 'Oceania', 'Caribbean', 'Central America'
    ],
    genders: ['male', 'female', 'non-binary', 'other'],
    ageGroups: [
      '18-24', '25-34', '35-44', '45-54', '55-64', 
      '65-74', '75-84', '85+', 'pediatric-16-17'
    ],
    fitzpatrickTypes: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    chronicConditions: [
      'diabetes_type_1', 'diabetes_type_2', 'hypertension', 'chronic_kidney_disease',
      'heart_failure', 'copd', 'asthma', 'arthritis', 'osteoporosis', 'depression',
      'anxiety', 'hypothyroidism', 'hyperthyroidism', 'inflammatory_bowel_disease',
      'multiple_sclerosis', 'lupus', 'fibromyalgia', 'migraine', 'sleep_apnea',
      'chronic_fatigue_syndrome', 'celiac_disease', 'psoriasis', 'eczema'
    ],
    extremeConditions: [
      'severe_anemia', 'critical_anemia', 'uncontrolled_diabetes', 'diabetic_ketoacidosis',
      'severe_hypertension', 'acute_kidney_injury', 'heart_attack_recent', 
      'stroke_recent', 'sepsis_recovery', 'cancer_treatment', 'organ_transplant',
      'autoimmune_flare', 'severe_malnutrition', 'acute_liver_failure'
    ]
  };

  /**
   * Generate comprehensive synthetic dataset with doubled data sources
   */
  static async generateComprehensiveDataset(
    count: number = 4000, // Doubled from typical 2000
    options: ComprehensiveDataGenerationOptions = {
      includeVitals: true,
      includeBiomarkers: true,
      includeRiskScores: true,
      includeChronicConditions: true,
      includeExtremeValues: true,
      extremeValuePercentage: 25,
      dataSourceMultiplier: 2
    }
  ): Promise<any[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    console.log(`🔬 Generating ${count * options.dataSourceMultiplier} comprehensive synthetic training samples...`);
    
    const totalCount = count * options.dataSourceMultiplier;
    const syntheticDatasets: any[] = [];

    // Generate multiple data sources
    for (let sourceIndex = 0; sourceIndex < options.dataSourceMultiplier; sourceIndex++) {
      console.log(`📊 Generating data source ${sourceIndex + 1}/${options.dataSourceMultiplier}`);
      
      const sourceDataset = await this.generateDataSource(
        user.id,
        count,
        options,
        `source_${sourceIndex + 1}`
      );
      
      syntheticDatasets.push(...sourceDataset);
    }

    console.log(`✅ Generated ${syntheticDatasets.length} total synthetic samples across ${options.dataSourceMultiplier} data sources`);
    return syntheticDatasets;
  }

  /**
   * Generate a single data source with comprehensive demographics
   */
  private static async generateDataSource(
    userId: string,
    count: number,
    options: ComprehensiveDataGenerationOptions,
    sourceName: string
  ): Promise<any[]> {
    const dataset: any[] = [];
    const { ethnicities, genders, ageGroups, fitzpatrickTypes, chronicConditions, extremeConditions } = this.GLOBAL_DEMOGRAPHICS;

    for (let i = 0; i < count; i++) {
      // Random demographic selection with weighted distribution
      const ethnicity = this.selectWeightedEthnicity();
      const gender = genders[Math.floor(Math.random() * genders.length)];
      const ageGroup = ageGroups[Math.floor(Math.random() * ageGroups.length)];
      const fitzpatrickType = this.selectFitzpatrickByEthnicity(ethnicity);
      const age = this.generateAgeFromGroup(ageGroup);

      // Determine if this should include chronic conditions
      const hasChronicCondition = options.includeChronicConditions && Math.random() < 0.4; // 40% have chronic conditions
      const chronicCondition = hasChronicCondition 
        ? chronicConditions[Math.floor(Math.random() * chronicConditions.length)]
        : null;

      // Determine if this should be an extreme case
      const isExtreme = options.includeExtremeValues && Math.random() < (options.extremeValuePercentage / 100);
      const extremeCondition = isExtreme 
        ? extremeConditions[Math.floor(Math.random() * extremeConditions.length)]
        : null;

      // Generate base synthetic data
      const baseData = generateSyntheticBiomarkerData({
        includeVitals: options.includeVitals,
        includeBiomarkers: options.includeBiomarkers,
        includeRiskScores: options.includeRiskScores,
        fitzpatrickType
      });

      // Apply demographic and condition-specific adjustments
      const adjustedData = this.applyDemographicAdjustments(baseData, {
        ethnicity,
        gender,
        age,
        fitzpatrickType,
        chronicCondition,
        extremeCondition,
        isExtreme
      });

      // Generate specific extreme biomarker values
      const extremeBiomarkers = this.generateExtremeBiomarkers(isExtreme, extremeCondition, {
        age,
        gender,
        ethnicity,
        chronicCondition
      });

      dataset.push({
        user_id: userId,
        data_source: sourceName,
        ethnicity,
        gender,
        age,
        age_group: ageGroup,
        fitzpatrick_type: fitzpatrickType,
        chronic_condition: chronicCondition,
        extreme_condition: extremeCondition,
        is_extreme_case: isExtreme,
        
        // Original synthetic data
        vitals: adjustedData.vitals,
        biomarkers: {
          ...adjustedData.biomarkers,
          ...extremeBiomarkers // Override with extreme values if present
        },
        risk_scores: adjustedData.riskScores,
        
        // Enhanced metadata
        synthetic_metadata: {
          generation_method: 'comprehensive_global_dataset_v3',
          data_source: sourceName,
          demographic_profile: {
            ethnicity,
            gender,
            age,
            fitzpatrickType,
            region: this.getRegionFromEthnicity(ethnicity)
          },
          clinical_context: {
            chronic_condition: chronicCondition,
            extreme_condition: extremeCondition,
            condition_severity: this.assessConditionSeverity(chronicCondition, extremeCondition),
            comorbidity_score: this.calculateComorbidityScore(chronicCondition, age, isExtreme)
          },
          data_quality_indicators: {
            demographic_representativeness: this.assessDemographicRepresentativeness(ethnicity, age, gender),
            clinical_realism: this.assessClinicalRealism(extremeBiomarkers, chronicCondition),
            training_value: this.assessTrainingValue(isExtreme, chronicCondition, extremeCondition)
          },
          dataset_version: '3.0',
          generation_timestamp: new Date().toISOString()
        },
        
        // Training optimization data
        training_metadata: {
          difficulty_level: this.assessDifficultyLevel(isExtreme, chronicCondition),
          augmentation_priority: this.calculateAugmentationPriority(ethnicity, extremeCondition),
          cross_validation_fold: Math.floor(Math.random() * 5) + 1,
          holdout_test_candidate: Math.random() < 0.1 // 10% for holdout testing
        }
      });
    }

    return dataset;
  }

  /**
   * Generate extreme biomarker values for specific conditions
   */
  private static generateExtremeBiomarkers(
    isExtreme: boolean,
    extremeCondition: string | null,
    demographics: { age: number; gender: string; ethnicity: string; chronicCondition: string | null }
  ): Record<string, number> {
    if (!isExtreme || !extremeCondition) return {};

    const extremeValues: Record<string, number> = {};

    switch (extremeCondition) {
      case 'severe_anemia':
        extremeValues.hemoglobin = 6 + Math.random() * 2; // 6-8 g/dL
        extremeValues.hematocrit = extremeValues.hemoglobin * 3;
        break;
        
      case 'critical_anemia':
        extremeValues.hemoglobin = 3 + Math.random() * 3; // 3-6 g/dL
        extremeValues.hematocrit = extremeValues.hemoglobin * 3;
        break;
        
      case 'uncontrolled_diabetes':
        extremeValues.hbA1c = 8.5 + Math.random() * 2; // 8.5-10.5%
        extremeValues.bloodGlucose = 250 + Math.random() * 150; // 250-400 mg/dL
        break;
        
      case 'diabetic_ketoacidosis':
        extremeValues.hbA1c = 10 + Math.random() * 2; // 10-12%
        extremeValues.bloodGlucose = 400 + Math.random() * 200; // 400-600 mg/dL
        break;
        
      case 'severe_hypertension':
        extremeValues.systolicBP = 180 + Math.random() * 40; // 180-220 mmHg
        extremeValues.diastolicBP = 110 + Math.random() * 20; // 110-130 mmHg
        break;
        
      case 'acute_kidney_injury':
        extremeValues.creatinine = 3 + Math.random() * 4; // 3-7 mg/dL
        extremeValues.bloodUreaNitrogen = 50 + Math.random() * 50; // 50-100 mg/dL
        break;
        
      case 'severe_malnutrition':
        extremeValues.albumin = 2 + Math.random() * 1; // 2-3 g/dL (low)
        extremeValues.hemoglobin = 7 + Math.random() * 2; // 7-9 g/dL
        break;
        
      case 'acute_liver_failure':
        extremeValues.bilirubin = 5 + Math.random() * 10; // 5-15 mg/dL
        extremeValues.albumin = 1.5 + Math.random() * 1; // 1.5-2.5 g/dL
        break;
    }

    // Apply demographic adjustments to extreme values
    return this.applyDemographicAdjustmentsToExtremeValues(extremeValues, demographics);
  }

  /**
   * Select ethnicity with weighted distribution to ensure global representation
   */
  private static selectWeightedEthnicity(): string {
    const weights = {
      'South Asian': 20, // Higher weight for populous regions
      'East Asian': 18,
      'Caucasian': 15,
      'Hispanic/Latino': 12,
      'African American': 10,
      'Southeast Asian': 8,
      'Middle Eastern': 5,
      'Sub-Saharan African': 4,
      'Mixed/Multiracial': 3,
      'Native American': 2,
      'Pacific Islander': 1.5,
      'Caribbean': 1.5,
      'North African': 1,
      'Central Asian': 1,
      'Eastern European': 1,
      'Scandinavian': 1,
      'Mediterranean': 1
    };

    const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;

    for (const [ethnicity, weight] of Object.entries(weights)) {
      random -= weight;
      if (random <= 0) return ethnicity;
    }

    return 'Mixed/Multiracial'; // Fallback
  }

  /**
   * Select Fitzpatrick type based on ethnicity
   */
  private static selectFitzpatrickByEthnicity(ethnicity: string): string {
    const ethnicityFitzpatrickMap: Record<string, string[]> = {
      'Caucasian': ['I', 'II', 'III'],
      'Eastern European': ['I', 'II', 'III'],
      'Scandinavian': ['I', 'II'],
      'Mediterranean': ['III', 'IV'],
      'Hispanic/Latino': ['III', 'IV', 'V'],
      'Middle Eastern': ['III', 'IV', 'V'],
      'North African': ['IV', 'V'],
      'South Asian': ['IV', 'V'],
      'East Asian': ['III', 'IV'],
      'Southeast Asian': ['IV', 'V'],
      'African American': ['V', 'VI'],
      'Sub-Saharan African': ['V', 'VI'],
      'Caribbean': ['V', 'VI'],
      'Native American': ['III', 'IV', 'V'],
      'Pacific Islander': ['IV', 'V'],
      'Central Asian': ['III', 'IV'],
      'Mixed/Multiracial': ['II', 'III', 'IV', 'V']
    };

    const possibleTypes = ethnicityFitzpatrickMap[ethnicity] || ['III', 'IV'];
    return possibleTypes[Math.floor(Math.random() * possibleTypes.length)];
  }

  /**
   * Generate age from age group
   */
  private static generateAgeFromGroup(ageGroup: string): number {
    const ageRanges: Record<string, [number, number]> = {
      'pediatric-16-17': [16, 17],
      '18-24': [18, 24],
      '25-34': [25, 34],
      '35-44': [35, 44],
      '45-54': [45, 54],
      '55-64': [55, 64],
      '65-74': [65, 74],
      '75-84': [75, 84],
      '85+': [85, 95]
    };

    const [min, max] = ageRanges[ageGroup] || [25, 35];
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Apply demographic adjustments to base data
   */
  private static applyDemographicAdjustments(baseData: any, context: any): any {
    const adjustedData = JSON.parse(JSON.stringify(baseData)); // Deep copy

    // Age adjustments
    if (context.age > 65) {
      if (adjustedData.vitals) {
        adjustedData.vitals.systolicBP *= 1.1; // Higher BP in elderly
        adjustedData.vitals.diastolicBP *= 1.05;
        adjustedData.vitals.heartRate *= 0.95; // Lower resting HR
      }
      if (adjustedData.biomarkers) {
        adjustedData.biomarkers.hemoglobin *= 0.95; // Slightly lower Hb
        adjustedData.biomarkers.hbA1c *= 1.05; // Slightly higher A1c
      }
    }

    // Gender adjustments
    if (context.gender === 'female') {
      if (adjustedData.biomarkers) {
        adjustedData.biomarkers.hemoglobin *= 0.9; // Lower female Hb baseline
        adjustedData.biomarkers.hematocrit *= 0.9;
      }
    }

    // Ethnicity-specific adjustments
    const ethnicityAdjustments = this.getEthnicityAdjustments(context.ethnicity);
    if (adjustedData.biomarkers && ethnicityAdjustments) {
      Object.keys(ethnicityAdjustments).forEach(biomarker => {
        if (adjustedData.biomarkers[biomarker]) {
          adjustedData.biomarkers[biomarker] *= ethnicityAdjustments[biomarker];
        }
      });
    }

    // Chronic condition adjustments
    if (context.chronicCondition) {
      const conditionAdjustments = this.getChronicConditionAdjustments(context.chronicCondition);
      if (adjustedData.biomarkers && conditionAdjustments) {
        Object.assign(adjustedData.biomarkers, conditionAdjustments);
      }
    }

    return adjustedData;
  }

  /**
   * Get ethnicity-specific biomarker adjustments
   */
  private static getEthnicityAdjustments(ethnicity: string): Record<string, number> | null {
    const adjustments: Record<string, Record<string, number>> = {
      'South Asian': {
        hbA1c: 1.12,
        bloodGlucose: 1.15,
        totalCholesterol: 1.08
      },
      'African American': {
        hemoglobin: 0.95,
        hbA1c: 1.08,
        systolicBP: 1.12,
        diastolicBP: 1.08
      },
      'East Asian': {
        hemoglobin: 0.96,
        hbA1c: 1.04,
        totalCholesterol: 0.95
      },
      'Hispanic/Latino': {
        hbA1c: 1.06,
        bloodGlucose: 1.10,
        totalCholesterol: 1.02
      },
      'Middle Eastern': {
        hemoglobin: 0.94,
        hbA1c: 1.10,
        bloodGlucose: 1.14
      }
    };

    return adjustments[ethnicity] || null;
  }

  /**
   * Get chronic condition adjustments
   */
  private static getChronicConditionAdjustments(condition: string): Record<string, number> | null {
    const adjustments: Record<string, Record<string, number>> = {
      'diabetes_type_2': {
        hbA1c: 7.5 + Math.random() * 1.5, // 7.5-9%
        bloodGlucose: 140 + Math.random() * 80 // 140-220 mg/dL
      },
      'diabetes_type_1': {
        hbA1c: 7 + Math.random() * 2, // 7-9%
        bloodGlucose: 120 + Math.random() * 100 // 120-220 mg/dL
      },
      'chronic_kidney_disease': {
        creatinine: 1.5 + Math.random() * 1.5, // 1.5-3 mg/dL
        hemoglobin: 9 + Math.random() * 2 // 9-11 g/dL (anemia)
      },
      'hypertension': {
        systolicBP: 140 + Math.random() * 40, // 140-180 mmHg
        diastolicBP: 90 + Math.random() * 20 // 90-110 mmHg
      }
    };

    return adjustments[condition] || null;
  }

  /**
   * Apply demographic adjustments to extreme values
   */
  private static applyDemographicAdjustmentsToExtremeValues(
    extremeValues: Record<string, number>,
    demographics: { age: number; gender: string; ethnicity: string; chronicCondition: string | null }
  ): Record<string, number> {
    const adjusted = { ...extremeValues };

    // Age adjustments for extreme values
    if (demographics.age > 75) {
      Object.keys(adjusted).forEach(key => {
        if (['hemoglobin', 'albumin'].includes(key)) {
          adjusted[key] *= 0.9; // More severe in very elderly
        }
      });
    }

    // Gender adjustments
    if (demographics.gender === 'female' && adjusted.hemoglobin) {
      adjusted.hemoglobin *= 0.95; // Slightly lower threshold for females
    }

    return adjusted;
  }

  /**
   * Assess condition severity
   */
  private static assessConditionSeverity(chronicCondition: string | null, extremeCondition: string | null): string {
    if (extremeCondition) {
      if (extremeCondition.includes('critical')) return 'critical';
      if (extremeCondition.includes('severe')) return 'severe';
      return 'moderate';
    }
    
    if (chronicCondition) {
      return Math.random() > 0.7 ? 'severe' : 'moderate';
    }
    
    return 'normal';
  }

  /**
   * Calculate comorbidity score
   */
  private static calculateComorbidityScore(chronicCondition: string | null, age: number, isExtreme: boolean): number {
    let score = 0;
    
    if (chronicCondition) score += 2;
    if (age > 65) score += 1;
    if (age > 75) score += 1;
    if (isExtreme) score += 3;
    
    return score;
  }

  /**
   * Assess demographic representativeness
   */
  private static assessDemographicRepresentativeness(ethnicity: string, age: number, gender: string): number {
    // Higher score for underrepresented demographics
    const underrepresented = ['Native American', 'Pacific Islander', 'Central Asian'];
    const veryElderly = age > 85;
    const nonBinary = !['male', 'female'].includes(gender);
    
    let score = 0.7; // Base score
    if (underrepresented.includes(ethnicity)) score += 0.2;
    if (veryElderly) score += 0.1;
    if (nonBinary) score += 0.1;
    
    return Math.min(1.0, score);
  }

  /**
   * Assess clinical realism
   */
  private static assessClinicalRealism(extremeValues: Record<string, number>, chronicCondition: string | null): number {
    // Base realism score
    let score = 0.85;
    
    // Check for clinically realistic extreme values
    if (extremeValues.hemoglobin && extremeValues.hemoglobin < 6 && !chronicCondition) {
      score -= 0.1; // Less realistic without underlying condition
    }
    
    // Bonus for having supporting chronic condition
    if (Object.keys(extremeValues).length > 0 && chronicCondition) {
      score += 0.1;
    }
    
    return Math.min(1.0, Math.max(0.0, score));
  }

  /**
   * Assess training value
   */
  private static assessTrainingValue(isExtreme: boolean, chronicCondition: string | null, extremeCondition: string | null): number {
    let value = 0.5; // Base value
    
    if (isExtreme) value += 0.3;
    if (chronicCondition) value += 0.1;
    if (extremeCondition) value += 0.2;
    
    return Math.min(1.0, value);
  }

  /**
   * Assess difficulty level for ML training
   */
  private static assessDifficultyLevel(isExtreme: boolean, chronicCondition: string | null): string {
    if (isExtreme && chronicCondition) return 'hard';
    if (isExtreme || chronicCondition) return 'medium';
    return 'easy';
  }

  /**
   * Calculate augmentation priority
   */
  private static calculateAugmentationPriority(ethnicity: string, extremeCondition: string | null): number {
    let priority = 0.5;
    
    // Higher priority for underrepresented ethnicities
    const underrepresented = ['Native American', 'Pacific Islander', 'Central Asian'];
    if (underrepresented.includes(ethnicity)) priority += 0.3;
    
    // Higher priority for extreme conditions
    if (extremeCondition) priority += 0.2;
    
    return Math.min(1.0, priority);
  }

  /**
   * Get region from ethnicity
   */
  private static getRegionFromEthnicity(ethnicity: string): string {
    const regionMap: Record<string, string> = {
      'Caucasian': 'Europe/North America',
      'African American': 'North America',
      'Hispanic/Latino': 'Americas',
      'East Asian': 'East Asia',
      'South Asian': 'South Asia',
      'Middle Eastern': 'Middle East',
      'Southeast Asian': 'Southeast Asia',
      'Native American': 'North America',
      'Pacific Islander': 'Oceania',
      'Caribbean': 'Caribbean',
      'North African': 'North Africa',
      'Sub-Saharan African': 'Sub-Saharan Africa',
      'Central Asian': 'Central Asia',
      'Eastern European': 'Eastern Europe',
      'Scandinavian': 'Northern Europe',
      'Mediterranean': 'Mediterranean'
    };

    return regionMap[ethnicity] || 'Global';
  }

  /**
   * Save comprehensive dataset
   */
  static async saveComprehensiveDataset(dataset: any[]): Promise<void> {
    const batchSize = 50; // Smaller batches for comprehensive data
    const totalBatches = Math.ceil(dataset.length / batchSize);
    
    console.log(`💾 Saving ${dataset.length} comprehensive records in ${totalBatches} batches...`);

    for (let i = 0; i < dataset.length; i += batchSize) {
      const batch = dataset.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;
      
      try {
        const { error } = await supabase
          .from('synthetic_biomarker_training_data')
          .insert(batch);

        if (error) {
          console.error(`❌ Error saving batch ${batchNumber}/${totalBatches}:`, error);
          throw error;
        } else {
          console.log(`✅ Saved batch ${batchNumber}/${totalBatches} (${batch.length} records)`);
        }
      } catch (error) {
        console.error(`💥 Exception in batch ${batchNumber}/${totalBatches}:`, error);
        throw error;
      }
      
      // Delay to avoid overwhelming the database
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    console.log(`🎉 Successfully saved all ${dataset.length} comprehensive training records!`);
  }

  /**
   * Get comprehensive training statistics
   */
  static async getComprehensiveStats(userId: string): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('synthetic_biomarker_training_data')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      if (!data || data.length === 0) {
        return {
          total_records: 0,
          data_sources: 0,
          demographic_coverage: {},
          condition_coverage: {},
          extreme_case_analysis: {}
        };
      }

      return {
        total_records: data.length,
        data_sources: [...new Set(data.map(record => (record as any).data_source))].length,
        demographic_coverage: {
          ethnicities: this.getDistribution(data, 'ethnicity'),
          genders: this.getDistribution(data, 'gender'),
          age_groups: this.getDistribution(data, 'age_group'),
          fitzpatrick_types: this.getDistribution(data, 'fitzpatrick_type')
        },
        condition_coverage: {
          chronic_conditions: this.getDistribution(data, 'chronic_condition'),
          extreme_conditions: this.getDistribution(data, 'extreme_condition')
        },
        extreme_case_analysis: {
          total_extreme_cases: data.filter(record => (record as any).is_extreme_case).length,
          extreme_percentage: (data.filter(record => (record as any).is_extreme_case).length / data.length * 100).toFixed(1)
        }
      };
    } catch (error) {
      console.error('Error getting comprehensive stats:', error);
      return null;
    }
  }

  private static getDistribution(data: any[], field: string): Record<string, number> {
    const distribution: Record<string, number> = {};
    data.forEach(record => {
      const value = record[field];
      if (value) {
        distribution[value] = (distribution[value] || 0) + 1;
      }
    });
    return distribution;
  }
}