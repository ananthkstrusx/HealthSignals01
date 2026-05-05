import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DiseaseTypeSettings } from '@/types/diseaseProgression';

// Define a type that matches the expected JSON structure
interface DiseaseConfig {
  enabled: boolean;
  apiKey: string | null;
  apiUrl: string | null;
  oauthPassword: string | null;
}

export function useEnableAllDiseases() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [success, setSuccess] = useState(false);

  const enableAllDiseases = async () => {
    if (!user?.id) {
      setError(new Error('User must be authenticated to enable disease models'));
      return false;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Check if settings exist for the user
      const { data: existingSettings, error: checkError } = await supabase
        .from('disease_progression_settings')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        throw new Error(`Error checking settings: ${checkError.message}`);
      }

      // Create default configuration for all disease models
      const defaultConfig = {
        enabled: true,
        apiKey: null,
        apiUrl: null,
        oauthPassword: null
      };

      // If settings already exist, update them
      if (existingSettings) {
        const { error: updateError } = await supabase
          .from('disease_progression_settings')
          .update({
            cvd: defaultConfig,
            liver: defaultConfig,
            prediabetes: defaultConfig,
            copd: defaultConfig,
            ckd: defaultConfig,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (updateError) {
          throw new Error(`Error enabling disease models: ${updateError.message}`);
        }
      } 
      // Otherwise, insert new settings
      else {
        const { error: insertError } = await supabase
          .from('disease_progression_settings')
          .insert({
            user_id: user.id,
            cvd: defaultConfig,
            liver: defaultConfig,
            prediabetes: defaultConfig,
            copd: defaultConfig,
            ckd: defaultConfig
          });

        if (insertError) {
          throw new Error(`Error enabling disease models: ${insertError.message}`);
        }
      }

      setSuccess(true);
      return true;
    } catch (err: any) {
      setError(err);
      console.error('Error enabling all disease models:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    enableAllDiseases,
    loading,
    error,
    success
  };
}
