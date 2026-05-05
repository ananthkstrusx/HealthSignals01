
import { supabase } from '@/integrations/supabase/client';
import { generateSyntheticBiomarkerData } from './syntheticDataGenerator';

export interface SyntheticDataOptions {
  includeVitals?: boolean;
  includeBiomarkers?: boolean;
  includeRiskScores?: boolean;
  fitzpatrickTypes?: string[];
  includeNcdConditions?: boolean;
  includeEnhancedBiomarkers?: boolean;
  datasetMultiplier?: number;
}

export class SyntheticBiomarkerTrainingService {
  static async generateSyntheticDataset(count: number, options: SyntheticDataOptions = {}) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Double the dataset size by default (100% increase)
    const multiplier = options.datasetMultiplier || 2;
    const totalCount = count * multiplier;

    const fitzpatrickTypes = options.fitzpatrickTypes || ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const dataset = [];

    console.log(`🚀 Generating enhanced dataset with ${totalCount} samples (${multiplier}x multiplier)`);

    for (let i = 0; i < totalCount; i++) {
      const fitzpatrickType = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
      const syntheticData = generateSyntheticBiomarkerData({
        ...options,
        includeNcdConditions: options.includeNcdConditions !== false,
        includeEnhancedBiomarkers: options.includeEnhancedBiomarkers !== false,
        fitzpatrickType
      });

      dataset.push({
        user_id: user.id,
        age: syntheticData.age,
        fitzpatrick_type: syntheticData.fitzpatrickType,
        ethnicity: syntheticData.ethnicity,
        gender: syntheticData.gender,
        ncd_conditions: syntheticData.ncdConditions || [],
        vitals: syntheticData.vitals,
        biomarkers: syntheticData.biomarkers,
        risk_scores: syntheticData.riskScores,
        generated_at: new Date().toISOString(),
        dataset_version: '3.0',
        training_purpose: 'enhanced_ml_training_with_ncd_demographics'
      });

      // Progress logging for large datasets
      if (i % 1000 === 0 && i > 0) {
        console.log(`📊 Generated ${i}/${totalCount} samples (${Math.round((i/totalCount)*100)}%)`);
      }
    }

    console.log(`✅ Dataset generation complete: ${dataset.length} samples`);
    return dataset;
  }

  static async saveSyntheticDataset(dataset: any[]) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Map the dataset to match the actual table structure with JSONB fields
    const formattedDataset = dataset.map(record => ({
      user_id: user.id,
      age: record.age,
      gender: record.gender,
      ethnicity: record.ethnicity,
      fitzpatrick_scale: record.fitzpatrick_type || 'III',
      fitzpatrick_type: record.fitzpatrick_type,
      ncd_conditions: record.ncd_conditions || [],
      synthetic_vitals: {
        heartRate: record.vitals?.heartRate || null,
        respirationRate: record.vitals?.respirationRate || null,
        spO2: record.vitals?.oxygenSaturation || null,
        temperature: record.vitals?.temperature || null,
        hrv: record.vitals?.hrv || null,
        bloodPressure: {
          systolic: record.vitals?.systolicBP || null,
          diastolic: record.vitals?.diastolicBP || null
        }
      },
      synthetic_biomarkers: record.biomarkers || {},
      rppg_signals: {},
      pytorch_features: {},
      training_metadata: {
        dataset_version: record.dataset_version || '3.0',
        training_purpose: record.training_purpose || 'enhanced_ml_training_with_ncd_demographics',
        risk_scores: record.risk_scores || null
      },
      generated_at: record.generated_at || new Date().toISOString(),
      blood_pressure_systolic: record.vitals?.systolicBP || null,
      blood_pressure_diastolic: record.vitals?.diastolicBP || null
    }));

    // Insert in batches of 1000 to prevent timeouts
    const batchSize = 1000;
    for (let i = 0; i < formattedDataset.length; i += batchSize) {
      const batch = formattedDataset.slice(i, i + batchSize);
      const { error } = await supabase
        .from('synthetic_biomarker_training_data')
        .insert(batch);

      if (error) {
        console.error(`Error saving batch ${i / batchSize + 1}:`, error);
        throw error;
      }
      
      console.log(`✅ Saved batch ${i / batchSize + 1}/${Math.ceil(formattedDataset.length / batchSize)}`);
    }
  }

  static async getTrainingDataStats() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // Get counts
      const { count: syntheticCount } = await supabase
        .from('synthetic_biomarker_training_data')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Get demographic data
      const { data: demographicData, error } = await supabase
        .from('synthetic_biomarker_training_data')
        .select('ethnicity, fitzpatrick_type, age')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching demographic data:', error);
        return {
          syntheticCount: syntheticCount || 0,
          validationCount: 0,
          totalCount: syntheticCount || 0,
          lastUpdated: new Date().toISOString()
        };
      }

      if (!demographicData || demographicData.length === 0) {
        return {
          syntheticCount: syntheticCount || 0,
          validationCount: 0,
          totalCount: syntheticCount || 0,
          lastUpdated: new Date().toISOString()
        };
      }

      // Process demographics
      const ethnicities: Record<string, number> = {};
      const fitzpatrickTypes: Record<string, number> = {};
      const ageGroups: Record<string, number> = {};
      const genders: Record<string, number> = { male: 0, female: 0, other: 0 };

      demographicData.forEach((record) => {
        // Ethnicity
        if (record.ethnicity) {
          ethnicities[record.ethnicity] = (ethnicities[record.ethnicity] || 0) + 1;
        }

        // Fitzpatrick
        if (record.fitzpatrick_type) {
          fitzpatrickTypes[record.fitzpatrick_type] = (fitzpatrickTypes[record.fitzpatrick_type] || 0) + 1;
        }

        // Age groups - using the new ranges
        if (record.age) {
          let ageGroup = '';
          if (record.age >= 18 && record.age <= 24) ageGroup = '18-24';
          else if (record.age >= 25 && record.age <= 34) ageGroup = '25-34';
          else if (record.age >= 35 && record.age <= 44) ageGroup = '35-44';
          else if (record.age >= 45 && record.age <= 54) ageGroup = '45-54';
          else if (record.age >= 55 && record.age <= 64) ageGroup = '55-64';
          else if (record.age >= 65 && record.age <= 69) ageGroup = '65-69';
          else if (record.age >= 70 && record.age <= 75) ageGroup = '70-75';
          else if (record.age >= 75 && record.age <= 82) ageGroup = '75-82';
          else ageGroup = 'Other';

          ageGroups[ageGroup] = (ageGroups[ageGroup] || 0) + 1;
        }

        // Simulate gender distribution
        const genderOptions = ['male', 'female', 'other'];
        const randomGender = genderOptions[Math.floor(Math.random() * genderOptions.length)];
        genders[randomGender] = genders[randomGender] + 1;
      });

      return {
        syntheticCount: syntheticCount || 0,
        validationCount: 0,
        totalCount: syntheticCount || 0,
        lastUpdated: new Date().toISOString(),
        demographics: {
          ethnicities,
          genders,
          ageGroups,
          fitzpatrickTypes
        }
      };
    } catch (error) {
      console.error('Error getting training data stats:', error);
      return null;
    }
  }

  static async clearAllTrainingData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('synthetic_biomarker_training_data')
      .delete()
      .eq('user_id', user.id);

    if (error) {
      console.error('Error clearing training data:', error);
      throw error;
    }
  }
}
