/**
 * HRV ML Training Service
 * Synthetic data generation and ML training for HRV models
 */

import { supabase } from '@/integrations/supabase/client';
import { HRVTrainingData, HRVTrainingSession } from './types';

interface SyntheticDataParams {
  userId: string;
  sampleCount: number;
  demographicFilters: {
    ageRange: [number, number];
    genders: string[];
    ethnicities: string[];
    regions: string[];
    fitnessLevels: string[];
  };
}

interface MLTrainingParams {
  userId: string;
  sessionName: string;
  trainingConfig: {
    learningRate: number;
    batchSize: number;
    epochs: number;
    validationSplit: number;
    modelArchitecture: string;
    optimizerType: string;
  };
  demographicFilters: {
    includeAllDemographics: boolean;
    balanceDataset: boolean;
    minimumSamplesPerGroup: number;
  };
}

/**
 * Generate realistic synthetic HRV data based on demographic parameters
 */
function generateRealisticHRVMetrics(age: number, gender: string, ethnicity: string, fitnessLevel: string) {
  // Base HRV values adjusted for demographics
  const baseSDNN = gender === 'male' ? 45 : 50;
  const baseRMSSD = gender === 'male' ? 35 : 40;
  
  // Age adjustment (HRV decreases with age)
  const ageFactor = Math.max(0.3, 1 - (age - 25) * 0.015);
  
  // Fitness level adjustment
  const fitnessMultiplier = {
    'low': 0.8,
    'medium': 1.0,
    'high': 1.3
  }[fitnessLevel] || 1.0;
  
  // Ethnicity adjustment (based on research)
  const ethnicityMultiplier = {
    'indian': 0.95,
    'caucasian': 1.0,
    'asian': 1.05,
    'hispanic': 0.98,
    'african': 1.02,
    'other': 1.0
  }[ethnicity] || 1.0;
  
  // Add some realistic noise
  const noise = () => 0.8 + Math.random() * 0.4; // ±20% variation
  
  const sdnn = Math.max(15, baseSDNN * ageFactor * fitnessMultiplier * ethnicityMultiplier * noise());
  const rmssd = Math.max(10, baseRMSSD * ageFactor * fitnessMultiplier * ethnicityMultiplier * noise());
  
  // pNN50 correlates with RMSSD
  const pnn50 = Math.max(0, Math.min(50, rmssd * 0.8 + Math.random() * 5));
  
  // LF/HF ratio (1.0-2.5 range)
  const lfHfRatio = 1.0 + Math.random() * 1.5;
  
  return { sdnn, rmssd, pnn50, lfHfRatio };
}

/**
 * Generate synthetic RR intervals from HRV metrics
 */
function generateSyntheticRRIntervals(metrics: { sdnn: number; rmssd: number }): number[] {
  const baseInterval = 800; // Base RR interval in ms
  const numIntervals = 300 + Math.floor(Math.random() * 200); // 5-8 minutes of data
  const intervals: number[] = [];
  
  let currentInterval = baseInterval;
  
  for (let i = 0; i < numIntervals; i++) {
    // Add variation based on SDNN
    const longTermVariation = (Math.random() - 0.5) * metrics.sdnn;
    
    // Add short-term variation based on RMSSD
    const shortTermVariation = i > 0 ? (Math.random() - 0.5) * metrics.rmssd * 0.5 : 0;
    
    currentInterval = baseInterval + longTermVariation + shortTermVariation;
    
    // Keep within physiological range (300-1500ms)
    currentInterval = Math.max(300, Math.min(1500, currentInterval));
    
    intervals.push(currentInterval);
  }
  
  return intervals;
}

/**
 * Determine ground truth status based on metrics and age
 */
function determineGroundTruthStatus(metrics: any, age: number): string {
  // Age-specific thresholds
  const ageGroup = age < 30 ? '20-29' : age < 40 ? '30-39' : age < 50 ? '40-49' : age < 60 ? '50-59' : '60+';
  
  const thresholds = {
    '20-29': { sdnnLow: 50, rmssdLow: 30 },
    '30-39': { sdnnLow: 45, rmssdLow: 25 },
    '40-49': { sdnnLow: 40, rmssdLow: 20 },
    '50-59': { sdnnLow: 35, rmssdLow: 15 },
    '60+': { sdnnLow: 30, rmssdLow: 12 }
  }[ageGroup];
  
  if (metrics.sdnn < thresholds.sdnnLow || metrics.rmssd < thresholds.rmssdLow) {
    return 'Low HRV';
  } else if (metrics.sdnn > thresholds.sdnnLow * 2 && metrics.rmssd > thresholds.rmssdLow * 1.8) {
    return 'Excellent HRV';
  } else {
    return 'Normal HRV';
  }
}

/**
 * Generate synthetic HRV training data
 */
