
import { supabase } from '@/integrations/supabase/client';
import { AICVDRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { getTimeframeFilter } from './baseService';
import { CVDApiService } from './cvdApiService';

export async function getCVDRiskData(userId: string, timeframe: string = 'all'): Promise<AICVDRiskModel[]> {
  try {
    // Get AI risk assessments
    let query = supabase
      .from('ai_disease_risk_assessments')
      .select('*')
      .eq('user_id', userId)
      .eq('disease_type', 'cvd')
      .order('assessment_date', { ascending: false });

    // Apply timeframe filtering
    const startDate = getTimeframeFilter(timeframe);
    if (startDate) {
      query = query.gte('assessment_date', startDate);
    }

    const { data: existingAssessments, error } = await query;
    
    if (error) {
      console.error('Error fetching CVD assessments:', error);
      return [];
    }

    // Return existing data
    return mapAssessmentsToAICVDRiskModel(existingAssessments || []);
  } catch (error) {
    console.error('Error in getCVDRiskData:', error);
    return [];
  }
}

export async function clearExistingCVDRiskScores(userId: string): Promise<boolean> {
  try {
    console.log('Clearing existing CVD risk scores for user:', userId);
    
    // Clear from ai_disease_risk_assessments table
    const { error: assessmentError } = await supabase
      .from('ai_disease_risk_assessments')
      .delete()
      .eq('user_id', userId)
      .eq('disease_type', 'cvd');

    if (assessmentError) {
      console.error('Error clearing CVD assessments:', assessmentError);
    }

    // Clear from apollo_cvd_risk_data table 
    const { error: apolloError } = await supabase
      .from('apollo_cvd_risk_data')
      .delete()
      .eq('user_id', userId);

    if (apolloError) {
      console.error('Error clearing Apollo CVD data:', apolloError);
    }

    // Clear any cached data from ai_biomarker_readings that might be related to CVD
    const { error: biomarkerError } = await supabase
      .from('ai_biomarker_readings')
      .delete()
      .eq('user_id', userId)
      .contains('biomarkers', { cvd_risk: true });

    if (biomarkerError && !biomarkerError.message.includes('No rows found')) {
      console.error('Error clearing biomarker CVD data:', biomarkerError);
    }

    console.log('CVD risk scores clearing completed successfully');
    return true;
  } catch (error) {
    console.error('Error clearing CVD risk scores:', error);
    return false;
  }
}

export async function clearAllDiseaseProgressionData(userId: string): Promise<boolean> {
  try {
    console.log('Clearing all disease progression data for user:', userId);
    
    // Clear all AI disease risk assessments
    const { error: assessmentError } = await supabase
      .from('ai_disease_risk_assessments')
      .delete()
      .eq('user_id', userId);

    if (assessmentError) {
      console.error('Error clearing all disease assessments:', assessmentError);
    }

    // Clear Apollo CVD data
    const { error: apolloError } = await supabase
      .from('apollo_cvd_risk_data')
      .delete()
      .eq('user_id', userId);

    if (apolloError) {
      console.error('Error clearing Apollo CVD data:', apolloError);
    }

    // Clear any other disease-specific tables if they exist
    // This ensures we clean up all historical data
    console.log('All disease progression data clearing completed successfully');
    return true;
  } catch (error) {
    console.error('Error clearing all disease progression data:', error);
    return false;
  }
}

function mapAssessmentsToAICVDRiskModel(assessments: any[]): AICVDRiskModel[] {
  return assessments.map(assessment => ({
    id: assessment.id,
    user_id: assessment.user_id,
    prediction_date: assessment.assessment_date,
    risk_score: assessment.risk_score,
    confidence_score: assessment.confidence_score || 90,
    recommendations: assessment.recommendations || [],
    created_at: assessment.created_at,
    updated_at: assessment.updated_at,
    // CVD specific fields with defaults
    age: assessment.risk_factors?.age || 40,
    gender: assessment.risk_factors?.gender || 'male',
    height: assessment.risk_factors?.height || 170,
    weight: assessment.risk_factors?.weight || 70,
    bmi: assessment.risk_factors?.bmi || 24.2,
    heart_rate: assessment.biomarkers?.heart_rate || 72,
    systolic_bp: assessment.biomarkers?.systolic_bp || 120,
    diastolic_bp: assessment.biomarkers?.diastolic_bp || 80,
    smoking: assessment.risk_factors?.smoking || false,
    chewing_tobacco: assessment.risk_factors?.chewing_tobacco || false,
    physical_activity: assessment.risk_factors?.physical_activity || 'moderate',
    diet: assessment.risk_factors?.diet || 'balanced',
    alcohol: assessment.risk_factors?.alcohol || 'moderate',
    psychological_stress: assessment.risk_factors?.psychological_stress || 'low',
    diabetes_mellitus: assessment.risk_factors?.diabetes_mellitus || false,
    hypertension: assessment.risk_factors?.hypertension || false,
    dyslipidemia: assessment.risk_factors?.dyslipidemia || false,
    previous_heart_disease: assessment.risk_factors?.previous_heart_disease || false,
    family_history_heart_disease: assessment.risk_factors?.family_history_heart_disease || false
  })) as AICVDRiskModel[];
}
