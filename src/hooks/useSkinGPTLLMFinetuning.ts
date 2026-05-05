
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useProprietaryAccess } from './useProprietaryAccess';

export interface SkinGPTLLMFineTuningSession {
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

export interface SkinGPTLLMTrainingData {
  id?: string;
  user_id: string;
  session_id: string;
  data_type: string;
  image_data: Record<string, any>;
  clinical_context: Record<string, any>;
  instruction_text?: string;
  target_diagnosis?: string;
  differential_diagnoses: any[];
  severity_assessment: Record<string, any>;
  cultural_context?: string;
  skin_tone_fitzpatrick?: string;
  patient_demographics: Record<string, any>;
  gracelink_narrative?: string;
  compliance_tags: any[];
  quality_score: number;
  metadata: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

export interface SkinGPTInferenceResult {
  id?: string;
  user_id: string;
  dermatology_analysis_id?: string;
  image_url: string;
  segmentation_results: Record<string, any>;
  skingpt_inference: Record<string, any>;
  differential_diagnosis: any[];
  severity_probability: Record<string, any>;
  gracelink_narrative?: string;
  cultural_adaptation: Record<string, any>;
  kin_engagement_data: Record<string, any>;
  compliance_metadata: Record<string, any>;
  clinician_insights: Record<string, any>;
  model_version: string;
  confidence_score?: number;
  explainability_data: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

// Helper function to convert Supabase Json type to Record<string, any>
const convertJsonToRecord = (jsonValue: any): Record<string, any> => {
  if (jsonValue === null || jsonValue === undefined) {
    return {};
  }
  if (typeof jsonValue === 'string') {
    try {
      return JSON.parse(jsonValue);
    } catch {
      return {};
    }
  }
  if (typeof jsonValue === 'object') {
    return jsonValue;
  }
  return {};
};

// Helper function to convert Supabase Json type to array
const convertJsonToArray = (jsonValue: any): any[] => {
  if (jsonValue === null || jsonValue === undefined) {
    return [];
  }
  if (typeof jsonValue === 'string') {
    try {
      const parsed = JSON.parse(jsonValue);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  if (Array.isArray(jsonValue)) {
    return jsonValue;
  }
  return [];
};

export function useSkinGPTLLMFinetuning() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<SkinGPTLLMFineTuningSession[]>([]);
  const [trainingData, setTrainingData] = useState<SkinGPTLLMTrainingData[]>([]);
  const [inferenceResults, setInferenceResults] = useState<SkinGPTInferenceResult[]>([]);
  const [loading, setLoading] = useState(true);
  
  // SECURITY FIX: Use server-validated access control  
  const { hasFullAccess: hasAccess } = useProprietaryAccess();

  const fetchSessions = async () => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('skingpt_llm_finetuning_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Convert Supabase data to our interface format
      const convertedData: SkinGPTLLMFineTuningSession[] = (data || []).map(session => ({
        ...session,
        training_config: convertJsonToRecord(session.training_config),
        metrics_history: convertJsonToArray(session.metrics_history),
        model_artifacts: convertJsonToRecord(session.model_artifacts),
        deployment_config: convertJsonToRecord(session.deployment_config),
      }));
      
      setSessions(convertedData);
    } catch (error) {
      console.error('Error fetching SkinGPT LLM sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load SkinGPT LLM interpretation sessions',
        variant: 'destructive',
      });
    }
  };

  const fetchTrainingData = async (sessionId: string) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('skingpt_llm_training_data')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Convert Supabase data to our interface format
      const convertedData: SkinGPTLLMTrainingData[] = (data || []).map(item => ({
        ...item,
        image_data: convertJsonToRecord(item.image_data),
        clinical_context: convertJsonToRecord(item.clinical_context),
        differential_diagnoses: convertJsonToArray(item.differential_diagnoses),
        severity_assessment: convertJsonToRecord(item.severity_assessment),
        patient_demographics: convertJsonToRecord(item.patient_demographics),
        compliance_tags: convertJsonToArray(item.compliance_tags),
        metadata: convertJsonToRecord(item.metadata),
      }));
      
