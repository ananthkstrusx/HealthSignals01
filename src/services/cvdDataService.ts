
import { supabase } from '@/integrations/supabase/client';
import { FieldAvailability } from '@/hooks/disease-progression/types';

export interface CVDRiskData {
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  heart_rate?: number;
  physical_activity?: string;
  smoking?: boolean;
  chewing_tobacco?: boolean;
  diet?: string;
  alcohol?: string;
  diabetes_mellitus?: boolean;
  hypertension?: boolean;
  dyslipidemia?: boolean;
  previous_heart_disease?: boolean;
  [key: string]: any;
}

export async function fetchCVDDataAvailability(userId: string): Promise<FieldAvailability[]> {
  try {
    const availability: FieldAvailability[] = [];

    // Get profile data
    const { data: profile } = await supabase
      .from('profiles')
      .select('age, gender, first_name, last_name, height, weight, bmi')
      .eq('id', userId)
      .single();

    // Get prescreening data
    const { data: prescreening } = await supabase
      .from('health_prescreening')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    // Get body measurements data
    const { data: bodyMeasurements } = await supabase
      .from('body_measurements')
      .select('height, weight, bmi')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    // Get social history data
    const { data: socialHistory } = await supabase
      .from('social_history')
      .select('category, subcategory, details')
      .eq('user_id', userId);

    // Get diagnoses data
    const { data: diagnoses } = await supabase
      .from('diagnoses')
      .select('name')
      .eq('user_id', userId);

    // Get family history data
    const { data: familyHistory } = await supabase
      .from('family_history')
      .select('relationship, condition')
      .eq('user_id', userId);

    // Get encounters data
    const { data: encounters } = await supabase
      .from('encounters')
      .select('reason, summary')
      .eq('user_id', userId);

    // Get occupation environment data
    const { data: occupationEnv } = await supabase
      .from('occupation_environment')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    // Build mandatory fields availability
    const mandatoryFields = [
      {
        id: 'age',
        name: 'Age',
        required: true,
        available: !!profile?.age,
        value: profile?.age,
        source: 'Patient Profile'
      },
      {
        id: 'gender',
        name: 'Gender',
        required: true,
        available: !!profile?.gender,
        value: profile?.gender,
        source: 'Patient Profile'
      },
      {
        id: 'height',
        name: 'Height',
        required: true,
        available: !!(bodyMeasurements?.[0]?.height || profile?.height),
        value: bodyMeasurements?.[0]?.height || profile?.height,
        unit: 'cm',
        source: 'Prescreening Page'
      },
      {
        id: 'weight',
        name: 'Weight',
        required: true,
        available: !!(bodyMeasurements?.[0]?.weight || profile?.weight),
        value: bodyMeasurements?.[0]?.weight || profile?.weight,
        unit: 'kg',
        source: 'Prescreening Page'
      },
      {
        id: 'bmi',
        name: 'BMI',
        required: true,
        available: !!(bodyMeasurements?.[0]?.bmi || profile?.bmi),
        value: bodyMeasurements?.[0]?.bmi || profile?.bmi,
        unit: 'kg/m²',
        source: 'Prescreening Page'
      },
      {
        id: 'blood_pressure_diastolic',
        name: 'Blood Pressure Diastolic',
        required: true,
        available: !!prescreening?.[0]?.blood_pressure_diastolic,
        value: prescreening?.[0]?.blood_pressure_diastolic,
        unit: 'mmHg',
        source: 'Prescreening Page'
      },
      {
        id: 'blood_pressure_systolic',
        name: 'Blood Pressure Systolic',
        required: true,
        available: !!prescreening?.[0]?.blood_pressure_systolic,
        value: prescreening?.[0]?.blood_pressure_systolic,
        unit: 'mmHg',
        source: 'Prescreening Page'
      },
      {
        id: 'heart_rate',
        name: 'Heart Rate Per Minute',
        required: true,
        available: !!prescreening?.[0]?.heart_rate,
        value: prescreening?.[0]?.heart_rate,
        unit: 'bpm',
        source: 'Prescreening Page'
      },
      {
        id: 'physical_activity',
        name: 'Physical Activity',
        required: true,
        available: socialHistory?.some(h => 
          h.category === 'lifestyle' && h.subcategory === 'physical_activity'
        ) || false,
        source: 'Social History - Lifestyle Page'
      },
      {
        id: 'smoking',
        name: 'Smoking Status',
        required: true,
        available: socialHistory?.some(h => 
          h.category === 'substance_use' && h.subcategory === 'tobacco_smoking'
        ) || false,
        source: 'Social History Page'
      },
      {
        id: 'chewing_tobacco',
        name: 'Chewing Tobacco',
        required: true,
        available: socialHistory?.some(h => 
          h.category === 'substance_use' && h.subcategory === 'tobacco_chewing'
        ) || false,
        source: 'Social History Page'
      },
      {
        id: 'diet',
        name: 'Diet',
        required: true,
        available: socialHistory?.some(h => h.category === 'diet_nutrition') || false,
        source: 'Social History - Diet & Nutrition Page'
      },
      {
        id: 'alcohol',
        name: 'Alcohol',
        required: true,
        available: socialHistory?.some(h => 
          h.category === 'substance_use' && h.subcategory === 'alcohol'
        ) || false,
        source: 'Social History Page'
      },
      {
        id: 'diabetes_mellitus',
        name: 'Diabetes Mellitus',
        required: true,
        available: diagnoses?.some(d => 
          d.name?.toLowerCase().includes('diabetes')
        ) || false,
        source: 'Clinical Data - Diagnoses Page'
      },
      {
        id: 'hypertension',
        name: 'Hypertension',
        required: true,
        available: diagnoses?.some(d => 
          d.name?.toLowerCase().includes('hypertension')
        ) || false,
        source: 'Clinical Data - Diagnoses Page'
      },
      {
        id: 'dyslipidemia',
        name: 'Dyslipidemia',
        required: true,
        available: diagnoses?.some(d => 
          d.name?.toLowerCase().includes('dyslipidemia') || 
          d.name?.toLowerCase().includes('cholesterol')
        ) || false,
        source: 'Clinical Data - Diagnoses Page'
      }
    ];

    // Build optional fields availability
    const optionalFields = [
      {
        id: 'name',
        name: 'Name',
        required: false,
        available: !!(profile?.first_name && profile?.last_name),
        value: profile?.first_name && profile?.last_name ? 
          `${profile.first_name} ${profile.last_name}` : undefined,
        source: 'Patient Profile Page'
      },
      {
        id: 'date_of_visit',
        name: 'Date of Visit',
        required: false,
        available: encounters && encounters.length > 0,
        source: 'Clinical Data - Encounters Page'
      },
      {
        id: 'center_id',
        name: 'Center ID',
        required: false,
        available: false,
        source: 'Not Available'
      },
      {
        id: 'pulse_rhythm',
        name: 'Pulse Rhythm',
        required: false,
        available: !!prescreening?.[0]?.notes, // Assuming pulse rhythm info might be in notes
        value: prescreening?.[0]?.notes,
        source: 'Prescreening Page'
      },
      {
        id: 'respiratory_rate',
        name: 'Rate of Respiration Per Minute',
        required: false,
        available: !!prescreening?.[0]?.respiratory_rate,
        value: prescreening?.[0]?.respiratory_rate,
        unit: 'breaths/min',
        source: 'Prescreening Page'
      },
      {
        id: 'heart_symptoms',
        name: 'Heart Related Symptoms',
        required: false,
        available: encounters?.some(e => 
          e.reason?.toLowerCase().includes('heart') || 
          e.reason?.toLowerCase().includes('cardiac') ||
          e.summary?.toLowerCase().includes('heart') ||
          e.summary?.toLowerCase().includes('cardiac')
        ) || false,
        source: 'Clinical Data - Encounters Page'
      },
      {
        id: 'psychological_stress',
        name: 'Psychological Stress',
        required: false,
        available: !!occupationEnv?.[0], // Check if occupation environment data exists
        source: 'Occupation & Environment Page'
      },
      {
        id: 'family_history_heart_disease',
        name: 'Family History of Heart Disease',
        required: false,
        available: familyHistory?.some(h => 
          h.condition?.toLowerCase().includes('heart') || 
          h.condition?.toLowerCase().includes('cardiac') ||
          h.condition?.toLowerCase().includes('coronary')
        ) || false,
        source: 'Family History Page'
      },
      {
        id: 'previous_heart_disease',
        name: 'Previous Heart Disease',
        required: false,
        available: diagnoses?.some(d => 
          d.name?.toLowerCase().includes('heart') || 
          d.name?.toLowerCase().includes('cardiac') ||
          d.name?.toLowerCase().includes('coronary')
        ) || false,
        source: 'Clinical Data - Diagnoses Page'
      }
    ];

    return [...mandatoryFields, ...optionalFields];
  } catch (error) {
    console.error('Error fetching CVD data availability:', error);
    return [];
  }
}

