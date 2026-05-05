
import { supabase } from '@/integrations/supabase/client';

export interface AIRiskAssessment {
  id: string;
  user_id: string;
  disease_type: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd';
  risk_score: number;
  confidence_score?: number;
  risk_level?: 'low' | 'moderate' | 'high' | 'very_high';
  risk_factors?: Record<string, any>;
  biomarkers?: Record<string, any>;
  recommendations?: string[];
  model_version?: string;
  assessment_date: string;
  created_at: string;
  updated_at: string;
}

export const createAIRiskAssessment = async (
  userId: string,
  diseaseType: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd',
  riskScore: number,
  options: {
    confidenceScore?: number;
    riskLevel?: 'low' | 'moderate' | 'high' | 'very_high';
    riskFactors?: Record<string, any>;
    biomarkers?: Record<string, any>;
    recommendations?: string[];
    modelVersion?: string;
  } = {}
): Promise<AIRiskAssessment | null> => {
  try {
    const { data, error } = await supabase
      .from('ai_disease_risk_assessments')
      .insert({
        user_id: userId,
        disease_type: diseaseType,
        risk_score: riskScore,
        confidence_score: options.confidenceScore || 85,
        risk_level: options.riskLevel || 'moderate',
        risk_factors: options.riskFactors || {},
        biomarkers: options.biomarkers || {},
        recommendations: options.recommendations || [],
        model_version: options.modelVersion || `${diseaseType.toUpperCase()}-AI-v1.0`,
        assessment_date: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data as AIRiskAssessment;
  } catch (error) {
    console.error('Error creating AI risk assessment:', error);
    return null;
  }
};

export const fetchAIRiskAssessments = async (
  userId: string,
  diseaseType?: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd'
): Promise<AIRiskAssessment[]> => {
  try {
    let query = supabase
      .from('ai_disease_risk_assessments')
      .select('*')
      .eq('user_id', userId)
      .order('assessment_date', { ascending: false });

    if (diseaseType) {
      query = query.eq('disease_type', diseaseType);
    }

    const { data, error } = await query;
    
    if (error) throw error;
    return (data || []) as AIRiskAssessment[];
  } catch (error) {
    console.error('Error fetching AI risk assessments:', error);
    return [];
  }
};

export const generateSampleAIRiskAssessments = async (userId: string): Promise<boolean> => {
  try {
    const assessments = [
      {
        diseaseType: 'cvd' as const,
        riskScore: Math.floor(Math.random() * 100),
        options: {
          confidenceScore: 98,
          riskLevel: 'moderate' as const,
          riskFactors: { hypertension: true, smoking: false, family_history: true },
          biomarkers: { systolic_bp: 140, cholesterol: 220, hdl: 45 },
          recommendations: ['Reduce sodium intake', 'Increase physical activity', 'Monitor blood pressure regularly'],
          modelVersion: 'CVD-AI-v2.1'
        }
      },
      {
        diseaseType: 'liver' as const,
        riskScore: Math.floor(Math.random() * 100),
        options: {
          confidenceScore: 89,
          riskLevel: 'low' as const,
          riskFactors: { alcohol_consumption: 'moderate', fatty_liver: false, diabetes: false },
          biomarkers: { alt: 35, ast: 32, bilirubin: 1.2 },
          recommendations: ['Limit alcohol consumption', 'Maintain healthy weight', 'Regular liver function tests'],
          modelVersion: 'Liver-AI-v1.8'
        }
      },
      {
        diseaseType: 'prediabetes' as const,
        riskScore: Math.floor(Math.random() * 100),
        options: {
          confidenceScore: 96,
          riskLevel: 'moderate' as const,
          riskFactors: { family_history: true, bmi: 28.5, age: 45 },
          biomarkers: { hba1c: 5.8, fasting_glucose: 105, insulin: 15 },
          recommendations: ['Adopt low-glycemic diet', 'Increase physical activity', 'Monitor blood glucose'],
          modelVersion: 'Prediabetes-AI-v1.5'
        }
      }
    ];

    // Create multiple assessments with different dates for trending
    for (const assessment of assessments) {
      // Create current assessment
      await createAIRiskAssessment(userId, assessment.diseaseType, assessment.riskScore, assessment.options);
      
      // Create historical assessments (last 30 days)
      for (let i = 1; i <= 5; i++) {
        const pastDate = new Date();
        pastDate.setDate(pastDate.getDate() - (i * 7)); // Weekly intervals
        
        const historicalScore = Math.max(10, Math.min(90, assessment.riskScore + (Math.random() - 0.5) * 20));
        await createAIRiskAssessment(userId, assessment.diseaseType, historicalScore, {
          ...assessment.options,
          confidenceScore: Math.floor(Math.random() * 15) + 85
        });
      }
    }

    return true;
  } catch (error) {
    console.error('Error generating sample AI risk assessments:', error);
    return false;
  }
};
