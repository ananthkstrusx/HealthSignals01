
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface MLTrainingConfig {
  id?: string;
  user_id: string;
  config_name: string;
  model_type: string;
  training_parameters: Record<string, any>;
  dataset_config: Record<string, any>;
  training_status: string;
  created_at?: string;
  updated_at?: string;
}

export interface MLTrainingSession {
  id?: string;
  user_id: string;
  config_id?: string;
  session_name: string;
  model_architecture: Record<string, any>;
  training_data_stats: Record<string, any>;
  training_metrics: Record<string, any>;
  validation_metrics: Record<string, any>;
  training_progress: number;
  status: string;
  started_at?: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

// Helper function to safely convert Json to Record<string, any>
const safeJsonToRecord = (json: any): Record<string, any> => {
  if (json === null || json === undefined) return {};
  if (typeof json === 'object' && !Array.isArray(json)) return json as Record<string, any>;
  return {};
};

// Helper function to transform Supabase response to our interface
const transformConfig = (data: any): MLTrainingConfig => ({
  id: data.id,
  user_id: data.user_id,
  config_name: data.config_name,
  model_type: data.model_type,
  training_parameters: safeJsonToRecord(data.training_parameters),
  dataset_config: safeJsonToRecord(data.dataset_config),
  training_status: data.training_status,
  created_at: data.created_at,
  updated_at: data.updated_at,
});

const transformSession = (data: any): MLTrainingSession => ({
  id: data.id,
  user_id: data.user_id,
  config_id: data.config_id,
  session_name: data.session_name,
  model_architecture: safeJsonToRecord(data.model_architecture),
  training_data_stats: safeJsonToRecord(data.training_data_stats),
  training_metrics: safeJsonToRecord(data.training_metrics),
  validation_metrics: safeJsonToRecord(data.validation_metrics),
  training_progress: data.training_progress,
  status: data.status,
  started_at: data.started_at,
  completed_at: data.completed_at,
  created_at: data.created_at,
  updated_at: data.updated_at,
});

export function useEcgMlTraining() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [configs, setConfigs] = useState<MLTrainingConfig[]>([]);
  const [sessions, setSessions] = useState<MLTrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConfigs = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_configs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConfigs((data || []).map(transformConfig));
    } catch (error) {
      console.error('Error fetching ML configs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load ML training configurations',
        variant: 'destructive',
      });
    }
  };

  const fetchSessions = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions((data || []).map(transformSession));
    } catch (error) {
      console.error('Error fetching ML sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load ML training sessions',
        variant: 'destructive',
      });
    }
  };

  const saveConfig = async (config: Omit<MLTrainingConfig, 'id' | 'user_id'>) => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_configs')
        .insert({
          ...config,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      const transformedData = transformConfig(data);
      setConfigs(prev => [transformedData, ...prev]);
      toast({
        title: 'Success',
        description: 'ML training configuration saved',
      });

      return transformedData;
    } catch (error) {
      console.error('Error saving ML config:', error);
      toast({
        title: 'Error',
        description: 'Failed to save ML training configuration',
        variant: 'destructive',
      });
      return null;
    }
  };

  const startTrainingSession = async (session: Omit<MLTrainingSession, 'id' | 'user_id'>) => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_sessions')
        .insert({
          ...session,
          user_id: user.id,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      const transformedData = transformSession(data);
      setSessions(prev => [transformedData, ...prev]);
      toast({
        title: 'Success',
        description: 'ML training session started',
      });

      return transformedData;
    } catch (error) {
      console.error('Error starting ML session:', error);
      toast({
        title: 'Error',
        description: 'Failed to start ML training session',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateSession = async (sessionId: string, updates: Partial<MLTrainingSession>) => {
    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_sessions')
        .update(updates)
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;

      const transformedData = transformSession(data);
      setSessions(prev => prev.map(s => s.id === sessionId ? transformedData : s));
      return transformedData;
    } catch (error) {
      console.error('Error updating ML session:', error);
      return null;
    }
  };

  useEffect(() => {
    if (user?.id) {
      Promise.all([fetchConfigs(), fetchSessions()]).finally(() => {
        setLoading(false);
      });
    }
  }, [user?.id]);

  return {
    configs,
    sessions,
    loading,
    saveConfig,
    startTrainingSession,
    updateSession,
    refreshData: () => Promise.all([fetchConfigs(), fetchSessions()]),
  };
}
