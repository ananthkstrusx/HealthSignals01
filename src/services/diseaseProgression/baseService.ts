import { supabase } from '@/integrations/supabase/client';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { secureLog } from '@/utils/secureLogger';

export class BaseService {
  public async loadSettings(userId: string): Promise<any> {
    // SECURITY FIX: Only select non-sensitive columns — oauth passwords and API URLs stay server-side
    const { data, error } = await supabase
      .from('disease_progression_settings')
      .select('id, user_id, cvd, liver, prediabetes, copd, ckd, created_at, updated_at')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      secureLog.error('Error loading settings:', error);
      return null;
    }

    return data;
  }

  public async updateSettings(userId: string, updates: Partial<DiseaseProgressionSettings>): Promise<boolean> {
    try {
      // SECURITY FIX: Don't log sensitive API keys/passwords
      secureLog.log('Updating disease progression settings for user');
      
      // Create the update payload with proper structure for database
      const updatePayload: any = {
        user_id: userId,
        updated_at: new Date().toISOString(),
      };

      // For each disease type in updates, set both JSON column and individual columns
      Object.keys(updates).forEach(diseaseType => {
        const setting = updates[diseaseType as keyof DiseaseProgressionSettings];
        if (typeof setting === 'object' && setting !== null) {
          // Set JSON column
          updatePayload[diseaseType] = setting;
          
          // Set individual columns for backward compatibility
          if (setting.apiUrl !== undefined) {
            updatePayload[`${diseaseType}_api_url`] = setting.apiUrl;
          }
          // SECURITY FIX: Don't log oauth passwords
          if (setting.oauthPassword !== undefined) {
            updatePayload[`${diseaseType}_oauth_password`] = setting.oauthPassword;
          }
        }
      });

      // SECURITY FIX: Don't log payload - contains sensitive credentials
      secureLog.log('Executing database update');

      // Use UPSERT to handle both insert and update cases
      const { error } = await supabase
        .from('disease_progression_settings')
        .upsert(updatePayload, {
          onConflict: 'user_id',
          ignoreDuplicates: false
        });

      if (error) {
        secureLog.error('Error updating settings:', error);
        return false;
      }

      secureLog.log('Settings updated successfully');
      return true;
    } catch (error) {
      secureLog.error('Error in updateSettings:', error);
      return false;
    }
  }

  public calculateRiskLevel(score: number): 'low' | 'moderate' | 'high' | 'very_high' {
    if (score < 25) return 'low';
    if (score < 50) return 'moderate';
    if (score < 75) return 'high';
    return 'very_high';
  }

  public getTimeframeDays(timeframe: string): number {
    switch (timeframe) {
      case 'week': return 7;
      case 'month': return 30;
      case 'year': return 365;
      default: return 0;
    }
  }
}

export function getTimeframeFilter(timeframe: string): string | null {
  const service = new BaseService();
  const days = service.getTimeframeDays(timeframe);
  if (days === 0) return null;
  
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

export async function getDiseaseProgressionSettings(userId: string): Promise<DiseaseProgressionSettings | null> {
  const service = new BaseService();
  return await service.loadSettings(userId);
}

export async function updateDiseaseProgressionSettings(
  userId: string, 
  updates: Partial<DiseaseProgressionSettings>
): Promise<boolean> {
  const service = new BaseService();
  return await service.updateSettings(userId, updates);
}

export async function getRiskAssessments(userId: string, diseaseType: string, timeframe: string = 'all') {
  let query = supabase
    .from('ai_disease_risk_assessments')
    .select('*')
    .eq('user_id', userId)
    .eq('disease_type', diseaseType)
    .order('assessment_date', { ascending: false });

  const startDate = getTimeframeFilter(timeframe);
  if (startDate) {
    query = query.gte('assessment_date', startDate);
  }

  const { data, error } = await query;
  
  if (error) {
    secureLog.error('Error fetching risk assessments:', error);
    return [];
  }

  return data || [];
}