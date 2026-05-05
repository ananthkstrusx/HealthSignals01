/**
 * @deprecated This module is deprecated.
 * ai_biomarker_readings table has been migrated to acuvital_scans + acuvital_outputs.
 * New scans should use the AcuVital pipeline directly.
 */

import { supabase } from "@/integrations/supabase/client";

/**
 * @deprecated Use AcuVital pipeline instead. This function is a no-op stub.
 */
export async function persistBiomarkerResultsToSupabase(
  userId: string,
  values: any,
  options: { formulaVersion?: string; calibrationProfile?: any; fitzType?: string } = {}
): Promise<{ data: any; error: any }> {
  console.warn('[DEPRECATED] persistBiomarkerResultsToSupabase: ai_biomarker_readings table has been migrated. Use AcuVital pipeline.');
  
  return { 
    data: null, 
    error: { 
      message: 'DEPRECATED: Use AcuVital pipeline for scan persistence. ai_biomarker_readings table has been migrated.' 
    } 
  };
}

/**
 * Persist wellness scores - this remains functional as it uses a different table
 */
export async function persistWellnessScoreToSupabase(
  userId: string,
  overallScore: number,
  serviceScores: Record<string, any>,
  calculationMetadata: Record<string, any>
) {
  const getScoreCategory = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Good';
    if (score >= 70) return 'Fair';
    if (score >= 60) return 'Poor';
    return 'Critical';
  };

  const { data, error } = await supabase
    .from('ai_wellbeing_scores')
    .insert({
      user_id: userId,
      overall_score: overallScore,
      score_category: getScoreCategory(overallScore),
      risk_level: overallScore >= 80 ? 'Low' : overallScore >= 60 ? 'Medium' : 'High',
      ai_module_scores: serviceScores,
      clinical_module_scores: {},
      weighted_contributions: {},
      correlation_adjustments: {},
      personalized_insights: [],
      improvement_recommendations: [],
      calculation_metadata: calculationMetadata
    })
    .select()
    .single();

  return { data, error };
}
