
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { BiomarkerReading } from './types';

export interface RiskAssessment {
  id: string;
  user_id: string;
  biomarker_reading_id: string;
  cardiac_risk_score: number;
  cardiac_risk_level: string;
  diabetes_risk_score: number;
  diabetes_risk_level: string;
  cardiovascular_risk_score: number;
  cardiovascular_risk_level: string;
  metabolic_risk_score: number;
  metabolic_risk_level: string;
  overall_health_risk_score: number;
  overall_health_risk_level: string;
  risk_factors: Record<string, any>;
  recommendations: string[];
  created_at: string;
  updated_at: string;
}

// Helper function to format numbers to 2 decimal places
const formatToTwoDecimals = (value: number): number => {
  return Math.round(value * 100) / 100;
};

// AI-powered recommendations generator
const generateAIRecommendations = async (riskFactors: Record<string, any>, scores: any): Promise<string[]> => {
  try {
    // Create a prompt for AI analysis
    const prompt = `Based on the following health risk assessment:
    - Cardiac Risk Score: ${scores.cardiac}%
    - Diabetes Risk Score: ${scores.diabetes}%
    - Risk Factors: ${JSON.stringify(riskFactors)}
    
    Provide 3-5 specific, actionable health recommendations. Focus on evidence-based interventions.`;

    // For now, we'll use a fallback recommendation system
    // In production, this could be enhanced with actual AI API calls
    const recommendations = generateFallbackRecommendations(riskFactors, scores);
    
    return recommendations;
  } catch (error) {
    console.error('Error generating AI recommendations:', error);
    return generateFallbackRecommendations(riskFactors, scores);
  }
};

const generateFallbackRecommendations = (riskFactors: Record<string, any>, scores: any): string[] => {
  const recommendations: string[] = [];
  
  // High-priority recommendations based on risk factors
  if (riskFactors.hypertensiveCrisis) {
    recommendations.push('🚨 URGENT: Seek immediate emergency medical care for hypertensive crisis');
  }
  
  if (riskFactors.diabetes) {
    recommendations.push('📋 Schedule immediate endocrinologist consultation for diabetes management');
    recommendations.push('🍎 Implement strict carbohydrate counting and glucose monitoring regimen');
  }
  
  if (riskFactors.stage2Hypertension) {
    recommendations.push('💊 Consult physician for antihypertensive medication evaluation');
    recommendations.push('🧂 Reduce sodium intake to <1500mg daily (DASH diet recommended)');
  }
  
  if (riskFactors.highCholesterol) {
    recommendations.push('🥗 Adopt Mediterranean diet pattern with emphasis on omega-3 fatty acids');
    recommendations.push('🏃‍♂️ Increase aerobic exercise to 150 minutes/week moderate intensity');
  }
  
  if (riskFactors.chronicStress) {
    recommendations.push('🧘‍♀️ Implement daily stress reduction techniques (meditation, deep breathing)');
    recommendations.push('😴 Optimize sleep hygiene - aim for 7-9 hours quality sleep nightly');
  }
  
  // General wellness recommendations
  if (recommendations.length === 0) {
    recommendations.push('✅ Maintain current healthy biomarker levels through consistent lifestyle');
    recommendations.push('📊 Continue regular health monitoring every 3-6 months');
    recommendations.push('🏃‍♀️ Maintain regular physical activity 150+ minutes per week');
  }
  
  return recommendations.slice(0, 5); // Limit to 5 recommendations
};

export const useRiskAssessments = (userId?: string) => {
  const [latestRiskAssessment, setLatestRiskAssessment] = useState<RiskAssessment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLatestRiskAssessment = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('biomarker_risk_assessments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching latest risk assessment:', error);
        return;
      }

      setLatestRiskAssessment(data as RiskAssessment);
    } catch (error) {
      console.error('Error in fetchLatestRiskAssessment:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const calculateAndSaveRiskAssessment = useCallback(async (
    biomarkerReading: BiomarkerReading
  ): Promise<RiskAssessment | null> => {
    if (!userId || !biomarkerReading.id) {
      return null;
    }

    try {
      const riskAssessment = await calculateRiskScores(biomarkerReading);
      
      const { data, error } = await supabase
        .from('biomarker_risk_assessments')
        .insert({
          user_id: userId,
          biomarker_reading_id: biomarkerReading.id,
          ...riskAssessment
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving risk assessment:', error);
        return null;
      }

      const savedAssessment = data as RiskAssessment;
      setLatestRiskAssessment(savedAssessment);
      return savedAssessment;
    } catch (error) {
      console.error('Error in calculateAndSaveRiskAssessment:', error);
      return null;
    }
  }, [userId]);

  useEffect(() => {
    fetchLatestRiskAssessment();
  }, [fetchLatestRiskAssessment]);

  return {
    latestRiskAssessment,
    isLoading,
    calculateAndSaveRiskAssessment,
    refetchRiskAssessment: fetchLatestRiskAssessment
  };
};

