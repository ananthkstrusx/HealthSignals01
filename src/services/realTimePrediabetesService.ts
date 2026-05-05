import { supabase } from '@/integrations/supabase/client';

interface PrediabetesRiskPayload {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  alcohol_consumption: string;
  family_history_diabetes: boolean;
  dyslipidemia: boolean;
  hypertension: boolean;
  past_medical_history: string[];
  symptoms: string[];
  diet: string;
  weight_change: number;
  waist_circumference: number;
  physical_activity: string;
  hba1c?: number;
  fasting_glucose?: number;
}

interface PrediabetesAPIResponse {
  risk_score: number;
  confidence_score: number;
  risk_level: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations: string[];
  risk_factors: Record<string, any>;
  biomarkers: Record<string, any>;
}

interface PrediabetesSettings {
  enabled: boolean;
  apiUrl: string;
  apiKey: string;
  oauthPassword: string;
}

/**
 * SECURITY FIX: Credentials are now read server-side by the edge function.
 * Client only passes disease type and payload.
 */
export async function callPrediabetesAPI(
  userId: string,
  payload: PrediabetesRiskPayload
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    console.log('Calling Prediabetes API via server-to-server', {
      payloadKeys: Object.keys(payload),
      timestamp: new Date().toISOString()
    });

    // SECURITY FIX: No credentials passed — edge function reads them server-side
    const { data, error } = await supabase.functions.invoke('disease-progression-api', {
      body: payload,
      headers: {
        'x-disease-type': 'prediabetes',
      }
    });

    console.log('Prediabetes edge function response:', { hasData: !!data, hasError: !!error });

    if (error) {
      console.error('Edge function error:', error);
      throw new Error(`Server request failed: ${error.message}`);
    }

    if (data && typeof data === 'object' && data.error && !data.success) {
      throw new Error(`Prediabetes API error (${data.statusCode || 'unknown'}): ${data.error}`);
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error calling Prediabetes API:', error);
    
    let errorMessage = 'Unknown error occurred';
    if (error instanceof Error) {
      if (error.message.includes('Failed to fetch') || error.message.includes('Failed to send a request')) {
        errorMessage = 'Network error: Unable to connect to the server.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Request timeout: The API took too long to respond.';
      } else {
        errorMessage = error.message;
      }
    }
    
    return { success: false, error: errorMessage };
  }
}

export async function generatePrediabetesAssessment(userId: string): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    // Get user's disease progression settings
    // SECURITY FIX: Only select non-sensitive columns
    const { data: settings, error: settingsError } = await supabase
      .from('disease_progression_settings')
      .select('prediabetes')
      .eq('user_id', userId)
      .single();

    if (settingsError || !settings) {
      throw new Error('Failed to load disease progression settings');
    }

    const prediabetesSettings = settings.prediabetes as unknown as PrediabetesSettings;
    if (!prediabetesSettings?.enabled || !prediabetesSettings?.apiUrl) {
      throw new Error('Prediabetes API is not properly configured');
    }

    // Get user profile data
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw new Error('Failed to load user profile');
    }

    const { data: vitalSigns } = await supabase
      .from('vital_signs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    const { data: bodyMeasurements } = await supabase
      .from('body_measurements')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    const { data: bloodWork } = await supabase
      .from('blood_work')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    const { data: socialHistory } = await supabase
      .from('social_history')
      .select('*')
      .eq('user_id', userId);

    const { data: comorbidities } = await supabase
      .from('comorbidities')
      .select('*')
      .eq('user_id', userId);

    const { data: familyHistory } = await supabase
      .from('family_history')
      .select('*')
      .eq('user_id', userId);

    const { data: symptoms } = await supabase
      .from('symptom_assessments_prescreening')
      .select('*')
      .eq('user_id', userId)
      .order('assessment_date', { ascending: false })
      .limit(1);

    const age = profile.age || new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear();
    const weight = bodyMeasurements?.[0]?.weight || profile.weight || 70;
    const height = bodyMeasurements?.[0]?.height || profile.height || 170;
    const bmi = bodyMeasurements?.[0]?.bmi || profile.bmi || (weight / ((height/100) ** 2));

    const payload: PrediabetesRiskPayload = {
      age,
      gender: profile.gender || 'male',
      height,
      weight,
      bmi,
      alcohol_consumption: socialHistory?.find(h => h.category === 'substance_use' && h.subcategory === 'alcohol')?.details || 'moderate',
      family_history_diabetes: familyHistory?.some(h => h.condition.toLowerCase().includes('diabetes')) || false,
      dyslipidemia: comorbidities?.some(c => c.name.toLowerCase().includes('dyslipidemia') || c.name.toLowerCase().includes('cholesterol')) || false,
      hypertension: comorbidities?.some(c => c.name.toLowerCase().includes('hypertension')) || false,
      past_medical_history: comorbidities?.map(c => c.name) || [],
      symptoms: symptoms?.[0]?.prediabetes_symptoms ? [symptoms[0].prediabetes_symptoms] : [],
      diet: socialHistory?.find(h => h.category === 'diet_nutrition')?.details || 'balanced',
      weight_change: bodyMeasurements?.[0]?.weight_change_amount || 0,
      waist_circumference: bodyMeasurements?.[0]?.waist_circumference || 85,
      physical_activity: socialHistory?.find(h => h.category === 'lifestyle' && h.subcategory === 'physical_activity')?.details || 'moderate',
      hba1c: bloodWork?.[0]?.a1c || undefined,
      fasting_glucose: bloodWork?.[0]?.glucose_level || undefined
    };

    // SECURITY FIX: No credentials passed — edge function reads them server-side
    return await callPrediabetesAPI(userId, payload);
  } catch (error) {
    console.error('Error generating prediabetes assessment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}
