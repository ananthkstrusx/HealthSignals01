
import { supabase } from '@/integrations/supabase/client';
import { AICOPDRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { getTimeframeFilter } from './baseService';

export async function getCOPDRiskData(userId: string, timeframe: string = 'all'): Promise<AICOPDRiskModel[]> {
  try {
    let query = supabase
      .from('apollo_risk_assessments')
      .select('*')
      .eq('user_id', userId)
      .eq('assessment_type', 'copd')
      .order('created_at', { ascending: false });
    
    // Apply timeframe filtering if needed
    const startDate = getTimeframeFilter(timeframe);
    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching COPD risk data:', error);
      return [];
    }

    // Map the data to match AICOPDRiskModel format
    return (data || []).map(item => {
      // Ensure risk_factors is treated as an object with proper type safety
      const riskFactors = typeof item.risk_factors === 'object' && item.risk_factors !== null ? 
        item.risk_factors : {};
        
      // Ensure recommendations is an array
      const recommendations = Array.isArray(item.recommendations) ? 
        item.recommendations : [];

      // Use type-safe access for risk_factors with proper casting
      return {
        id: item.id,
        user_id: item.user_id,
        prediction_date: item.created_at,
        risk_score: item.risk_score,
        confidence_score: item.confidence_score || 80,
        recommendations: recommendations,
        created_at: item.created_at,
        updated_at: item.updated_at,
        // Fix: Safely access risk factors properties
        age: typeof riskFactors === 'object' && 'age' in riskFactors ? Number(riskFactors.age) || 0 : 0,
        gender: typeof riskFactors === 'object' && 'gender' in riskFactors ? String(riskFactors.gender) || '' : '',
        smoking_history: typeof riskFactors === 'object' && 'smoking_history' in riskFactors ? Boolean(riskFactors.smoking_history) : false,
        smoking_pack_years: typeof riskFactors === 'object' && 'smoking_pack_years' in riskFactors ? Number(riskFactors.smoking_pack_years) || 0 : 0,
        respiratory_symptoms: typeof riskFactors === 'object' && 'respiratory_symptoms' in riskFactors && 
          Array.isArray(riskFactors.respiratory_symptoms) ? 
          riskFactors.respiratory_symptoms.map((s: any) => String(s)) : [],
        occupational_exposures: typeof riskFactors === 'object' && 'occupational_exposures' in riskFactors ? String(riskFactors.occupational_exposures) || '' : '',
        family_history_copd: typeof riskFactors === 'object' && 'family_history_copd' in riskFactors ? Boolean(riskFactors.family_history_copd) : false,
        fev1_fvc_ratio: typeof riskFactors === 'object' && 'fev1_fvc_ratio' in riskFactors ? Number(riskFactors.fev1_fvc_ratio) || 0 : 0
      } as AICOPDRiskModel;
    });
  } catch (error) {
    console.error('Error in getCOPDRiskData:', error);
    return [];
  }
}
