
import { supabase } from '@/integrations/supabase/client';

export const fetchCOPDData = async (userId: string) => {
  console.log('Starting COPD data availability check for user:', userId);

  // Fetch data from available tables in the schema
  const [
    socialHistoryData,
    healthPrescreeningData,
    occupationEnvironmentData,
    diagnosesData,
    medicationsData,
    immunizationsData,
    encountersData,
    clinicalNotesData,
    allergiesData,
    cancerMarkersData,
    comorbiditiesData,
    vitalSignsData
  ] = await Promise.all([
    supabase.from('social_history').select('*').eq('user_id', userId),
    supabase.from('health_prescreening').select('*').eq('user_id', userId).order('screening_date', { ascending: false }).limit(1),
    supabase.from('occupation_environment').select('*').eq('user_id', userId).order('assessment_date', { ascending: false }).limit(1),
    supabase.from('diagnoses').select('*').eq('user_id', userId),
    supabase.from('medications').select('*').eq('user_id', userId),
    supabase.from('immunizations').select('*').eq('user_id', userId),
    supabase.from('encounters').select('*').eq('user_id', userId),
    supabase.from('clinical_notes').select('*').eq('user_id', userId),
    supabase.from('allergies').select('*').eq('user_id', userId),
    supabase.from('cancer_markers').select('*').eq('user_id', userId),
    supabase.from('comorbidities').select('*').eq('user_id', userId),
    supabase.from('vital_signs').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(1)
  ]);

  // Also fetch occupation data from social_history with structured_data
  const { data: occupationSocialHistory } = await supabase
    .from('social_history')
    .select('*')
    .eq('user_id', userId)
    .eq('category', 'lifestyle')
    .eq('subcategory', 'physical_activity')
    .order('created_at', { ascending: false })
    .limit(1);

  // Combine occupation environment data
  const combinedOccupationData = [
    ...(occupationEnvironmentData.data || []),
    ...(occupationSocialHistory || [])
  ];

  console.log('COPD Data fetched:', {
    socialHistory: socialHistoryData.data?.length || 0,
    healthPrescreening: healthPrescreeningData.data?.length || 0,
    occupationEnvironment: occupationEnvironmentData.data?.length || 0,
    occupationSocialHistory: occupationSocialHistory?.length || 0,
    combinedOccupation: combinedOccupationData.length,
    diagnoses: diagnosesData.data?.length || 0,
    medications: medicationsData.data?.length || 0,
    immunizations: immunizationsData.data?.length || 0,
    encounters: encountersData.data?.length || 0,
    clinicalNotes: clinicalNotesData.data?.length || 0,
    allergies: allergiesData.data?.length || 0,
    cancerMarkers: cancerMarkersData.data?.length || 0,
    comorbidities: comorbiditiesData.data?.length || 0,
    vitalSigns: vitalSignsData.data?.length || 0
  });

  return {
    socialHistoryData: socialHistoryData.data || [],
    healthPrescreeningData: healthPrescreeningData.data || [],
    occupationEnvironmentData: combinedOccupationData,
    diagnosesData: diagnosesData.data || [],
    medicationsData: medicationsData.data || [],
    immunizationsData: immunizationsData.data || [],
    encountersData: encountersData.data || [],
    clinicalNotesData: clinicalNotesData.data || [],
    allergiesData: allergiesData.data || [],
    cancerMarkersData: cancerMarkersData.data || [],
    comorbiditiesData: comorbiditiesData.data || [],
    vitalSignsData: vitalSignsData.data || []
  };
};
