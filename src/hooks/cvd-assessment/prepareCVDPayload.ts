
import { supabase } from '@/integrations/supabase/client';

interface CVDRiskPayload {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  heart_rate: number;
  systolic_bp: number;
  diastolic_bp: number;
  smoking: boolean;
  chewing_tobacco: boolean;
  physical_activity: string;
  diet: string;
  alcohol: string;
  psychological_stress: string;
  diabetes_mellitus: boolean;
  hypertension: boolean;
  dyslipidemia: boolean;
  previous_heart_disease: boolean;
  family_history_heart_disease: boolean;
}

export async function prepareCVDPayload(userId: string): Promise<CVDRiskPayload> {
  // Get latest user data from various tables
  const [profileResult, vitalsResult, bodyMeasurementsResult, socialHistoryResult, comorbiditiesResult, familyHistoryResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('vital_signs').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
    supabase.from('body_measurements').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
    supabase.from('social_history').select('*').eq('user_id', userId),
    supabase.from('comorbidities').select('*').eq('user_id', userId),
    supabase.from('family_history').select('*').eq('user_id', userId)
  ]);

  const profile = profileResult.data;
  const latestVitals = vitalsResult.data?.[0];
  const latestBodyMeasurements = bodyMeasurementsResult.data?.[0];
  const socialHistory = socialHistoryResult.data || [];
  const comorbidities = comorbiditiesResult.data || [];
  const familyHistory = familyHistoryResult.data || [];

  if (!profile) {
    throw new Error('Profile data not found');
  }

  // Calculate age
  const age = profile.age || (profile.date_of_birth ? 
    new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear() : 35);

  // Get measurements
  const weight = latestBodyMeasurements?.weight || profile.weight || 70;
  const height = latestBodyMeasurements?.height || profile.height || 170;
  const bmi = latestBodyMeasurements?.bmi || profile.bmi || (weight / ((height/100) ** 2));

  // Get vitals
  const heartRate = latestVitals?.heart_rate || 72;
  const systolicBp = latestVitals?.blood_pressure_systolic || 120;
  const diastolicBp = latestVitals?.blood_pressure_diastolic || 80;

  // Check lifestyle factors
  const smoking = socialHistory.some(h => 
    h.category === 'substance_use' && h.subcategory === 'tobacco_smoking'
  );
  
  const physicalActivity = socialHistory.find(h => 
    h.category === 'lifestyle' && h.subcategory === 'physical_activity'
  )?.details || 'moderate';

  const dietEntry = socialHistory.find(h => h.category === 'diet_nutrition');
  const diet = (dietEntry as any)?.structured_data?.diet_type || dietEntry?.details || 'balanced';
  
  const alcohol = socialHistory.some(h => 
    h.category === 'substance_use' && h.subcategory === 'alcohol'
  ) ? 'Yes' : 'No';

  // Check medical conditions
  const diabetesMellitus = comorbidities.some(c => 
    c.name?.toLowerCase().includes('diabetes')
  );

  const hypertension = comorbidities.some(c => 
    c.name?.toLowerCase().includes('hypertension')
  );

  const dyslipidemia = comorbidities.some(c => 
    c.name?.toLowerCase().includes('dyslipidemia') || 
    c.name?.toLowerCase().includes('cholesterol')
  );

  const previousHeartDisease = comorbidities.some(c => 
    c.name?.toLowerCase().includes('heart') || 
    c.name?.toLowerCase().includes('cardiac') ||
    c.name?.toLowerCase().includes('coronary')
  );

  const familyHistoryHeartDisease = familyHistory.some(h => 
    h.condition?.toLowerCase().includes('heart') || 
    h.condition?.toLowerCase().includes('cardiac') ||
    h.condition?.toLowerCase().includes('coronary')
  );

  return {
    age,
    gender: profile.gender || 'male',
    height,
    weight,
    bmi: parseFloat(bmi.toFixed(1)),
    heart_rate: heartRate,
    systolic_bp: systolicBp,
    diastolic_bp: diastolicBp,
    smoking,
    chewing_tobacco: false,
    physical_activity: physicalActivity,
    diet,
    alcohol,
    psychological_stress: 'low',
    diabetes_mellitus: diabetesMellitus,
    hypertension,
    dyslipidemia,
    previous_heart_disease: previousHeartDisease,
    family_history_heart_disease: familyHistoryHeartDisease
  };
}
