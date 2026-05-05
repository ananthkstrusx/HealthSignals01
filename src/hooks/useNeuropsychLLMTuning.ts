
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

type SupabaseSession = Database['public']['Tables']['neuropsych_llm_tuning_sessions']['Row'];

export interface NeuropsychLLMTuningSession {
  id?: string;
  user_id: string;
  session_name: string;
  model_type: 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo' | 'orchestration';
  tuning_config: Record<string, any>;
  training_status: 'initializing' | 'training' | 'validating' | 'completed' | 'failed' | 'paused';
  training_progress: number;
  current_epoch: number;
  total_epochs: number;
  training_loss?: number;
  validation_loss?: number;
  accuracy?: number;
  learning_rate: number;
  batch_size: number;
  temperature: number;
  max_tokens: number;
  top_p: number;
  system_prompt: string;
  custom_parameters: Record<string, any>;
  fine_tuning_data: Record<string, any>;
  model_artifacts: Record<string, any>;
  performance_metrics: Record<string, any>;
  orchestration_config: Record<string, any>;
  started_at?: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

// Helper function to convert Supabase row to our interface
const convertSupabaseSession = (row: SupabaseSession): NeuropsychLLMTuningSession => {
  return {
    id: row.id,
    user_id: row.user_id,
    session_name: row.session_name,
    model_type: row.model_type as 'medalpaca' | 'phi4' | 'gemma' | 'medflamingo' | 'orchestration',
    tuning_config: (row.tuning_config as Record<string, any>) || {},
    training_status: row.training_status as 'initializing' | 'training' | 'validating' | 'completed' | 'failed' | 'paused',
    training_progress: row.training_progress,
    current_epoch: row.current_epoch,
    total_epochs: row.total_epochs,
    training_loss: row.training_loss || undefined,
    validation_loss: row.validation_loss || undefined,
    accuracy: row.accuracy || undefined,
    learning_rate: row.learning_rate,
    batch_size: row.batch_size,
    temperature: row.temperature,
    max_tokens: row.max_tokens,
    top_p: row.top_p,
    system_prompt: row.system_prompt,
    custom_parameters: (row.custom_parameters as Record<string, any>) || {},
    fine_tuning_data: (row.fine_tuning_data as Record<string, any>) || {},
    model_artifacts: (row.model_artifacts as Record<string, any>) || {},
    performance_metrics: (row.performance_metrics as Record<string, any>) || {},
    orchestration_config: (row.orchestration_config as Record<string, any>) || {},
    started_at: row.started_at || undefined,
    completed_at: row.completed_at || undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export function useNeuropsychLLMTuning() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<NeuropsychLLMTuningSession[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSessions = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('neuropsych_llm_tuning_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const convertedSessions = (data || []).map(convertSupabaseSession);
      setSessions(convertedSessions);
    } catch (error) {
      console.error('Error fetching LLM tuning sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load LLM tuning sessions',
        variant: 'destructive',
      });
    }
  };

  const createSession = async (session: Omit<NeuropsychLLMTuningSession, 'id' | 'user_id'>) => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('neuropsych_llm_tuning_sessions')
        .insert({
          ...session,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      const convertedSession = convertSupabaseSession(data);
      setSessions(prev => [convertedSession, ...prev]);
      toast({
        title: 'Success',
        description: 'LLM tuning session created successfully',
      });

      return convertedSession;
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: 'Error',
        description: 'Failed to create LLM tuning session',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateSession = async (sessionId: string, updates: Partial<NeuropsychLLMTuningSession>) => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('neuropsych_llm_tuning_sessions')
        .update(updates)
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;

      const convertedSession = convertSupabaseSession(data);
      setSessions(prev => prev.map(s => s.id === sessionId ? convertedSession : s));
      return convertedSession;
    } catch (error) {
      console.error('Error updating session:', error);
      return null;
    }
  };

  const startTraining = async (sessionId: string) => {
    return updateSession(sessionId, {
      training_status: 'training',
      started_at: new Date().toISOString(),
    });
  };

  useEffect(() => {
    if (user?.id) {
      fetchSessions().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user?.id]);

  return {
    sessions,
    loading,
    createSession,
    updateSession,
    startTraining,
    refreshSessions: fetchSessions,
  };
}
