
import { supabase } from '@/integrations/supabase/client';
import { callGenericAIApi } from '@/services/genericAiApiService';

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

export async function callCVDApi(userId: string, payload: CVDRiskPayload) {
  console.log('Calling CVD API for user:', userId);
  
  // Get user's disease progression settings to check if CVD is enabled
  // SECURITY FIX: Only select non-sensitive columns — credentials stay server-side
  const { data: settings, error: settingsError } = await supabase
    .from('disease_progression_settings')
    .select('cvd, cvd_api_url')
    .eq('user_id', userId)
    .single();

  if (settingsError) {
    console.error('Failed to load disease progression settings:', settingsError);
    throw new Error('Failed to load disease progression settings');
  }

  if (!settings) {
    throw new Error('No disease progression settings found. Please configure settings first.');
  }

  // Parse CVD settings from JSON
  let cvdSettings;
  if (settings.cvd && typeof settings.cvd === 'object') {
    cvdSettings = settings.cvd;
  } else {
    cvdSettings = {
      enabled: false,
      apiUrl: settings.cvd_api_url,
    };
  }

  console.log('CVD settings loaded:', { enabled: cvdSettings.enabled, hasApiUrl: !!cvdSettings.apiUrl });

  if (!cvdSettings.enabled) {
    throw new Error('CVD assessment is not enabled. Please enable it in settings first.');
  }

  if (!cvdSettings.apiUrl) {
    throw new Error('CVD API URL is not configured. Please set the API URL in settings.');
  }

  // SECURITY FIX: No credentials passed — edge function reads them server-side
  return await callGenericAIApi(userId, 'cvd', payload);
}