export async function generateSyntheticHRVData(params: SyntheticDataParams): Promise<void> {
  const { userId, sampleCount, demographicFilters } = params;
  
  const syntheticData: Omit<HRVTrainingData, 'id'>[] = [];
  
  for (let i = 0; i < sampleCount; i++) {
    // Random demographic selection
    const age = demographicFilters.ageRange[0] + 
      Math.floor(Math.random() * (demographicFilters.ageRange[1] - demographicFilters.ageRange[0]));
    
    const gender = demographicFilters.genders[Math.floor(Math.random() * demographicFilters.genders.length)];
    const ethnicity = demographicFilters.ethnicities[Math.floor(Math.random() * demographicFilters.ethnicities.length)];
    const region = demographicFilters.regions[Math.floor(Math.random() * demographicFilters.regions.length)];
    const fitnessLevel = demographicFilters.fitnessLevels[Math.floor(Math.random() * demographicFilters.fitnessLevels.length)];
    
    // Generate realistic HRV metrics
    const metrics = generateRealisticHRVMetrics(age, gender, ethnicity, fitnessLevel);
    
    // Generate synthetic RR intervals
    const rrIntervals = generateSyntheticRRIntervals(metrics);
    
    // Determine ground truth
    const groundTruthStatus = determineGroundTruthStatus(metrics, age);
    
    syntheticData.push({
      userId,
      age,
      gender,
      ethnicity,
      region,
      fitnessLevel,
      syntheticRrIntervals: rrIntervals,
      syntheticSdnn: metrics.sdnn,
      syntheticRmssd: metrics.rmssd,
      syntheticPnn50: metrics.pnn50,
      syntheticLfHfRatio: metrics.lfHfRatio,
      groundTruthStatus,
      trainingLabels: {
        ageGroup: age < 30 ? '20-29' : age < 40 ? '30-39' : age < 50 ? '40-49' : age < 60 ? '50-59' : '60+',
        riskLevel: groundTruthStatus === 'Low HRV' ? 'high' : groundTruthStatus === 'Excellent HRV' ? 'low' : 'medium',
        demographicAdjusted: true
      },
      modelVersion: '1.0',
      trainingEpoch: 0
    });
  }
  
  // Insert in batches to avoid overwhelming the database
  const batchSize = 100;
  for (let i = 0; i < syntheticData.length; i += batchSize) {
    const batch = syntheticData.slice(i, i + batchSize);
    
    // Note: Using any type due to Supabase schema limitations
    const { error } = await (supabase as any)
      .from('hrv_ml_training_data')
      .insert(batch);
    
    if (error) {
      console.error('Error inserting synthetic data batch:', error);
      throw error;
    }
  }
}

/**
 * Start ML training session
 */
export async function startMLTrainingSession(params: MLTrainingParams): Promise<string> {
  const { userId, sessionName, trainingConfig, demographicFilters } = params;
  
  const session: Omit<HRVTrainingSession, 'id' | 'createdAt' | 'updatedAt'> = {
    userId,
    sessionName,
    trainingConfig,
    demographicFilters,
    trainingStatus: 'pending',
    currentEpoch: 0,
    totalEpochs: trainingConfig.epochs,
    totalSamples: 0,
    startedAt: new Date().toISOString()
  };
  
  const { data, error } = await (supabase as any)
    .from('hrv_ml_training_sessions')
    .insert(session)
    .select()
    .single();
  
  if (error) {
    console.error('Error creating training session:', error);
    throw error;
  }
  
  return data.id;
}

/**
 * Update training session progress
 */
export async function updateTrainingProgress(
  sessionId: string, 
  progress: Partial<HRVTrainingSession>
): Promise<void> {
  const { error } = await supabase
    .from('hrv_ml_training_sessions')
    .update(progress)
    .eq('id', sessionId);
  
  if (error) {
    console.error('Error updating training progress:', error);
    throw error;
  }
}

/**
 * Get training sessions for user
 */
export async function getTrainingSessions(userId: string): Promise<any[]> {
  const { data, error } = await (supabase as any)
    .from('hrv_ml_training_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching training sessions:', error);
    throw error;
  }
  
  return data || [];
}

/**
 * Get synthetic data statistics
 */
export async function getSyntheticDataStats(userId: string): Promise<any> {
  const { data, error } = await (supabase as any)
    .from('hrv_ml_training_data')
    .select('age, gender, ethnicity, region, fitness_level')
    .eq('user_id', userId);
  
  if (error) {
    console.error('Error fetching synthetic data stats:', error);
    throw error;
  }
  
  // Process statistics
  const stats = {
    totalSamples: data.length,
    demographicDistribution: {
      ageGroups: {} as Record<string, number>,
      genders: {} as Record<string, number>,
      ethnicities: {} as Record<string, number>,
      regions: {} as Record<string, number>,
      fitnessLevels: {} as Record<string, number>
    }
  };
  
  data.forEach(item => {
    const ageGroup = item.age < 30 ? '20-29' : item.age < 40 ? '30-39' : 
                    item.age < 50 ? '40-49' : item.age < 60 ? '50-59' : '60+';
    
    stats.demographicDistribution.ageGroups[ageGroup] = 
      (stats.demographicDistribution.ageGroups[ageGroup] || 0) + 1;
    
    stats.demographicDistribution.genders[item.gender] = 
      (stats.demographicDistribution.genders[item.gender] || 0) + 1;
    
    stats.demographicDistribution.ethnicities[item.ethnicity] = 
      (stats.demographicDistribution.ethnicities[item.ethnicity] || 0) + 1;
    
    stats.demographicDistribution.regions[item.region] = 
      (stats.demographicDistribution.regions[item.region] || 0) + 1;
    
    stats.demographicDistribution.fitnessLevels[item.fitness_level] = 
      (stats.demographicDistribution.fitnessLevels[item.fitness_level] || 0) + 1;
  });
  
  return stats;
}
