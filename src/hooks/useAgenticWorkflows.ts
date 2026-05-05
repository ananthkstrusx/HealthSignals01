
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface AgenticWorkflow {
  id: string;
  session_name: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input_data: any;
  workflow_config: any;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  error_details?: string;
}

interface AgenticWorkflowResult {
  id: string;
  workflow_id: string;
  spectral_analysis: any;
  biomarker_interpretation: any;
  disease_progression_model: any;
  fairness_audit: any;
  clinical_recommendations: any;
  overall_confidence: number;
  created_at: string;
}

interface AgentResult {
  id: string;
  workflow_id: string;
  agent_name: string;
  agent_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  confidence_score?: number;
  execution_time_ms?: number;
  created_at: string;
}

export const useAgenticWorkflows = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [workflows, setWorkflows] = useState<AgenticWorkflow[]>([]);
  const [workflowResults, setWorkflowResults] = useState<AgenticWorkflowResult[]>([]);
  const [agentResults, setAgentResults] = useState<AgentResult[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWorkflows = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('agentic_ai_workflows')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching workflows:', error);
        toast({
          title: "Error",
          description: "Failed to fetch workflows",
          variant: "destructive"
        });
        return;
      }

      // Type cast the data to ensure proper typing
      const typedData = (data || []).map(item => ({
        ...item,
        status: item.status as 'pending' | 'processing' | 'completed' | 'failed'
      }));

      setWorkflows(typedData);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  const fetchWorkflowResults = useCallback(async (workflowId?: string) => {
    if (!user?.id) return;

    try {
      let query = supabase
        .from('agentic_workflow_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (workflowId) {
        query = query.eq('workflow_id', workflowId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching workflow results:', error);
        return;
      }

      setWorkflowResults(data || []);
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  }, [user?.id]);

  const fetchAgentResults = useCallback(async (workflowId: string) => {
    try {
      const { data, error } = await supabase
        .from('agentic_agent_results')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching agent results:', error);
        return;
      }

      // Type cast the data to ensure proper typing
      const typedData = (data || []).map(item => ({
        ...item,
        status: item.status as 'pending' | 'processing' | 'completed' | 'failed'
      }));

      setAgentResults(typedData);
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  }, []);

  const createWorkflow = useCallback(async (sessionName: string, inputData: any = {}) => {
    if (!user?.id) return null;

    try {
      const { data, error } = await supabase
        .from('agentic_ai_workflows')
        .insert({
          user_id: user.id,
          session_name: sessionName,
          input_data: inputData,
          workflow_config: {
            agents: ['spectral_extractor', 'biomarker_interpreter', 'disease_modeler', 'fairness_validator', 'clinical_proxy'],
            flow_type: 'sequential_with_validation'
          }
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating workflow:', error);
        toast({
          title: "Error",
          description: "Failed to create workflow",
          variant: "destructive"
        });
        return null;
      }

      await fetchWorkflows();
      return data;
    } catch (error) {
      console.error('Unexpected error:', error);
      return null;
    }
  }, [user?.id, toast, fetchWorkflows]);

  const deleteWorkflow = useCallback(async (workflowId: string) => {
    try {
      const { error } = await supabase
        .from('agentic_ai_workflows')
        .delete()
        .eq('id', workflowId);

      if (error) {
        console.error('Error deleting workflow:', error);
        toast({
          title: "Error",
          description: "Failed to delete workflow",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Success",
        description: "Workflow deleted successfully"
      });

      await fetchWorkflows();
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  }, [toast, fetchWorkflows]);

  const getWorkflowStats = useCallback(() => {
    const total = workflows.length;
    const completed = workflows.filter(w => w.status === 'completed').length;
    const processing = workflows.filter(w => w.status === 'processing').length;
    const failed = workflows.filter(w => w.status === 'failed').length;

    const avgConfidence = workflowResults.length > 0 
      ? workflowResults.reduce((acc, result) => acc + result.overall_confidence, 0) / workflowResults.length
      : 0;

    return {
      total,
      completed,
      processing,
      failed,
      avgConfidence: Math.round(avgConfidence * 100)
    };
  }, [workflows, workflowResults]);

  useEffect(() => {
    if (user?.id) {
      fetchWorkflows();
      fetchWorkflowResults();
    }
  }, [user?.id, fetchWorkflows, fetchWorkflowResults]);

  return {
    workflows,
    workflowResults,
    agentResults,
    loading,
    fetchWorkflows,
    fetchWorkflowResults,
    fetchAgentResults,
    createWorkflow,
    deleteWorkflow,
    getWorkflowStats
  };
};
