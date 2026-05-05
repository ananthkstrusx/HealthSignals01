
import { supabase } from '@/integrations/supabase/client';
import { AICVDRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { getTimeframeFilter } from './baseService';

// Import CVDRiskData interface from the useCVDDataAvailability hook
import { CVDRiskData } from '@/hooks/disease-progression/useCVDDataAvailability';

// Re-export the type for convenience
export type { CVDRiskData };

// Get CVD risk data for a user
export async function getCVDRiskData(userId: string, timeframe: string = 'all'): Promise<AICVDRiskModel[]> {
  let query = supabase
    .from('apollo_cvd_risk_data')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  // Apply timeframe filtering if needed
  const startDate = getTimeframeFilter(timeframe);
  if (startDate) {
    query = query.gte('created_at', startDate);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching CVD risk data:', error);
    return [];
  }

  // Map the data to match AICVDRiskModel format
  return (data || []).map(item => ({
    id: item.id,
    user_id: item.user_id,
    prediction_date: item.created_at,
    risk_score: 65, // Sample score, replace with actual calculation
    confidence_score: 90,
    recommendations: ["Reduce sodium intake", "Increase physical activity"],
    created_at: item.created_at,
    updated_at: item.updated_at,
    ...item
  })) as AICVDRiskModel[];
}
