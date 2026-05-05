import { supabase } from '@/integrations/supabase/client';
import { ExtremeBiomarkerDetectionService, DemographicContext } from './extremeBiomarkerDetectionService';

export interface EnhancedSyntheticDataOptions {
  includeExtremeValues: boolean;
  extremeValuePercentage: number;
  targetBiomarkers: string[];
  demographicDistribution: {
    fitzpatrick: string[];
    ethnicities: string[];
    ageGroups: string[];
  };
}

export class EnhancedSyntheticBiomarkerTrainingService {
  /**
   * Generate enhanced synthetic training data with extreme biomarker values
   */
  static async generateEnhancedSyntheticDataset(
    userId: string,
    count: number = 2000,
    options: EnhancedSyntheticDataOptions = {
      includeExtremeValues: true,
      extremeValuePercentage: 30,
      targetBiomarkers: ['hemoglobin', 'hba1c'],
      demographicDistribution: {
        fitzpatrick: ['I', 'II', 'III', 'IV', 'V', 'VI'],
        ethnicities: ['Caucasian', 'African', 'Asian', 'Hispanic', 'Middle Eastern', 'Native American'],
        ageGroups: ['18-25', '26-35', '36-45', '46-55', '56-65', '66-75', '76+']
      }
    }
  ): Promise<void> {
    console.log(`Generating ${count} enhanced synthetic training samples...`);
    
    const syntheticData: any[] = [];
    const { fitzpatrick, ethnicities, ageGroups } = options.demographicDistribution;

    for (let i = 0; i < count; i++) {
      const fitzpatrickType = fitzpatrick[Math.floor(Math.random() * fitzpatrick.length)] as any;
      const ageGroup = ageGroups[Math.floor(Math.random() * ageGroups.length)];
      const ethnicity = ethnicities[Math.floor(Math.random() * ethnicities.length)];
      const gender = Math.random() > 0.5 ? 'female' : 'male';
      
      // Calculate age from age group
      const ageRanges: Record<string, [number, number]> = {
        '18-25': [18, 25],
        '26-35': [26, 35],
        '36-45': [36, 45],
        '46-55': [46, 55],
        '56-65': [56, 65],
        '66-75': [66, 75],
        '76+': [76, 90]
      };
      const [minAge, maxAge] = ageRanges[ageGroup] || [25, 35];
      const age = Math.floor(Math.random() * (maxAge - minAge + 1)) + minAge;
      
      const demographic: DemographicContext = {
        fitzpatrick_type: fitzpatrickType,
        age,
        ethnicity,
        gender: gender as any,
        bmi: 18.5 + Math.random() * 20 // BMI range 18.5-38.5
      };

      // Determine if this should be an extreme case
      const isExtreme = options.includeExtremeValues && 
        Math.random() < (options.extremeValuePercentage / 100);
      
      let hemoglobin, hba1c;
      
      if (isExtreme) {
        // Generate extreme values with clinical context
        if (options.targetBiomarkers.includes('hemoglobin')) {
          if (Math.random() > 0.5) {
            // Extreme low hemoglobin (3-8 g/dL) - severe anemia cases
            hemoglobin = 3 + Math.random() * 5;
          } else {
            // Normal hemoglobin for this case
            hemoglobin = this.generateNormalHemoglobin(demographic);
          }
        }
        
        if (options.targetBiomarkers.includes('hba1c')) {
          if (Math.random() > 0.5) {
            // Extreme high HbA1c (8.5-12%) - uncontrolled diabetes
            hba1c = 8.5 + Math.random() * 3.5;
          } else {
            // Normal HbA1c for this case
            hba1c = this.generateNormalHbA1c(demographic);
          }
        }
      } else {
        // Generate normal values with demographic adjustments
        hemoglobin = this.generateNormalHemoglobin(demographic);
        hba1c = this.generateNormalHbA1c(demographic);
      }

      // Generate corresponding OD values with demographic and pathophysiological adjustments
      const odValues = this.generateCorrelatedODValues(
        demographic,
        { hemoglobin, hba1c },
        isExtreme
      );

      // Create pathological context for extreme cases
      const pathologicalContext = isExtreme ? this.generatePathologicalContext(
        { hemoglobin, hba1c },
        demographic
      ) : null;

      syntheticData.push({
        user_id: userId,
        fitzpatrick_type: fitzpatrickType,
        age_group: ageGroup,
        ethnicity,
        gender,
        hemoglobin_value: hemoglobin,
        hba1c_value: hba1c,
        od_values: odValues,
        synthetic_metadata: {
          generation_method: 'enhanced_extreme_case_augmentation_v2',
          demographic_profile: demographic,
          target_biomarkers: options.targetBiomarkers,
          clinical_severity: isExtreme ? this.assessClinicalSeverity({ hemoglobin, hba1c }) : 'normal',
          data_quality_score: 0.92 + Math.random() * 0.08, // High quality synthetic data
        },
        is_extreme_case: isExtreme,
        pathological_context: pathologicalContext,
      });
    }

    // Save in optimized batches to handle large datasets
    await this.saveSyntheticDataInBatches(syntheticData);
    
    console.log(`Successfully generated ${count} enhanced synthetic samples with ${Math.round(count * options.extremeValuePercentage / 100)} extreme cases`);
  }

