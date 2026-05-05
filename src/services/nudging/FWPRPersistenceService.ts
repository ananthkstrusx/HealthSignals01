
import { supabase } from '@/integrations/supabase/client';
import type { FWPRNudgeResult, MultimodalInput, FWPRWeights } from './FoggWeightedPredictiveReinforcement';

export class FWPRPersistenceService {
  static async saveNudgingSession(
    userId: string,
    nudgeType: string,
    multimodalInput: MultimodalInput,
    weights: FWPRWeights,
    result: FWPRNudgeResult
  ) {
    try {
      console.log('Saving FWPR nudging session:', { userId, nudgeType, result });

      const { data, error } = await supabase
        .from('fwpr_nudging_sessions')
        .insert({
          user_id: userId,
          session_date: new Date().toISOString(),
          multimodal_input: multimodalInput as any,
          nudge_type: nudgeType,
          fwpr_weights: weights as any,
          nudge_score: result.nudgeScore,
          predicted_success: result.predictedSuccess,
          dynamic_motivation: result.dynamicMotivation,
          dynamic_ability: result.dynamicAbility,
          friction_level: result.frictionLevel,
          recommended_modality: result.recommendedModality,
          optimal_timing: result.optimalTiming,
          confidence: result.confidence,
          reasoning: result.reasoning as any
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving FWPR session:', error);
        throw error;
      }

      console.log('FWPR session saved successfully:', data);
      return data;
    } catch (error) {
      console.error('Failed to save FWPR session:', error);
      throw error;
    }
  }

  static async updateSessionOutcome(sessionId: string, actualOutcome: number) {
    try {
      const { data, error } = await supabase
        .from('fwpr_nudging_sessions')
        .update({ actual_outcome: actualOutcome })
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to update session outcome:', error);
      throw error;
    }
  }

  static async getUserSessions(userId: string, limit: number = 50) {
    try {
      const { data, error } = await supabase
        .from('fwpr_nudging_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch user sessions:', error);
      return [];
    }
  }

  static async saveSyntheticTrainingData(trainingData: any[]) {
    try {
      console.log(`Saving ${trainingData.length} synthetic training samples`);

      const { data, error } = await supabase
        .from('nudging_synthetic_training_data')
        .insert(trainingData)
        .select();

      if (error) {
        console.error('Error saving synthetic training data:', error);
        throw error;
      }

      console.log(`Successfully saved ${data?.length || 0} training samples`);
      return data;
    } catch (error) {
      console.error('Failed to save synthetic training data:', error);
      throw error;
    }
  }

  static async getModelPerformanceByDemographic(demographicSegment: any) {
    try {
      const { data, error } = await supabase
        .from('nudging_model_performance')
        .select('*')
        .contains('demographic_segment', demographicSegment)
        .order('evaluation_date', { ascending: false })
        .limit(1);

      if (error) throw error;
      return data?.[0] || null;
    } catch (error) {
      console.error('Failed to fetch model performance:', error);
      return null;
    }
  }

  static async saveModelPerformance(
    modelVersion: string,
    demographicSegment: any,
    performanceMetrics: any,
    trainingDataSize: number
  ) {
    try {
      const { data, error } = await supabase
        .from('nudging_model_performance')
        .insert({
          model_version: modelVersion,
          demographic_segment: demographicSegment,
          performance_metrics: performanceMetrics,
          training_data_size: trainingDataSize
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to save model performance:', error);
      throw error;
    }
  }

  static async getTrainingDataStats() {
    try {
      const { data, error } = await supabase
        .from('nudging_synthetic_training_data')
        .select('user_demographic, ground_truth_outcome, fwpr_score')
        .limit(1000);

      if (error) throw error;

      // Calculate statistics by demographic segments
      const stats = this.calculateDemographicStats(data || []);
      return stats;
    } catch (error) {
      console.error('Failed to fetch training data stats:', error);
      return null;
    }
  }

  private static calculateDemographicStats(data: any[]) {
    const stats: any = {
      totalSamples: data.length,
      ageGroups: {},
      genders: {},
      regions: {},
      healthConditions: {},
      overallAccuracy: 0
    };

    data.forEach(sample => {
      const demo = sample.user_demographic;
      
      // Age group stats
      if (!stats.ageGroups[demo.age_group]) {
        stats.ageGroups[demo.age_group] = { count: 0, avgSuccess: 0, totalSuccess: 0 };
      }
      stats.ageGroups[demo.age_group].count++;
      stats.ageGroups[demo.age_group].totalSuccess += sample.ground_truth_outcome;

      // Gender stats
      if (!stats.genders[demo.gender]) {
        stats.genders[demo.gender] = { count: 0, avgSuccess: 0, totalSuccess: 0 };
      }
      stats.genders[demo.gender].count++;
      stats.genders[demo.gender].totalSuccess += sample.ground_truth_outcome;

      // Region stats
      if (!stats.regions[demo.region]) {
        stats.regions[demo.region] = { count: 0, avgSuccess: 0, totalSuccess: 0 };
      }
      stats.regions[demo.region].count++;
      stats.regions[demo.region].totalSuccess += sample.ground_truth_outcome;
    });

    // Calculate averages
    Object.keys(stats.ageGroups).forEach(age => {
      stats.ageGroups[age].avgSuccess = stats.ageGroups[age].totalSuccess / stats.ageGroups[age].count;
    });

    Object.keys(stats.genders).forEach(gender => {
      stats.genders[gender].avgSuccess = stats.genders[gender].totalSuccess / stats.genders[gender].count;
    });

    Object.keys(stats.regions).forEach(region => {
      stats.regions[region].avgSuccess = stats.regions[region].totalSuccess / stats.regions[region].count;
    });

    return stats;
  }
}
