
export function convertSupabaseDataToBiomarkerReading(data: any): any {
  return {
    id: data.id,
    user_id: data.user_id,
    scan_date: data.scan_date,
    biomarkers: typeof data.biomarkers === 'object' ? {
      ...data.biomarkers,
      // Map fallbacks for common field mismatches
      hydration: data.biomarkers?.hydration || data.biomarkers?.hydration_percentage,
      stress_level: data.biomarkers?.stress_level || data.risk_scores?.stress_level,
      fatigue: data.biomarkers?.fatigue || data.research_biomarkers?.fatigue
    } : {},
    research_biomarkers: typeof data.research_biomarkers === 'object' ? data.research_biomarkers : {},
    vitals: typeof data.vitals === 'object' ? {
      ...data.vitals,
      hydration_percentage: data.vitals?.hydration_percentage || data.biomarkers?.hydration_percentage
    } : {},
    risk_scores: typeof data.risk_scores === 'object' ? {
      ...data.risk_scores,
      stress_level: data.risk_scores?.stress_level || data.biomarkers?.stress_level
    } : {},
    confidence_score: data.confidence_score || 85,
    notes: data.notes || '',
    od_values: typeof data.od_values === 'object' ? data.od_values : {},
    ecg_data: typeof data.ecg_data === 'object' ? data.ecg_data : {},
    scan_type: data.scan_type || 'spectral_rPPG',
    scan_duration: data.scan_duration || 60,
    synthetic_profile: typeof data.synthetic_profile === 'object' ? data.synthetic_profile : {},
    proprietary_formulae: typeof data.proprietary_formulae === 'object' ? data.proprietary_formulae : {},
    time_context_metadata: typeof data.time_context_metadata === 'object' ? data.time_context_metadata : null
  };
}