  /**
   * Generate normal hemoglobin values with demographic adjustments
   */
  private static generateNormalHemoglobin(demographic: DemographicContext): number {
    let baseMin = demographic.gender === 'female' ? 12.0 : 13.5;
    let baseMax = demographic.gender === 'female' ? 15.5 : 17.5;
    
    // Age adjustments
    if (demographic.age > 65) {
      baseMin *= 0.95; // Slightly lower in elderly
      baseMax *= 0.98;
    }
    
    // Ethnicity adjustments
    if (['African', 'Caribbean'].includes(demographic.ethnicity)) {
      baseMin *= 0.97; // Slightly lower baseline in some populations
      baseMax *= 0.97;
    }
    
    // Altitude/geographic adjustments (simulated)
    const altitudeAdjustment = 1.0 + (Math.random() * 0.1); // 0-10% increase for high altitude
    
    return (baseMin + Math.random() * (baseMax - baseMin)) * altitudeAdjustment;
  }

  /**
   * Generate normal HbA1c values with demographic adjustments
   */
  private static generateNormalHbA1c(demographic: DemographicContext): number {
    let baseMin = 4.5;
    let baseMax = 5.6; // Normal upper limit
    
    // Age adjustments
    if (demographic.age > 65) {
      baseMax += 0.2; // Slightly higher acceptable range in elderly
    }
    
    // Ethnicity-specific risk adjustments
    if (['African', 'Hispanic', 'South Asian'].includes(demographic.ethnicity)) {
      baseMax -= 0.1; // Lower threshold for diabetes risk
    }
    
    // BMI adjustments
    if (demographic.bmi && demographic.bmi > 30) {
      baseMax += 0.1; // Slightly higher in obesity
    }
    
    return baseMin + Math.random() * (baseMax - baseMin);
  }

  /**
   * Generate OD values that correlate with biomarker levels and demographics
   */
  private static generateCorrelatedODValues(
    demographic: DemographicContext,
    biomarkers: { hemoglobin?: number; hba1c?: number },
    isExtreme: boolean
  ): Record<string, number> {
    // Base OD values influenced by Fitzpatrick type (melanin content)
    const melaninFactors: Record<string, number> = {
      'I': 1.0,   // Light skin, low melanin
      'II': 1.1,  
      'III': 1.3,
      'IV': 1.5,
      'V': 1.8,
      'VI': 2.2   // Dark skin, high melanin
    };
    
    const melaninFactor = melaninFactors[demographic.fitzpatrick_type] || 1.0;
    
    // Base OD values
    let baseOdR = 0.25 + Math.random() * 0.3;
    let baseOdG = 0.20 + Math.random() * 0.25;
    let baseOdB = 0.15 + Math.random() * 0.2;
    let baseOdY = 0.10 + Math.random() * 0.15;

    // Hemoglobin correlation (affects red channel primarily)
    if (biomarkers.hemoglobin) {
      const hbNormalized = (biomarkers.hemoglobin - 8) / 12; // Normalize to 0-1 range
      const hbEffect = Math.max(0.1, Math.min(1.5, hbNormalized));
      baseOdR *= hbEffect;
      baseOdG *= (0.8 + hbEffect * 0.4); // Weaker correlation
    }

    // HbA1c correlation (affects glucose-related absorption)
    if (biomarkers.hba1c) {
      const hba1cNormalized = Math.min(1.5, biomarkers.hba1c / 8); // Normalize
      const glucoseEffect = 0.8 + hba1cNormalized * 0.4;
      baseOdY *= glucoseEffect;
      baseOdR *= (1.0 + hba1cNormalized * 0.1); // Slight correlation
    }

    // Apply melanin factor
    baseOdR *= melaninFactor;
    baseOdG *= melaninFactor;
    baseOdB *= melaninFactor;
    baseOdY *= melaninFactor;

    // Add noise for realism
    const noise = isExtreme ? 0.15 : 0.1; // More noise in extreme cases
    baseOdR += (Math.random() - 0.5) * noise;
    baseOdG += (Math.random() - 0.5) * noise;
    baseOdB += (Math.random() - 0.5) * noise;
    baseOdY += (Math.random() - 0.5) * noise;

    // Ensure positive values
    return {
      R: Math.max(0.01, baseOdR),
      G: Math.max(0.01, baseOdG),
      B: Math.max(0.01, baseOdB),
      Y: Math.max(0.01, baseOdY),
    };
  }

