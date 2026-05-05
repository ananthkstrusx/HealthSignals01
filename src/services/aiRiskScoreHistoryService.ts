import { supabase } from '@/integrations/supabase/client';

export interface AIRiskScoreHistory {
  id: string;
  user_id: string;
  disease_type: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd';
  risk_score: number;
  confidence_score?: number;
  risk_level?: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations?: string[];
  assessment_date: string;
  created_at: string;
  updated_at: string;
}

export interface CreateRiskScoreData {
  user_id: string;
  disease_type: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd';
  risk_score: number;
  confidence_score?: number;
  risk_level?: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations?: string[];
  assessment_date?: string; // Make this optional with default to current date
}

export async function saveRiskScore(data: CreateRiskScoreData): Promise<AIRiskScoreHistory | null> {
  try {
    console.log('Saving risk score with data:', data);
    
    // Always use current date/time in ISO format for new assessments
    const currentDateTime = new Date();
    const currentDateISO = currentDateTime.toISOString();
    
    const assessmentData = {
      ...data,
      assessment_date: currentDateISO // Always force current date/time
    };
    
    console.log('Final assessment data with current date:', assessmentData);
    
    const { data: result, error } = await supabase
      .from('ai_risk_score_history')
      .insert(assessmentData)
      .select()
      .single();

    if (error) {
      console.error('Error saving risk score:', error);
      throw error;
    }

    console.log('Risk score saved successfully with current date:', result);
    return result as AIRiskScoreHistory;
  } catch (error) {
    console.error('Error in saveRiskScore:', error);
    return null;
  }
}

export async function getRiskScoreHistory(
  userId: string, 
  diseaseType?: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd'
): Promise<AIRiskScoreHistory[]> {
  try {
    console.log('Fetching risk score history for user:', userId, 'disease:', diseaseType);
    
    let query = supabase
      .from('ai_risk_score_history')
      .select('*')
      .eq('user_id', userId)
      .order('assessment_date', { ascending: false });

    if (diseaseType) {
      query = query.eq('disease_type', diseaseType);
    }

    // Get last 2 scores for each disease type
    query = query.limit(diseaseType ? 2 : 10); // 2 per disease type * 5 disease types = 10 max

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching risk score history:', error);
      throw error;
    }

    console.log('Risk score history fetched:', data?.length || 0, 'records');
    return (data || []) as AIRiskScoreHistory[];
  } catch (error) {
    console.error('Error in getRiskScoreHistory:', error);
    return [];
  }
}

export async function getLastThreeScoresByDisease(userId: string): Promise<Record<string, AIRiskScoreHistory[]>> {
  try {
    console.log('Fetching last 2 scores by disease for user:', userId);
    
    const { data, error } = await supabase
      .from('ai_risk_score_history')
      .select('*')
      .eq('user_id', userId)
      .order('assessment_date', { ascending: false });

    if (error) {
      console.error('Error fetching scores by disease:', error);
      throw error;
    }

    // Group by disease type and take last 2 for each
    const groupedScores: Record<string, AIRiskScoreHistory[]> = {};
    
    (data || []).forEach(score => {
      const typedScore = score as AIRiskScoreHistory;
      if (!groupedScores[typedScore.disease_type]) {
        groupedScores[typedScore.disease_type] = [];
      }
      
      if (groupedScores[typedScore.disease_type].length < 2) {
        groupedScores[typedScore.disease_type].push(typedScore);
      }
    });

    console.log('Grouped scores by disease:', Object.keys(groupedScores));
    return groupedScores;
  } catch (error) {
    console.error('Error in getLastThreeScoresByDisease:', error);
    return {};
  }
}
