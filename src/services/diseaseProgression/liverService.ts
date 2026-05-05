
import { supabase } from '@/integrations/supabase/client';
import { AILiverRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { getTimeframeFilter } from './baseService';
import { fetchRiskAssessments, generateSyntheticRiskData } from '@/services/riskAssessmentService';

export async function getLiverRiskData(userId: string, timeframe: string = 'all'): Promise<AILiverRiskModel[]> {
  try {
    // First check if we have risk assessment data
    const riskAssessments = await fetchRiskAssessments(userId, 'liver');
    
    if (riskAssessments.length === 0) {
      // Generate synthetic data if none exists
      await generateSyntheticRiskData(userId);
      // Fetch again after generating
      const newAssessments = await fetchRiskAssessments(userId, 'liver');
      
      return newAssessments.map(assessment => ({
        id: assessment.id,
        user_id: assessment.user_id,
        prediction_date: assessment.created_at,
        risk_score: assessment.risk_score,
        confidence_score: assessment.confidence_score,
        recommendations: assessment.recommendations?.recommendations || [],
        created_at: assessment.created_at,
        updated_at: assessment.updated_at,
        // Liver specific fields with default values
        age: 40,
        gender: 'male',
        height: 170,
        weight: 70,
        bmi: 24.2,
        diabetes_mellitus: false,
        dyslipidemia: false,
        hypertension: false,
        fatty_liver_disease: false,
        liver_disease_history: false,
        alcohol_consumption: 'moderate',
        alt: 35,
        ast: 32,
        alkaline_phosphatase: 85,
        total_bilirubin: 1.0,
        albumin: 4.0,
        total_protein: 7.0,
        total_cholesterol: 200,
        ldl_cholesterol: 120,
        platelet_count: 250
      })) as AILiverRiskModel[];
    }

    // Apply timeframe filtering if needed
    const startDate = getTimeframeFilter(timeframe);
    let filteredAssessments = riskAssessments;
    
    if (startDate) {
      filteredAssessments = riskAssessments.filter(assessment => 
        new Date(assessment.created_at) >= new Date(startDate)
      );
    }

    return filteredAssessments.map(assessment => ({
      id: assessment.id,
      user_id: assessment.user_id,
      prediction_date: assessment.created_at,
      risk_score: assessment.risk_score,
      confidence_score: assessment.confidence_score,
      recommendations: assessment.recommendations?.recommendations || [],
      created_at: assessment.created_at,
      updated_at: assessment.updated_at,
      // Liver specific fields with default values
      age: 40,
      gender: 'male',
      height: 170,
      weight: 70,
      bmi: 24.2,
      diabetes_mellitus: false,
      dyslipidemia: false,
      hypertension: false,
      fatty_liver_disease: false,
      liver_disease_history: false,
      alcohol_consumption: 'moderate',
      alt: 35,
      ast: 32,
      alkaline_phosphatase: 85,
      total_bilirubin: 1.0,
      albumin: 4.0,
      total_protein: 7.0,
      total_cholesterol: 200,
      ldl_cholesterol: 120,
      platelet_count: 250
    })) as AILiverRiskModel[];
  } catch (error) {
    console.error('Error fetching liver risk data:', error);
    return [];
  }
}