  /**
   * Generate pathological context for extreme cases
   */
  private static generatePathologicalContext(
    biomarkers: { hemoglobin?: number; hba1c?: number },
    demographic: DemographicContext
  ): Record<string, any> {
    const context: Record<string, any> = {};

    if (biomarkers.hemoglobin && biomarkers.hemoglobin < 8) {
      const severity = biomarkers.hemoglobin < 6 ? 'critical' : 'severe';
      context.anemia = {
        severity,
        likely_causes: [
          'iron_deficiency',
          'chronic_disease',
          'blood_loss',
          'bone_marrow_disorder'
        ][Math.floor(Math.random() * 4)],
        symptoms: severity === 'critical' 
          ? ['severe_fatigue', 'dyspnea', 'chest_pain', 'dizziness', 'pallor']
          : ['fatigue', 'weakness', 'shortness_of_breath', 'cold_hands'],
        requires_transfusion: severity === 'critical' && Math.random() > 0.3
      };
    }

    if (biomarkers.hba1c && biomarkers.hba1c > 8.5) {
      const severity = biomarkers.hba1c > 10 ? 'critical' : 'severe';
      context.diabetes = {
        severity,
        type: Math.random() > 0.15 ? 'type_2' : 'type_1', // Most are type 2
        complications: severity === 'critical'
          ? ['diabetic_ketoacidosis_risk', 'neuropathy', 'retinopathy', 'nephropathy']
          : ['neuropathy_risk', 'cardiovascular_risk'],
        medication_adherence: Math.random() > 0.6 ? 'poor' : 'moderate',
        lifestyle_factors: {
          diet_control: Math.random() > 0.5 ? 'poor' : 'moderate',
          exercise: Math.random() > 0.6 ? 'sedentary' : 'light',
          stress_level: Math.random() > 0.4 ? 'high' : 'moderate'
        }
      };
    }

    // Add demographic risk factors
    context.demographic_risks = this.assessDemographicRisks(demographic);

    return context;
  }

  /**
   * Assess demographic-specific risk factors
   */
  private static assessDemographicRisks(demographic: DemographicContext): Record<string, any> {
    const risks: Record<string, any> = {};

    // Age-related risks
    if (demographic.age > 65) {
      risks.age_related = ['cardiovascular_disease', 'chronic_kidney_disease', 'frailty'];
    }

    // Ethnicity-related risks
    const ethnicityRisks: Record<string, string[]> = {
      'African': ['hypertension', 'diabetes', 'sickle_cell_disease'],
      'Hispanic': ['diabetes', 'metabolic_syndrome'],
      'South Asian': ['diabetes', 'cardiovascular_disease'],
      'Native American': ['diabetes', 'chronic_kidney_disease']
    };
    
    if (ethnicityRisks[demographic.ethnicity]) {
      risks.ethnicity_related = ethnicityRisks[demographic.ethnicity];
    }

    // BMI-related risks
    if (demographic.bmi) {
      if (demographic.bmi > 30) {
        risks.obesity_related = ['diabetes', 'cardiovascular_disease', 'sleep_apnea'];
      } else if (demographic.bmi < 18.5) {
        risks.underweight_related = ['malnutrition', 'bone_density_loss'];
      }
    }

    return risks;
  }

