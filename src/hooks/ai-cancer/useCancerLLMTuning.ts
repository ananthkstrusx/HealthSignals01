import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';

interface TuningSessionConfig {
  sessionName: string;
  baseModel: string;
  tuningType: string;
  cancerDomains: string[];
  targetCapability: string;
  batchSize: number;
  learningRate: number;
  totalEpochs: number;
  maxTokens: number;
  temperature: number;
}

interface TuningSession {
  id: string;
  user_id: string;
  session_name: string;
  base_model: string;
  tuning_type: string;
  target_capability: string;
  cancer_domain_focus: string[] | null;
  training_status: string;
  current_epoch: number | null;
  total_epochs: number | null;
  training_loss: number | null;
  validation_loss: number | null;
  training_progress: number | null;
  ethical_compliance_score: number | null;
  insight_quality_score: number | null;
  performance_metrics: any;
  model_artifacts: any;
  cultural_adaptation_params: any;
  dignity_calibration: any;
  created_at: string;
  updated_at: string;
}

export const useCancerLLMTuning = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess: canAccess, loading: mlAccessLoading } = useMLAccess();
  const [sessions, setSessions] = useState<TuningSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load tuning sessions
  const loadSessions = async () => {
    if (!user?.id || !canAccess) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_cancer_llm_tuning_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSessions(data || []);
    } catch (error) {
      console.error('Error loading tuning sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load LLM tuning sessions',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Start new tuning session
  const startTuningSession = async (config: TuningSessionConfig) => {
    if (!user?.id || !canAccess) {
      toast({
        title: 'Access Denied',
        description: 'LLM tuning requires special authorization',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      const sessionData = {
        user_id: user.id,
        session_name: config.sessionName,
        base_model: config.baseModel,
        tuning_type: config.tuningType,
        target_capability: config.targetCapability,
        cancer_domain_focus: config.cancerDomains,
        total_epochs: config.totalEpochs,
        batch_size: config.batchSize,
        learning_rate: config.learningRate,
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        training_status: 'initializing',
        current_epoch: 0,
        training_progress: 0,
        ethical_compliance_score: 0.95, // Initial high ethical score
        cultural_adaptation_params: {
          language_adaptation: true,
          cultural_sensitivity: true,
          dignity_preservation: true,
          family_involvement: true
        },
        dignity_calibration: {
          patient_autonomy: 0.95,
          cultural_respect: 0.98,
          privacy_protection: 0.97,
          informed_consent: 0.99
        }
      };

      const { data, error } = await supabase
        .from('ai_cancer_llm_tuning_sessions')
        .insert([sessionData])
        .select()
        .single();

      if (error) throw error;

      // Start the training process by calling the edge function
      try {
        const { error: functionError } = await supabase.functions.invoke('cancer-llm-training', {
          body: { 
            sessionId: data.id, 
            action: 'start_training'
          }
        });

        if (functionError) {
          console.error('Training function error:', functionError);
        }
      } catch (functionError) {
        console.error('Error starting training:', functionError);
      }

      toast({
        title: 'Training Started',
        description: `LLM tuning session "${config.sessionName}" has been initiated`,
      });

      await loadSessions(); // Refresh sessions list
    } catch (error) {
      console.error('Error starting tuning session:', error);
      toast({
        title: 'Training Failed',
        description: 'Failed to start LLM tuning session',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Stop tuning session
  const stopTuningSession = async (sessionId: string) => {
    if (!canAccess) return;

    try {
      const { error } = await supabase
        .from('ai_cancer_llm_tuning_sessions')
        .update({ training_status: 'stopped' })
        .eq('id', sessionId);

      if (error) throw error;

      toast({
        title: 'Training Stopped',
        description: 'LLM tuning session has been stopped',
      });

      await loadSessions();
    } catch (error) {
      console.error('Error stopping tuning session:', error);
      toast({
        title: 'Error',
        description: 'Failed to stop tuning session',
        variant: 'destructive'
      });
    }
  };

  // Load sessions on component mount and user change
  useEffect(() => {
    loadSessions();
  }, [user?.id, canAccess]);

  return {
    sessions,
    isLoading: isLoading || mlAccessLoading,
    canAccess,
    startTuningSession,
    stopTuningSession,
    loadSessions
  };
};