      setTrainingData(convertedData);
    } catch (error) {
      console.error('Error fetching training data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load training data',
        variant: 'destructive',
      });
    }
  };

  const fetchInferenceResults = async () => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('skingpt_inference_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Convert Supabase data to our interface format
      const convertedData: SkinGPTInferenceResult[] = (data || []).map(result => ({
        ...result,
        segmentation_results: convertJsonToRecord(result.segmentation_results),
        skingpt_inference: convertJsonToRecord(result.skingpt_inference),
        differential_diagnosis: convertJsonToArray(result.differential_diagnosis),
        severity_probability: convertJsonToRecord(result.severity_probability),
        cultural_adaptation: convertJsonToRecord(result.cultural_adaptation),
        kin_engagement_data: convertJsonToRecord(result.kin_engagement_data),
        compliance_metadata: convertJsonToRecord(result.compliance_metadata),
        clinician_insights: convertJsonToRecord(result.clinician_insights),
        explainability_data: convertJsonToRecord(result.explainability_data),
      }));
      
      setInferenceResults(convertedData);
    } catch (error) {
      console.error('Error fetching inference results:', error);
      toast({
        title: 'Error',
        description: 'Failed to load inference results',
        variant: 'destructive',
      });
    }
  };

  const createSession = async (session: Omit<SkinGPTLLMFineTuningSession, 'id' | 'user_id'>) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('skingpt_llm_finetuning_sessions')
        .insert({
          ...session,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Convert and add to state
      const convertedSession: SkinGPTLLMFineTuningSession = {
        ...data,
        training_config: convertJsonToRecord(data.training_config),
        metrics_history: convertJsonToArray(data.metrics_history),
        model_artifacts: convertJsonToRecord(data.model_artifacts),
        deployment_config: convertJsonToRecord(data.deployment_config),
      };

      setSessions(prev => [convertedSession, ...prev]);
      toast({
        title: 'Success',
        description: 'SkinGPT LLM interpretation session created successfully',
      });

      return convertedSession;
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: 'Error',
        description: 'Failed to create SkinGPT LLM interpretation session',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateSession = async (sessionId: string, updates: Partial<SkinGPTLLMFineTuningSession>) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase
        .from('skingpt_llm_finetuning_sessions')
        .update(updates)
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;

      // Convert and update state
      const convertedSession: SkinGPTLLMFineTuningSession = {
        ...data,
        training_config: convertJsonToRecord(data.training_config),
        metrics_history: convertJsonToArray(data.metrics_history),
        model_artifacts: convertJsonToRecord(data.model_artifacts),
        deployment_config: convertJsonToRecord(data.deployment_config),
      };

      setSessions(prev => prev.map(s => s.id === sessionId ? convertedSession : s));
      return convertedSession;
    } catch (error) {
      console.error('Error updating session:', error);
      return null;
    }
  };

  const startTraining = async (sessionId: string) => {
    if (!user?.id || !hasAccess) return;

    try {
      // Call edge function to start training
      const { data, error } = await supabase.functions.invoke('skingpt-llm-training', {
        body: {
          sessionId,
          action: 'start_training'
        }
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'SkinGPT LLM interpretation started successfully',
      });

      return data;
    } catch (error) {
      console.error('Error starting training:', error);
      toast({
        title: 'Error',
        description: 'Failed to start SkinGPT LLM interpretation',
        variant: 'destructive',
      });
      return null;
    }
  };

  const runSkinGPTInference = async (imageUrl: string, patientData: Record<string, any>) => {
    if (!user?.id || !hasAccess) return;

    try {
      const { data, error } = await supabase.functions.invoke('skingpt-inference', {
        body: {
          imageUrl,
          patientData,
          userId: user.id
        }
      });

      if (error) throw error;

      // Refresh inference results
      await fetchInferenceResults();

      toast({
        title: 'Success',
        description: 'SkinGPT inference completed successfully',
      });

      return data;
    } catch (error) {
      console.error('Error running SkinGPT inference:', error);
      toast({
        title: 'Error',
        description: 'Failed to run SkinGPT inference',
        variant: 'destructive',
      });
      return null;
    }
  };

  useEffect(() => {
    if (user?.id && hasAccess) {
      Promise.all([fetchSessions(), fetchInferenceResults()]).finally(() => {
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user?.id, hasAccess]);

  return {
    sessions,
    trainingData,
    inferenceResults,
    loading,
    hasAccess,
    createSession,
    updateSession,
    startTraining,
    runSkinGPTInference,
    fetchTrainingData,
    refreshSessions: fetchSessions,
    refreshInferenceResults: fetchInferenceResults,
  };
}