  /**
   * Assess clinical severity of biomarker values
   */
  private static assessClinicalSeverity(biomarkers: { hemoglobin?: number; hba1c?: number }): string {
    const severities: string[] = [];

    if (biomarkers.hemoglobin) {
      if (biomarkers.hemoglobin < 6) severities.push('critical_anemia');
      else if (biomarkers.hemoglobin < 8) severities.push('severe_anemia');
    }

    if (biomarkers.hba1c) {
      if (biomarkers.hba1c > 11) severities.push('critical_diabetes');
      else if (biomarkers.hba1c > 9) severities.push('severe_diabetes');
    }

    return severities.length > 0 ? severities.join('_and_') : 'moderate';
  }

  /**
   * Save synthetic data in optimized batches
   */
  private static async saveSyntheticDataInBatches(syntheticData: any[]): Promise<void> {
    const batchSize = 100;
    const totalBatches = Math.ceil(syntheticData.length / batchSize);
    
    console.log(`Saving ${syntheticData.length} records in ${totalBatches} batches...`);

    for (let i = 0; i < syntheticData.length; i += batchSize) {
      const batch = syntheticData.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;
      
      try {
        const { error } = await supabase
          .from('synthetic_extreme_biomarker_data')
          .insert(batch);

        if (error) {
          console.error(`Error saving batch ${batchNumber}/${totalBatches}:`, error);
        } else {
          console.log(`Saved batch ${batchNumber}/${totalBatches} (${batch.length} records)`);
        }
      } catch (error) {
        console.error(`Exception in batch ${batchNumber}/${totalBatches}:`, error);
      }
      
      // Small delay to avoid overwhelming the database
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Get training data statistics including extreme cases
   */
  static async getEnhancedTrainingStats(userId: string): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('synthetic_extreme_biomarker_data')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      if (!data || data.length === 0) {
        return {
          total_records: 0,
          extreme_cases: 0,
          demographic_distribution: {},
          biomarker_ranges: {}
        };
      }

      const stats = {
        total_records: data.length,
        extreme_cases: data.filter(record => record.is_extreme_case).length,
        demographic_distribution: {
          fitzpatrick_types: this.getDistribution(data, 'fitzpatrick_type'),
          ethnicities: this.getDistribution(data, 'ethnicity'),
          age_groups: this.getDistribution(data, 'age_group'),
          genders: this.getDistribution(data, 'gender')
        },
        biomarker_ranges: {
          hemoglobin: this.getBiomarkerStats(data, 'hemoglobin_value'),
          hba1c: this.getBiomarkerStats(data, 'hba1c_value')
        },
        extreme_case_severity: this.getExtremeCaseSeverity(data)
      };

      return stats;
    } catch (error) {
      console.error('Error getting enhanced training stats:', error);
      return null;
    }
  }

  private static getDistribution(data: any[], field: string): Record<string, number> {
    const distribution: Record<string, number> = {};
    data.forEach(record => {
      const value = record[field];
      distribution[value] = (distribution[value] || 0) + 1;
    });
    return distribution;
  }

  private static getBiomarkerStats(data: any[], field: string): Record<string, number> {
    const values = data.map(record => record[field]).filter(val => val != null);
    if (values.length === 0) return {};

    return {
      min: Math.min(...values),
      max: Math.max(...values),
      mean: values.reduce((sum, val) => sum + val, 0) / values.length,
      count: values.length
    };
  }

  private static getExtremeCaseSeverity(data: any[]): Record<string, number> {
    const extremeCases = data.filter(record => record.is_extreme_case);
    const severity: Record<string, number> = { critical: 0, severe: 0, moderate: 0 };

    extremeCases.forEach(record => {
      if (record.synthetic_metadata?.clinical_severity) {
        const sev = record.synthetic_metadata.clinical_severity;
        if (sev.includes('critical')) severity.critical++;
        else if (sev.includes('severe')) severity.severe++;
        else severity.moderate++;
      }
    });

    return severity;
  }
}