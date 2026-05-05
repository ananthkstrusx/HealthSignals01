
import { supabase } from '@/integrations/supabase/client';

export interface HealthAttributionResult {
  id?: string;
  user_id: string;
  input_vector: Record<string, number>;
  attribution_weights: Record<string, number>;
  fatigue_risk_score: number;
  inflammation_risk_score: number;
  environmental_stress_score: number;
  processing_metadata: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

export interface AttributionInput {
  hrv_zscore: number;
  sleep_duration: number;
  aqi_level: number;
  skin_biomarker_score: number;
  diet_quality_score: number;
  fitzpatrick_type?: string;
}

export class HealthAttributionService {
  // Simulate HealthAttributionNet inference with multimodal fusion
  static async analyzeHealthAttribution(input: AttributionInput): Promise<Omit<HealthAttributionResult, 'user_id'>> {
    console.log('HealthAttributionNet: Processing multimodal health data...', input);
    
    // Normalize inputs
    const normalizedVector = this.normalizeInputVector(input);
    
    // Simulate transformer-based multimodal fusion
    const fusedRepresentation = this.simulateMultimodalFusion(normalizedVector);
    
    // Generate attribution weights using attention mechanism
    const attributionWeights = this.generateAttributionWeights(fusedRepresentation);
    
    // Calculate risk scores
    const riskScores = this.calculateRiskScores(fusedRepresentation, attributionWeights);
    
    return {
      input_vector: normalizedVector,
      attribution_weights: attributionWeights,
      fatigue_risk_score: riskScores.fatigue,
      inflammation_risk_score: riskScores.inflammation,
      environmental_stress_score: riskScores.environmental,
      processing_metadata: {
        model_version: 'HealthAttributionNet_v1.5',
        fusion_method: 'multimodal_transformer',
        attention_heads: 8,
        explainability_enabled: true,
        fitzpatrick_adjusted: !!input.fitzpatrick_type,
        captum_attributions: this.generateCaptumAttributions(normalizedVector)
      }
    };
  }

  private static normalizeInputVector(input: AttributionInput): Record<string, number> {
    // Apply Z-score normalization and Fitzpatrick calibration
    const fitzpatrickFactor = this.getFitzpatrickAdjustment(input.fitzpatrick_type || 'III');
    
    return {
      hrv_zscore: input.hrv_zscore * fitzpatrickFactor,
      sleep_duration: (input.sleep_duration - 7.5) / 1.5, // normalize around 7.5h ± 1.5h
      aqi_level: (input.aqi_level - 50) / 50, // normalize around moderate AQI
      skin_biomarker_score: (input.skin_biomarker_score - 50) / 25,
      diet_quality_score: (input.diet_quality_score - 70) / 20
    };
  }

  private static getFitzpatrickAdjustment(fitzpatrickType: string): number {
    const adjustments: Record<string, number> = {
      'I': 1.08,
      'II': 1.04,
      'III': 1.0,
      'IV': 0.96,
      'V': 0.92,
      'VI': 0.88
    };
    return adjustments[fitzpatrickType] || 1.0;
  }

  private static simulateMultimodalFusion(vector: Record<string, number>): Record<string, number> {
    // Simulate transformer-based fusion with attention
    const attentionWeights = {
      hrv_attention: 0.3,
      sleep_attention: 0.25,
      environmental_attention: 0.2,
      biomarker_attention: 0.15,
      diet_attention: 0.1
    };

    return {
      fused_autonomic: vector.hrv_zscore * attentionWeights.hrv_attention,
      fused_recovery: vector.sleep_duration * attentionWeights.sleep_attention,
      fused_environmental: vector.aqi_level * attentionWeights.environmental_attention,
      fused_biomarker: vector.skin_biomarker_score * attentionWeights.biomarker_attention,
      fused_nutrition: vector.diet_quality_score * attentionWeights.diet_attention
    };
  }

  private static generateAttributionWeights(fusedData: Record<string, number>): Record<string, number> {
    // Simulate SHAP-like attribution using attention mechanism
    const totalMagnitude = Object.values(fusedData).reduce((sum, val) => sum + Math.abs(val), 0);
    
    if (totalMagnitude === 0) {
      return {
        sleep_contribution: 0.33,
        environmental_contribution: 0.33,
        inflammation_contribution: 0.34
      };
    }

    return {
      sleep_contribution: (Math.abs(fusedData.fused_recovery) + Math.abs(fusedData.fused_autonomic)) / totalMagnitude * 0.6,
      environmental_contribution: Math.abs(fusedData.fused_environmental) / totalMagnitude * 0.8,
      inflammation_contribution: (Math.abs(fusedData.fused_biomarker) + Math.abs(fusedData.fused_nutrition)) / totalMagnitude * 0.5
    };
  }

  private static calculateRiskScores(
    fusedData: Record<string, number>, 
    attributions: Record<string, number>
  ): { fatigue: number; inflammation: number; environmental: number } {
    // Simulate risk prediction using learned representations
    const fatigueRisk = Math.max(0, Math.min(100, 
      50 + (fusedData.fused_recovery * -30) + (fusedData.fused_autonomic * -20)
    ));

    const inflammationRisk = Math.max(0, Math.min(100,
      30 + (fusedData.fused_biomarker * 25) + (fusedData.fused_nutrition * -15)
    ));

    const environmentalStress = Math.max(0, Math.min(100,
      20 + (fusedData.fused_environmental * 40)
    ));

    return {
      fatigue: Math.round(fatigueRisk * 10) / 10,
      inflammation: Math.round(inflammationRisk * 10) / 10,
      environmental: Math.round(environmentalStress * 10) / 10
    };
  }

  private static generateCaptumAttributions(vector: Record<string, number>): Record<string, any> {
    // Simulate Captum integrated gradients for explainability
    return {
      feature_attributions: {
        hrv_zscore: Math.random() * 0.4 + 0.1,
        sleep_duration: Math.random() * 0.3 + 0.2,
        aqi_level: Math.random() * 0.2 + 0.1,
        skin_biomarker_score: Math.random() * 0.15 + 0.05,
        diet_quality_score: Math.random() * 0.1 + 0.05
      },
      saliency_map_available: true,
      attention_heatmap_ready: true
    };
  }

  // Helper function to convert Supabase data to our interface
  private static convertSupabaseData(data: any): HealthAttributionResult {
    return {
      ...data,
      input_vector: typeof data.input_vector === 'string' 
        ? JSON.parse(data.input_vector) 
        : data.input_vector || {},
      attribution_weights: typeof data.attribution_weights === 'string'
        ? JSON.parse(data.attribution_weights)
        : data.attribution_weights || {},
      processing_metadata: typeof data.processing_metadata === 'string'
        ? JSON.parse(data.processing_metadata)
        : data.processing_metadata || {}
    };
  }

  // Database operations
  static async saveHealthAttribution(userId: string, analysis: Omit<HealthAttributionResult, 'user_id'>): Promise<HealthAttributionResult | null> {
    try {
      const { data, error } = await supabase
        .from('health_attribution_analyses')
        .insert([{ ...analysis, user_id: userId }])
        .select()
        .single();

      if (error) throw error;
      return this.convertSupabaseData(data);
    } catch (error) {
      console.error('Error saving health attribution:', error);
      return null;
    }
  }

  static async getUserHealthAttributions(userId: string): Promise<HealthAttributionResult[]> {
    try {
      const { data, error } = await supabase
        .from('health_attribution_analyses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(item => this.convertSupabaseData(item));
    } catch (error) {
      console.error('Error fetching health attributions:', error);
      return [];
    }
  }
}
