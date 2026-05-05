
import { supabase } from '@/integrations/supabase/client';

export interface RiskAssessment {
  id: string;
  user_id: string;
  assessment_type: 'cvd' | 'liver' | 'prediabetes';
  risk_score: number;
  confidence_score: number;
  risk_factors: any;
  biomarkers: any;
  recommendations: any;
  source: string;
  created_at: string;
  updated_at: string;
}

export const fetchRiskAssessments = async (userId: string, assessmentType?: string): Promise<RiskAssessment[]> => {
  try {
    let query = supabase
      .from('apollo_risk_assessments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (assessmentType) {
      query = query.eq('assessment_type', assessmentType);
    }

    const { data, error } = await query;
    
    if (error) throw error;
    
    // Type assertion to ensure compatibility
    return (data || []) as RiskAssessment[];
  } catch (error) {
    console.error('Error fetching risk assessments:', error);
    return [];
  }
};

export const createRiskAssessment = async (
  userId: string,
  assessmentType: 'cvd' | 'liver' | 'prediabetes',
  riskScore: number,
  confidenceScore: number = 85,
  riskFactors: any = {},
  biomarkers: any = {},
  recommendations: any = {}
): Promise<RiskAssessment | null> => {
  try {
    const { data, error } = await supabase
      .from('apollo_risk_assessments')
      .insert({
        user_id: userId,
        assessment_type: assessmentType,
        risk_score: riskScore,
        confidence_score: confidenceScore,
        risk_factors: riskFactors,
        biomarkers: biomarkers,
        recommendations: recommendations,
        source: 'synthetic'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data as RiskAssessment;
  } catch (error) {
    console.error('Error creating risk assessment:', error);
    return null;
  }
};

export const generateSyntheticRiskData = async (userId: string): Promise<boolean> => {
  try {
    // Generate CVD risk assessment
    await createRiskAssessment(
      userId,
      'cvd',
      Math.floor(Math.random() * 100),
      85,
      { hypertension: true, smoking: false, age_factor: 'moderate' },
      { systolic_bp: 140, cholesterol: 220 },
      { recommendations: ['Reduce sodium intake', 'Increase physical activity'] }
    );

    // Generate Liver risk assessment
    await createRiskAssessment(
      userId,
      'liver',
      Math.floor(Math.random() * 100),
      80,
      { alcohol_consumption: 'moderate', fatty_liver: false },
      { alt: 35, ast: 32 },
      { recommendations: ['Limit alcohol consumption', 'Follow liver-friendly diet'] }
    );

    // Generate Prediabetes risk assessment
    await createRiskAssessment(
      userId,
      'prediabetes',
      Math.floor(Math.random() * 100),
      90,
      { family_history: true, bmi: 'elevated' },
      { hba1c: 5.8, fasting_glucose: 105 },
      { recommendations: ['Monitor blood glucose levels', 'Adopt low-glycemic diet'] }
    );

    return true;
  } catch (error) {
    console.error('Error generating synthetic risk data:', error);
    return false;
  }
};
