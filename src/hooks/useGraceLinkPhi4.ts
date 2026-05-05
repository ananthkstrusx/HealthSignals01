
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import type { 
  GraceLinkPhi4FineTuningSession, 
  GraceLinkPhi4TrainingData, 
  GraceLinkPhi4InferenceResult, 
  GraceLinkPhi4AgentConfig 
} from '@/types/gracelink';

// Helper functions to type the data from Supabase
const typeSessions = (data: any[]): GraceLinkPhi4FineTuningSession[] => {
  return data.map(session => ({
    ...session,
    training_status: session.training_status as 'initializing' | 'training' | 'validating' | 'completed' | 'failed' | 'paused',
    nudging_specialization: session.nudging_specialization as 'anticipatory' | 'cultural' | 'faith_based' | 'kin_engagement' | 'multilingual'
  }));
};

const typeTrainingData = (data: any[]): GraceLinkPhi4TrainingData[] => {
  return data.map(item => ({
    ...item,
    data_type: item.data_type as 'biometric_signals' | 'behavioral_patterns' | 'cultural_context' | 'faith_based_content' | 'multilingual_content'
  }));
};

const typeInferenceResults = (data: any[]): GraceLinkPhi4InferenceResult[] => {
  return data.map(result => ({
    ...result,
    user_response: result.user_response as 'accepted' | 'ignored' | 'deferred' | 'customized' | undefined
  }));
};

const typeAgentConfigs = (data: any[]): GraceLinkPhi4AgentConfig[] => {
  return data.map(config => ({
    ...config,
    agent_type: config.agent_type as 'anticipatory_nudger' | 'cultural_adapter' | 'faith_counselor' | 'kin_coordinator' | 'multilingual_composer'
  }));
};

// Helper function to cast a single session
const castSession = (session: any): GraceLinkPhi4FineTuningSession => ({
  ...session,
  training_status: session.training_status as 'initializing' | 'training' | 'validating' | 'completed' | 'failed' | 'paused',
  nudging_specialization: session.nudging_specialization as 'anticipatory' | 'cultural' | 'faith_based' | 'kin_engagement' | 'multilingual'
});

// Helper function to cast a single agent config
const castAgentConfig = (config: any): GraceLinkPhi4AgentConfig => ({
  ...config,
  agent_type: config.agent_type as 'anticipatory_nudger' | 'cultural_adapter' | 'faith_counselor' | 'kin_coordinator' | 'multilingual_composer'
});

export const useGraceLinkPhi4 = () => {
  const [sessions, setSessions] = useState<GraceLinkPhi4FineTuningSession[]>([]);
  const [trainingData, setTrainingData] = useState<GraceLinkPhi4TrainingData[]>([]);
  const [inferenceResults, setInferenceResults] = useState<GraceLinkPhi4InferenceResult[]>([]);
  const [agentConfigs, setAgentConfigs] = useState<GraceLinkPhi4AgentConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Fetch all data
  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('gracelink_phi4_finetuning_sessions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions(typeSessions(data || []));
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch fine-tuning sessions',
        variant: 'destructive'
      });
    }
  };

  const fetchTrainingData = async () => {
    try {
      const { data, error } = await supabase
        .from('gracelink_phi4_training_data')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTrainingData(typeTrainingData(data || []));
    } catch (error) {
      console.error('Error fetching training data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch training data',
        variant: 'destructive'
      });
    }
  };

  const fetchInferenceResults = async () => {
    try {
      const { data, error } = await supabase
        .from('gracelink_phi4_inference_results')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInferenceResults(typeInferenceResults(data || []));
    } catch (error) {
      console.error('Error fetching inference results:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch inference results',
        variant: 'destructive'
      });
    }
  };

  const fetchAgentConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('gracelink_phi4_agent_configs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAgentConfigs(typeAgentConfigs(data || []));
    } catch (error) {
      console.error('Error fetching agent configs:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch agent configurations',
        variant: 'destructive'
      });
    }
  };

  const refetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchSessions(),
        fetchTrainingData(),
        fetchInferenceResults(),
        fetchAgentConfigs()
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Create fine-tuning session
  const createFineTuningSession = async (sessionData: Partial<GraceLinkPhi4FineTuningSession>) => {
    setLoading(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('gracelink_phi4_finetuning_sessions')
        .insert({
          user_id: user.id,
          ...sessionData
        })
        .select()
        .single();

      if (error) throw error;

      setSessions(prev => [castSession(data), ...prev]);
      toast({
        title: 'Success',
        description: 'Fine-tuning session created successfully'
      });

      return data;
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: 'Error',
        description: 'Failed to create fine-tuning session',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Start training session
  const startTraining = async (sessionId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('gracelink-phi4-training', {
        body: { sessionId }
      });

      if (error) throw error;

      setSessions(prev => prev.map(session => 
        session.id === sessionId 
          ? { ...session, training_status: 'training' as const, started_at: new Date().toISOString() }
          : session
      ));

      toast({
        title: 'Success',
        description: 'Training started successfully'
      });

      return data;
    } catch (error) {
      console.error('Error starting training:', error);
      toast({
        title: 'Error',
        description: 'Failed to start training',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Create agent configuration
  const createAgentConfig = async (config: Omit<GraceLinkPhi4AgentConfig, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    setLoading(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('gracelink_phi4_agent_configs')
        .insert({
          user_id: user.id,
          ...config
        })
        .select()
        .single();

      if (error) throw error;

      setAgentConfigs(prev => [castAgentConfig(data), ...prev]);
      toast({
        title: 'Success',
        description: 'Agent configuration created successfully'
      });

      return data;
    } catch (error) {
      console.error('Error creating agent config:', error);
      toast({
        title: 'Error',
        description: 'Failed to create agent configuration',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate anticipated nudge
  const generateAnticipatedNudge = async (scenario: any) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('gracelink-phi4-inference', {
        body: { scenario }
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Nudge generated successfully'
      });

      return data;
    } catch (error) {
      console.error('Error generating nudge:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate nudge',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetchData();
  }, []);

  return {
    sessions,
    trainingData,
    inferenceResults,
    agentConfigs,
    loading,
    fineTuningSessions: sessions, // Alias for backward compatibility
    createFineTuningSession,
    startTraining,
    createAgentConfig,
    generateAnticipatedNudge,
    refetchData
  };
};
