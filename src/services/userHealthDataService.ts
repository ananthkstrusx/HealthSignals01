
import { supabase } from '@/integrations/supabase/client';

export interface UserHealthData {
  // Demographics
  age?: number;
  gender?: string;
  name?: string;
  
  // Physical measurements
  height?: number;
  weight?: number;
  bmi?: number;
  waist_circumference?: number;
  
  // Vital signs
  heart_rate?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  respiration_rate?: number;
  
  // Lab values
  fasting_glucose?: number;
  hba1c?: number;
  total_cholesterol?: number;
  hdl_cholesterol?: number;
  ldl_cholesterol?: number;
  triglycerides?: number;
  alt?: number;
  ast?: number;
  alkaline_phosphatase?: number;
  total_bilirubin?: number;
  albumin?: number;
  total_protein?: number;
  platelet_count?: number;
  
  // Medical history
  diabetes_mellitus?: boolean;
  hypertension?: boolean;
  dyslipidemia?: boolean;
  family_history_diabetes?: boolean;
  family_history_heart_disease?: boolean;
  smoking?: boolean;
  
  // Lifestyle
  physical_activity?: string;
  diet?: string;
  alcohol?: string;
}

export async function fetchUserHealthData(userId: string): Promise<UserHealthData> {
  try {
    // Fetch all relevant data in parallel
    const [
      profileResult,
      vitalSignsResult,
      bodyMeasurementsResult,
      labResultsResult,
      socialHistoryResult,
      comorbiditiesResult,
      familyHistoryResult
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('vital_signs').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
      supabase.from('body_measurements').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
      supabase.from('laboratory_results').select('*, test:test_id(*)').eq('user_id', userId).order('test_date', { ascending: false }),
      supabase.from('social_history').select('*').eq('user_id', userId),
      supabase.from('comorbidities').select('*').eq('user_id', userId),
      supabase.from('family_history').select('*').eq('user_id', userId)
    ]);

    const profile = profileResult.data;
    const latestVitals = vitalSignsResult.data?.[0];
    const latestBodyMeasurements = bodyMeasurementsResult.data?.[0];
    const labResults = labResultsResult.data || [];
    const socialHistory = socialHistoryResult.data || [];
    const comorbidities = comorbiditiesResult.data || [];
    const familyHistory = familyHistoryResult.data || [];

    // Helper function to find lab result by test name
    const findLabResult = (testNames: string[]) => {
      return labResults.find(result => 
        testNames.some(testName => 
          result.test?.name?.toLowerCase().includes(testName.toLowerCase()) ||
          testName.toLowerCase().includes(result.test?.name?.toLowerCase() || '')
        )
      );
    };

    // Calculate consistent age
    const age = profile?.age || (profile?.date_of_birth ? 
      new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear() : undefined);

    // Get consistent physical measurements (prefer body_measurements over profile)
    const height = latestBodyMeasurements?.height || profile?.height;
    const weight = latestBodyMeasurements?.weight || profile?.weight;
    const bmi = latestBodyMeasurements?.bmi || profile?.bmi || 
      (height && weight ? parseFloat((weight / ((height/100) ** 2)).toFixed(1)) : undefined);

    // Extract lab values
    const fastingGlucoseResult = findLabResult(['fasting glucose', 'glucose fasting', 'glucose', 'fasting blood glucose']);
    const hba1cResult = findLabResult(['hba1c', 'a1c', 'hemoglobin a1c']);
    const totalCholesterolResult = findLabResult(['total cholesterol', 'cholesterol total']);
    const hdlResult = findLabResult(['hdl', 'hdl cholesterol']);
    const ldlResult = findLabResult(['ldl', 'ldl cholesterol']);
    const triglyceridesResult = findLabResult(['triglycerides', 'triglyceride']);
    const altResult = findLabResult(['alt', 'alanine aminotransferase']);
    const astResult = findLabResult(['ast', 'aspartate aminotransferase']);
    const alkPhosResult = findLabResult(['alkaline phosphatase', 'alp']);
    const bilirubinResult = findLabResult(['total bilirubin', 'bilirubin total']);
    const albuminResult = findLabResult(['albumin']);
    const proteinResult = findLabResult(['total protein', 'protein total']);
    const plateletResult = findLabResult(['platelet', 'platelet count']);

    // Extract lifestyle and medical history
    const physicalActivity = socialHistory.find(h => 
      h.category === 'lifestyle' && h.subcategory === 'physical_activity'
    )?.details;
    
    const dietEntry = socialHistory.find(h => h.category === 'diet_nutrition');
    const diet = (dietEntry as any)?.structured_data?.diet_type || dietEntry?.details;
    
    const alcohol = socialHistory.find(h => 
      h.category === 'substance_use' && h.subcategory === 'alcohol'
    )?.details;
    
    const smoking = socialHistory.some(h => 
      h.category === 'substance_use' && h.subcategory === 'tobacco_smoking'
    );

    // Medical conditions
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

    // Family history
    const familyHistoryDiabetes = familyHistory.some(h => 
      h.condition?.toLowerCase().includes('diabetes')
    );
    
    const familyHistoryHeartDisease = familyHistory.some(h => 
      h.condition?.toLowerCase().includes('heart') || 
      h.condition?.toLowerCase().includes('cardiac') ||
      h.condition?.toLowerCase().includes('coronary')
    );

    return {
      // Demographics
      age,
      gender: profile?.gender,
      name: profile?.first_name && profile?.last_name ? 
        `${profile.first_name} ${profile.last_name}` : undefined,
      
      // Physical measurements
      height,
      weight,
      bmi,
      waist_circumference: latestBodyMeasurements?.waist_circumference,
      
      // Vital signs
      heart_rate: latestVitals?.heart_rate,
      systolic_bp: latestVitals?.blood_pressure_systolic,
      diastolic_bp: latestVitals?.blood_pressure_diastolic,
      respiration_rate: latestVitals?.respiratory_rate,
      
      // Lab values
      fasting_glucose: fastingGlucoseResult?.numeric_value,
      hba1c: hba1cResult?.numeric_value,
      total_cholesterol: totalCholesterolResult?.numeric_value,
      hdl_cholesterol: hdlResult?.numeric_value,
      ldl_cholesterol: ldlResult?.numeric_value,
      triglycerides: triglyceridesResult?.numeric_value,
      alt: altResult?.numeric_value,
      ast: astResult?.numeric_value,
      alkaline_phosphatase: alkPhosResult?.numeric_value,
      total_bilirubin: bilirubinResult?.numeric_value,
      albumin: albuminResult?.numeric_value,
      total_protein: proteinResult?.numeric_value,
      platelet_count: plateletResult?.numeric_value,
      
      // Medical history
      diabetes_mellitus: diabetesMellitus,
      hypertension,
      dyslipidemia,
      family_history_diabetes: familyHistoryDiabetes,
      family_history_heart_disease: familyHistoryHeartDisease,
      smoking,
      
      // Lifestyle
      physical_activity: physicalActivity,
      diet,
      alcohol
    };
  } catch (error) {
    console.error('Error fetching user health data:', error);
    return {};
  }
}