export async function persistCVDData(userId: string, data: CVDRiskData): Promise<{success: boolean, message?: string}> {
  try {
    console.log('Persisting CVD data for user:', userId, data);
    
    // Map the data to match the database schema exactly
    const dbData = {
      user_id: userId,
      age: data.age || 0,
      gender: data.gender || '',
      height: data.height || 0,
      weight: data.weight || 0,
      bmi: data.bmi || 0,
      heart_rate: data.heart_rate || 0,
      systolic_bp: data.systolic_bp || 0,
      diastolic_bp: data.diastolic_bp || 0,
      smoking: data.smoking || false,
      chewing_tobacco: data.chewing_tobacco || false,
      physical_activity: data.physical_activity || '',
      diet: data.diet || '',
      alcohol: data.alcohol || '',
      psychological_stress: data.psychological_stress || '',
      diabetes_mellitus: data.diabetes_mellitus || false,
      hypertension: data.hypertension || false,
      dyslipidemia: data.dyslipidemia || false,
      previous_heart_disease: data.previous_heart_disease || false,
      family_history_heart_disease: data.family_history_heart_disease || false,
      created_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('apollo_cvd_risk_data')
      .insert(dbData);

    if (error) {
      console.error('Error persisting CVD data:', error);
      return { success: false, message: error.message };
    }

    console.log('CVD data persisted successfully');
    return { success: true };
  } catch (error) {
    console.error('Error in persistCVDData:', error);
    return { success: false, message: 'An unexpected error occurred' };
  }
}
