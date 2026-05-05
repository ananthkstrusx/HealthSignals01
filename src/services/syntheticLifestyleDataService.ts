
import { supabase } from '@/integrations/supabase/client';

interface SyntheticLifestyleData {
  user_id: string;
  ethnicity: string;
  fitzpatrick_type: string;
  age: number;
  data_type?: string;
  lifestyle_profile?: any;
  dietary_habits?: any;
  physical_activity?: any;
  sleep_cycles?: any;
  mental_wellbeing?: any;
  stress_levels?: any;
  disease_risks?: any;
  preventive_behaviors?: any;
  food_preferences?: any;
  religious_preferences?: any;
  temporal_drift_data?: any;
  seasonal_variations?: any;
  age_transitions?: any;
  cultural_behaviors?: any;
  fairness_metadata?: any;
  generation_metadata?: any;
  modifiers?: string[];
  tags?: string[];
}

export class SyntheticLifestyleDataService {
  static async generateSyntheticLifestyleData(
    userId: string,
    count: number,
    ethnicities: string[],
    fitzpatrickTypes: string[],
    ageRange: { min: number; max: number }
  ) {
    const data: SyntheticLifestyleData[] = [];
    
    for (let i = 0; i < count; i++) {
      const ethnicity = ethnicities[Math.floor(Math.random() * ethnicities.length)];
      const fitzpatrickType = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
      const age = Math.floor(Math.random() * (ageRange.max - ageRange.min + 1)) + ageRange.min;
      
      const record: SyntheticLifestyleData = {
        user_id: userId,
        ethnicity,
        fitzpatrick_type: fitzpatrickType,
        age,
        data_type: 'multimodal_bundle',
        lifestyle_profile: {
          activity_level: Math.floor(Math.random() * 5) + 1,
          sleep_quality: Math.floor(Math.random() * 5) + 1,
          stress_management: Math.floor(Math.random() * 5) + 1
        },
        dietary_habits: {
          diet_type: ['omnivore', 'vegetarian', 'vegan', 'keto', 'paleo'][Math.floor(Math.random() * 5)],
          caloric_intake: Math.floor(Math.random() * 1000) + 1500,
          hydration_level: Math.floor(Math.random() * 5) + 1
        },
        physical_activity: {
          exercise_frequency: Math.floor(Math.random() * 7) + 1,
          intensity_level: ['low', 'moderate', 'high'][Math.floor(Math.random() * 3)],
          preferred_activities: ['walking', 'running', 'cycling', 'swimming'][Math.floor(Math.random() * 4)]
        },
        sleep_cycles: {
          avg_sleep_duration: Math.floor(Math.random() * 4) + 6,
          sleep_efficiency: Math.floor(Math.random() * 30) + 70,
          bedtime_consistency: Math.floor(Math.random() * 5) + 1
        },
        mental_wellbeing: {
          stress_level: Math.floor(Math.random() * 10) + 1,
          mood_stability: Math.floor(Math.random() * 5) + 1,
          social_connections: Math.floor(Math.random() * 5) + 1
        },
        stress_levels: {
          work_stress: Math.floor(Math.random() * 10) + 1,
          financial_stress: Math.floor(Math.random() * 10) + 1,
          relationship_stress: Math.floor(Math.random() * 10) + 1
        },
        disease_risks: {
          diabetes_risk: Math.random(),
          cardiovascular_risk: Math.random(),
          mental_health_risk: Math.random()
        },
        preventive_behaviors: {
          regular_checkups: Math.random() > 0.5,
          vaccination_compliance: Math.random() > 0.3,
          screening_participation: Math.random() > 0.4
        },
        food_preferences: {
          spicy_tolerance: Math.floor(Math.random() * 5) + 1,
          sweet_preference: Math.floor(Math.random() * 5) + 1,
          cultural_cuisine: ethnicity.toLowerCase()
        },
        religious_preferences: {
          dietary_restrictions: Math.random() > 0.7,
          fasting_practices: Math.random() > 0.8,
          community_involvement: Math.floor(Math.random() * 5) + 1
        },
        temporal_drift_data: {
          seasonal_mood_changes: Math.random() > 0.6,
          activity_seasonality: Math.random() > 0.5
        },
        seasonal_variations: {
          winter_activity_drop: Math.random() * 0.5,
          summer_hydration_increase: Math.random() * 0.3
        },
        age_transitions: {
          life_stage: age < 25 ? 'young_adult' : age < 45 ? 'adult' : age < 65 ? 'middle_aged' : 'senior',
          transition_stress: Math.random()
        },
        cultural_behaviors: {
          family_meal_frequency: Math.floor(Math.random() * 7) + 1,
          community_events: Math.floor(Math.random() * 5) + 1
        },
        fairness_metadata: {
          bias_indicators: [],
          representation_score: Math.random()
        },
        generation_metadata: {
          model_version: '1.0',
          generation_timestamp: new Date().toISOString(),
          quality_score: Math.random()
        },
        modifiers: ['synthetic', 'ml_training'],
        tags: [ethnicity.toLowerCase(), fitzpatrickType.toLowerCase(), 'lifestyle_data']
      };
      
      data.push(record);
    }
    
    const { error } = await supabase
      .from('synthetic_lifestyle_training_data')
      .insert(data);
    
    if (error) {
      throw error;
    }
    
    return data.length;
  }

  static async getGeneratedDataCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('synthetic_lifestyle_training_data')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);
    
    if (error) {
      throw error;
    }
    
    return count || 0;
  }

  static async deleteSyntheticData(userId: string): Promise<void> {
    const { error } = await supabase
      .from('synthetic_lifestyle_training_data')
      .delete()
      .eq('user_id', userId);
    
    if (error) {
      throw error;
    }
  }

  static async getSyntheticData(userId: string, limit?: number) {
    let query = supabase
      .from('synthetic_lifestyle_training_data')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (limit) {
      query = query.limit(limit);
    }
    
    const { data, error } = await query;
    
    if (error) {
      throw error;
    }
    
    return data || [];
  }
}
