
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useProprietaryAccess } from './useProprietaryAccess';

export interface EcgLlmFineTuningSession {
  id?: string;
  user_id: string;
  session_name: string;
  model_name: string;
  model_type: string;
  training_config: Record<string, any>;
  dataset_size: number;
  total_epochs: number;
  current_epoch: number;
  training_status: string;
  training_progress: number;
  training_loss?: number;
  validation_loss?: number;
  accuracy?: number;
  learning_rate: number;
  batch_size: number;
  metrics_history: any[];
  model_artifacts: Record<string, any>;
  deployment_config: Record<string, any>;
  error_details?: string;
  started_at?: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface EcgLlmTrainingData {
  id?: string;
  user_id: string;
  session_id: string;
  data_type: string;
  ecg_data: Record<string, any>;
  instruction_text?: string;
  target_output?: string;
  metadata: Record<string, any>;
  lead_configuration?: string;
  cultural_context?: string;
  quality_score: number;
  created_at?: string;
  updated_at?: string;
}

export function useEcgLlmFinetuning() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<EcgLlmFineTuningSession[]>([]);
  const [trainingData, setTrainingData] = useState<EcgLlmTrainingData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: hasAccess } = useProprietaryAccess();

  const fetchSessions = async () => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('ecg_llm_finetuning_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform the data to match our interface types
      const transformedSessions: EcgLlmFineTuningSession[] = (data || []).map(session => ({
        ...session,
        training_config: (session.training_config as any) || {},
        metrics_history: (session.metrics_history as any[]) || [],
        model_artifacts: (session.model_artifacts as any) || {},
        deployment_config: (session.deployment_config as any) || {},
      }));
      
      setSessions(transformedSessions);
    } catch (error) {
      console.error('Error fetching LLM sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load LLM interpretation sessions',
        variant: 'destructive',
      });
    }
  };

  const fetchTrainingData = async (sessionId: string) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('ecg_llm_training_data')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform the data to match our interface types
      const transformedData: EcgLlmTrainingData[] = (data || []).map(item => ({
        ...item,
        ecg_data: (item.ecg_data as any) || {},
        metadata: (item.metadata as any) || {},
      }));
      
      setTrainingData(transformedData);
    } catch (error) {
      console.error('Error fetching training data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load training data',
        variant: 'destructive',
      });
    }
  };

  const createSession = async (session: Omit<EcgLlmFineTuningSession, 'id' | 'user_id'>) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('ecg_llm_finetuning_sessions')
        .insert({
          ...session,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Transform the returned data
      const transformedSession: EcgLlmFineTuningSession = {
        ...data,
        training_config: (data.training_config as any) || {},
        metrics_history: (data.metrics_history as any[]) || [],
        model_artifacts: (data.model_artifacts as any) || {},
        deployment_config: (data.deployment_config as any) || {},
      };

      setSessions(prev => [transformedSession, ...prev]);
      toast({
        title: 'Success',
        description: 'LLM interpretation session created successfully',
      });

      return transformedSession;
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: 'Error',
        description: 'Failed to create LLM interpretation session',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateSession = async (sessionId: string, updates: Partial<EcgLlmFineTuningSession>) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('ecg_llm_finetuning_sessions')
        .update(updates)
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;

      // Transform the returned data
      const transformedSession: EcgLlmFineTuningSession = {
        ...data,
        training_config: (data.training_config as any) || {},
        metrics_history: (data.metrics_history as any[]) || [],
        model_artifacts: (data.model_artifacts as any) || {},
        deployment_config: (data.deployment_config as any) || {},
      };

      setSessions(prev => prev.map(s => s.id === sessionId ? transformedSession : s));
      return transformedSession;
    } catch (error) {
      console.error('Error updating session:', error);
      return null;
    }
  };

  const startTraining = async (sessionId: string) => {
    if (!user?.id || !hasAccess) return;

    try {
      // Call edge function to start training
      const { data, error } = await supabase.functions.invoke('ecg-llm-training', {
        body: {
          sessionId,
          action: 'start_training'
        }
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'LLM interpretation started successfully',
      });

      return data;
    } catch (error) {
      console.error('Error starting training:', error);
      toast({
        title: 'Error',
        description: 'Failed to start LLM interpretation',
        variant: 'destructive',
      });
      return null;
    }
  };

  useEffect(() => {
    if (user?.id && hasAccess) {
      Promise.all([fetchSessions()]).finally(() => {
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user?.id, hasAccess]);

  return {
    sessions,
    trainingData,
    loading,
    hasAccess,
    createSession,
    updateSession,
    startTraining,
    fetchTrainingData,
    refreshSessions: fetchSessions,
  };
}
