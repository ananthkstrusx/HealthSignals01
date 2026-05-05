import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth/AuthProvider';

export interface LLMConfig {
  id?: string;
  user_id?: string;
  model_type: 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo';
  temperature: number;
  max_tokens: number;
  top_p: number;
  system_prompt: string;
  config_metadata?: any;
  is_active?: boolean;
}

export const useNeuropsychLLMConfig = (modelType: 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo') => {
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();
  const userId = user?.id;

  const fetchConfig = async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('neuropsych_llm_configs')
        .select('*')
        .eq('user_id', userId)
        .eq('model_type', modelType)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setConfig({
          id: data.id,
          user_id: data.user_id,
          model_type: data.model_type as 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo',
          temperature: data.temperature,
          max_tokens: data.max_tokens,
          top_p: data.top_p,
          system_prompt: data.system_prompt,
          config_metadata: data.config_metadata,
          is_active: data.is_active
        });
      }
    } catch (error) {
      console.error('Error fetching LLM config:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (configData: Omit<LLMConfig, 'id' | 'user_id'>) => {
    if (!userId) {
      toast({
        title: "Authentication required",
        description: "Please sign in to save configurations",
        variant: "destructive"
      });
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('neuropsych_llm_configs')
        .upsert({
          user_id: userId,
          ...configData,
          model_type: modelType
        }, {
          onConflict: 'user_id,model_type'
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setConfig({
          id: data.id,
          user_id: data.user_id,
          model_type: data.model_type as 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo',
          temperature: data.temperature,
          max_tokens: data.max_tokens,
          top_p: data.top_p,
          system_prompt: data.system_prompt,
          config_metadata: data.config_metadata,
          is_active: data.is_active
        });
      }
      
      toast({
        title: "Configuration saved",
        description: `${modelType} configuration has been saved successfully`
      });
      return true;
    } catch (error) {
      console.error('Error saving LLM config:', error);
      toast({
        title: "Error saving configuration",
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    fetchConfig();
  }, [userId, modelType]);

  return {
    config,
    loading,
    saveConfig,
    refetch: fetchConfig
  };
};
