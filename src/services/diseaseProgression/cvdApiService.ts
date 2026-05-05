import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './baseService';
import { callGenericAIApi } from '@/services/genericAiApiService';

export interface CVDApiResponse {
  risk_score: number;
  confidence_score?: number;
  risk_level?: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations?: string[];
  biomarkers?: Record<string, any>;
  risk_factors?: Record<string, any>;
}

export class CVDApiService extends BaseService {
  private static lastApiCallTime: number = 0;
  private static readonly API_CALL_COOLDOWN = 30000; // 30 seconds cooldown

  async fetchCVDRiskFromAPI(userId: string): Promise<CVDApiResponse | null> {
    try {
      // Prevent rapid repeated API calls
      const now = Date.now();
      if (now - CVDApiService.lastApiCallTime < CVDApiService.API_CALL_COOLDOWN) {
        console.log('CVD API call skipped due to cooldown period');
        return null;
      }

      // Get user settings — only check if enabled and configured
      const settings = await this.loadSettings(userId);
      if (!settings?.cvd?.enabled || !settings.cvd.apiUrl) {
        console.log('CVD API not configured or not enabled');
        return null;
      }

      CVDApiService.lastApiCallTime = now;

      // Get user's latest health data for the API call
      const healthData = await this.getUserHealthData(userId);
      
      const payload = {
        timestamp: new Date().toISOString(),
        ...healthData
      };

      console.log(`Fetching CVD risk from API`);

      // SECURITY FIX: No credentials passed — edge function reads them server-side
      const result = await callGenericAIApi(
        userId,
        'cvd',
        payload
      );

      if (!result.success) {
        console.error('CVD API call failed:', result.error);
        return null;
      }

      const apiData = result.data?.apiResponse || result.data;
      console.log('CVD API Response:', apiData);

      // Update settings with last sync time
      await this.updateSettings(userId, {
        cvd: {
          ...settings.cvd,
          lastSync: new Date().toISOString()
        }
      } as any);

      return {
        risk_score: apiData.risk_score || apiData.score || 0,
        confidence_score: apiData.confidence_score || apiData.confidence || 90,
        risk_level: apiData.risk_level || this.calculateRiskLevel(apiData.risk_score || apiData.score || 0),
        recommendations: apiData.recommendations || [],
        biomarkers: apiData.biomarkers || {},
        risk_factors: apiData.risk_factors || {}
      };

    } catch (error) {
      console.error('Error fetching CVD risk from API:', error);
      return null;
    }
  }

  async storeCVDRiskAssessment(userId: string, apiResponse: CVDApiResponse): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('ai_disease_risk_assessments')
        .insert({
          user_id: userId,
          disease_type: 'cvd',
          risk_score: apiResponse.risk_score,
          confidence_score: apiResponse.confidence_score,
          risk_level: apiResponse.risk_level,
          recommendations: apiResponse.recommendations || [],
          biomarkers: apiResponse.biomarkers || {},
          risk_factors: apiResponse.risk_factors || {},
          model_version: 'CVD-API-v1.0',
          assessment_date: new Date().toISOString()
        });

      if (error) {
        console.error('Error storing CVD risk assessment:', error);
        return false;
      }

      console.log('CVD risk assessment stored successfully');
      return true;
    } catch (error) {
      console.error('Error storing CVD risk assessment:', error);
      return false;
    }
  }

  private async getUserHealthData(userId: string): Promise<Record<string, any>> {
    try {
      // Get the latest health data from various tables
      const [profileData, vitalSigns, bloodWork, bodyMeasurements] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('vital_signs').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
        supabase.from('blood_work').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1),
        supabase.from('body_measurements').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1)
      ]);

      const profile = profileData.data;
      const latestVitals = vitalSigns.data?.[0];
      const latestBloodWork = bloodWork.data?.[0];
      const latestBodyMeasurements = bodyMeasurements.data?.[0];

      // Prepare CVD-specific data payload
      return {
        age: profile?.age || 40,
        gender: profile?.gender || 'male',
        height: latestBodyMeasurements?.height || profile?.height || 170,
        weight: latestBodyMeasurements?.weight || profile?.weight || 70,
        bmi: latestBodyMeasurements?.bmi || profile?.bmi || 24.2,
        heart_rate: latestVitals?.heart_rate || profile?.heart_rate || 72,
        systolic_bp: latestVitals?.blood_pressure_systolic || profile?.systolic_bp || 120,
        diastolic_bp: latestVitals?.blood_pressure_diastolic || profile?.diastolic_bp || 80,
        total_cholesterol: latestBloodWork?.total_cholesterol || 200,
        hdl: latestBloodWork?.hdl || 45,
        ldl: latestBloodWork?.ldl || 130,
        triglycerides: latestBloodWork?.triglycerides || 150,
        glucose_level: latestBloodWork?.glucose_level || 90,
        // Add default values for other CVD risk factors
        smoking: false,
        chewing_tobacco: false,
        physical_activity: 'moderate',
        diet: 'balanced',
        alcohol: 'moderate',
        psychological_stress: 'low',
        diabetes_mellitus: false,
        hypertension: (latestVitals?.blood_pressure_systolic || profile?.systolic_bp || 120) > 140,
        dyslipidemia: (latestBloodWork?.total_cholesterol || 200) > 240,
        previous_heart_disease: false,
        family_history_heart_disease: false
      };
    } catch (error) {
      console.error('Error getting user health data:', error);
      // Return default values if data fetch fails
      return {
        age: 40,
        gender: 'male',
        height: 170,
        weight: 70,
        bmi: 24.2,
        heart_rate: 72,
        systolic_bp: 120,
        diastolic_bp: 80,
        smoking: false,
        chewing_tobacco: false,
        physical_activity: 'moderate',
        diet: 'balanced',
        alcohol: 'moderate',
        psychological_stress: 'low',
        diabetes_mellitus: false,
        hypertension: false,
        dyslipidemia: false,
        previous_heart_disease: false,
        family_history_heart_disease: false
      };
    }
  }
}
