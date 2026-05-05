
import { supabase } from '@/integrations/supabase/client';
import { AIPrediabetesRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { getTimeframeFilter } from './baseService';
import { fetchRiskAssessments, generateSyntheticRiskData } from '@/services/riskAssessmentService';

export async function getPrediabetesRiskData(userId: string, timeframe: string = 'all'): Promise<AIPrediabetesRiskModel[]> {
  try {
    // First check if we have risk assessment data
    const riskAssessments = await fetchRiskAssessments(userId, 'prediabetes');
    
    if (riskAssessments.length === 0) {
      // Generate synthetic data if none exists
      await generateSyntheticRiskData(userId);
      // Fetch again after generating
      const newAssessments = await fetchRiskAssessments(userId, 'prediabetes');
      
      return newAssessments.map(assessment => ({
        id: assessment.id,
        user_id: assessment.user_id,
        prediction_date: assessment.created_at,
        risk_score: assessment.risk_score,
        confidence_score: assessment.confidence_score,
        recommendations: assessment.recommendations?.recommendations || [],
        created_at: assessment.created_at,
        updated_at: assessment.updated_at,
        // Prediabetes specific fields with default values
        age: 40,
        gender: 'male',
        height: 170,
        weight: 70,
        bmi: 24.2,
        family_history_diabetes: false,
        dyslipidemia: false,
        hypertension: false,
        alcohol_consumption: 'moderate',
        past_medical_history: [],
        symptoms: [],
        diet: 'balanced',
        physical_activity: 'moderate',
        waist_circumference: 85,
        weight_change: 0,
        hba1c: 5.7,
        fasting_glucose: 100
      })) as AIPrediabetesRiskModel[];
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
      // Prediabetes specific fields with default values
      age: 40,
      gender: 'male',
      height: 170,
      weight: 70,
      bmi: 24.2,
      family_history_diabetes: false,
      dyslipidemia: false,
      hypertension: false,
      alcohol_consumption: 'moderate',
      past_medical_history: [],
      symptoms: [],
      diet: 'balanced',
      physical_activity: 'moderate',
      waist_circumference: 85,
      weight_change: 0,
      hba1c: 5.7,
      fasting_glucose: 100
    })) as AIPrediabetesRiskModel[];
  } catch (error) {
    console.error('Error fetching prediabetes risk data:', error);
    return [];
  }
}