async function calculateRiskScores(reading: BiomarkerReading) {
  const biomarkers = reading.biomarkers || {};
  const vitals = reading.vitals || {};

  // Initialize risk scores and factors
  let cardiacScore = 0;
  let diabetesScore = 0;
  const riskFactors: Record<string, any> = {};

  console.log('Calculating risk scores with data:', { vitals, biomarkers });

  // === CARDIAC RISK ASSESSMENT ===
  
  // Heart Rate Analysis (AHA/ACC Guidelines)
  const heartRate = vitals.heart_rate || biomarkers.heart_rate || 70;
  if (heartRate > 100) {
    cardiacScore += 25;
    riskFactors.tachycardia = true;
  } else if (heartRate < 50) {
    cardiacScore += 15;
    riskFactors.bradycardia = true;
  }

  // Blood Pressure Analysis (2017 AHA/ACC Guidelines)
  const systolic = vitals.systolic_bp || biomarkers.systolic_bp || 120;
  const diastolic = vitals.diastolic_bp || biomarkers.diastolic_bp || 80;
  
  console.log('BP Analysis:', { systolic, diastolic });
  
  if (systolic >= 180 || diastolic >= 120) {
    cardiacScore += 40;
    riskFactors.hypertensiveCrisis = true;
  } else if (systolic >= 140 || diastolic >= 90) {
    cardiacScore += 30;
    riskFactors.stage2Hypertension = true;
  } else if (systolic >= 130 || diastolic >= 80) {
    cardiacScore += 15;
    riskFactors.stage1Hypertension = true;
  } else if (systolic < 90 || diastolic < 60) {
    cardiacScore += 10;
    riskFactors.hypotension = true;
  }

  // Cholesterol Analysis (ATP IV Guidelines - US) - Fixed property name
  const cholesterol = biomarkers.total_cholesterol || 180;
  console.log('Cholesterol Analysis:', { cholesterol });
  
  if (cholesterol >= 240) {
    cardiacScore += 25;
    riskFactors.highCholesterol = true;
  } else if (cholesterol >= 200) {
    cardiacScore += 15;
    riskFactors.borderlineHighCholesterol = true;
  }

  // HRV Analysis (Autonomic Function)
  const hrv = vitals.hrv || biomarkers.hrv || 35;
  if (hrv < 20) {
    cardiacScore += 15;
    riskFactors.lowHRV = true;
  }

  // === DIABETES RISK ASSESSMENT ===
  
  // HbA1c Analysis (ADA 2023 Guidelines) - Fixed property name
  const hbA1c = biomarkers.hbA1c || 5.5;
  console.log('HbA1c Analysis:', { hbA1c });
  
  if (hbA1c >= 6.5) {
    diabetesScore += 50;
    riskFactors.diabetes = true;
  } else if (hbA1c >= 5.7) {
    diabetesScore += 30;
    riskFactors.prediabetes = true;
  }

  // Glucose Analysis (ADA Guidelines) - Fixed property name
  const glucose = biomarkers.blood_glucose || 90;
  console.log('Glucose Analysis:', { glucose });
  
  if (glucose >= 200) {
    diabetesScore += 40;
    riskFactors.severeHyperglycemia = true;
  } else if (glucose >= 140) {
    diabetesScore += 25;
    riskFactors.impairedGlucoseTolerance = true;
  } else if (glucose >= 100) {
    diabetesScore += 15;
    riskFactors.impairedFastingGlucose = true;
  }

  // === CARDIOVASCULAR RISK ===
  // Composite score using validated risk factors
  let cardiovascularScore = (cardiacScore * 0.7) + (diabetesScore * 0.3);
  
  // Stress Level Impact
  const stress = biomarkers.stress_level || 20;
  if (stress > 60) {
    cardiovascularScore += 15;
    riskFactors.chronicStress = true;
  }

  // === METABOLIC RISK ===
  let metabolicScore = diabetesScore;
  
  // Metabolic syndrome components (ATP III/AHA Guidelines)
  if (systolic >= 130 || diastolic >= 85) metabolicScore += 10;
  if (glucose >= 100) metabolicScore += 15;
  if (cholesterol >= 200) metabolicScore += 10;

  // === OVERALL HEALTH RISK ===
  const overallScore = Math.min(
    (cardiacScore * 0.35 + diabetesScore * 0.25 + cardiovascularScore * 0.25 + metabolicScore * 0.15), 
    100
  );

  // Risk level classification based on clinical evidence
  const getLevel = (score: number): string => {
    if (score >= 60) return 'High';
    if (score >= 35) return 'Moderate';
    if (score >= 15) return 'Low-Moderate';
    return 'Low';
  };

  // Format all scores to 2 decimal places
  const formattedScores = {
    cardiac: formatToTwoDecimals(cardiacScore),
    diabetes: formatToTwoDecimals(diabetesScore),
    cardiovascular: formatToTwoDecimals(cardiovascularScore),
    metabolic: formatToTwoDecimals(metabolicScore),
    overall: formatToTwoDecimals(overallScore)
  };

  // Generate AI-powered recommendations
  const recommendations = await generateAIRecommendations(riskFactors, formattedScores);

  const results = {
    cardiac_risk_score: formattedScores.cardiac,
    cardiac_risk_level: getLevel(formattedScores.cardiac),
    diabetes_risk_score: formattedScores.diabetes,
    diabetes_risk_level: getLevel(formattedScores.diabetes),
    cardiovascular_risk_score: formattedScores.cardiovascular,
    cardiovascular_risk_level: getLevel(formattedScores.cardiovascular),
    metabolic_risk_score: formattedScores.metabolic,
    metabolic_risk_level: getLevel(formattedScores.metabolic),
    overall_health_risk_score: formattedScores.overall,
    overall_health_risk_level: getLevel(formattedScores.overall),
    risk_factors: riskFactors,
    recommendations: recommendations
  };

  console.log('Final Risk Assessment Results:', {
    inputData: { systolic, diastolic, heartRate, cholesterol, hbA1c, glucose, stress },
    scores: formattedScores,
    riskFactors: results.risk_factors,
    recommendations: results.recommendations
  });

  return results;
}
