
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface AgenticWorkflowData {
  ecgAnalysisId?: string;
  ecgData: any;
  signalQuality?: number;
  workflowName?: string;
}

export const useAgenticECG = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);

  const triggerAgenticWorkflow = useCallback(async (data: AgenticWorkflowData) => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    setProcessing(true);
    try {
      console.log('Starting agentic ECG workflow...');

      // Create workflow record
      const { data: workflow, error: workflowError } = await supabase
        .from('agentic_ecg_workflows')
        .insert({
          user_id: user.id,
          ecg_analysis_id: data.ecgAnalysisId,
          workflow_name: data.workflowName || 'ECG Agentic Analysis',
          workflow_status: 'in_progress',
          signal_quality_score: data.signalQuality,
          workflow_metadata: {
            trigger_time: new Date().toISOString(),
            ecg_type: data.ecgData.ecgType || '1-lead',
            auto_triggered: true
          }
        })
        .select()
        .single();

      if (workflowError) throw workflowError;

      console.log('Workflow created:', workflow.id);

      // Trigger the agentic orchestration edge function
      const { data: orchestrationResult, error: orchestrationError } = await supabase.functions.invoke('agentic-ecg-orchestrator', {
        body: {
          workflowId: workflow.id,
          userId: user.id,
          ecgData: data.ecgData,
          signalQuality: data.signalQuality
        }
      });

      if (orchestrationError) {
        console.error('Orchestration error:', orchestrationError);
        // Update workflow status to failed
        await supabase
          .from('agentic_ecg_workflows')
          .update({ 
            workflow_status: 'failed',
            completed_at: new Date().toISOString()
          })
          .eq('id', workflow.id);
        
        throw orchestrationError;
      }

      console.log('Agentic workflow completed successfully');
      return workflow;

    } catch (error) {
      console.error('Error in agentic workflow:', error);
      toast({
        title: "Agentic Analysis Error",
        description: "Failed to complete agentic ECG analysis",
        variant: "destructive"
      });
      throw error;
    } finally {
      setProcessing(false);
    }
  }, [user?.id, toast]);

  const getWorkflowStatus = useCallback(async (workflowId: string) => {
    try {
      const { data, error } = await supabase
        .from('agentic_ecg_workflows')
        .select('workflow_status, completed_at, escalation_triggered')
        .eq('id', workflowId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching workflow status:', error);
      return null;
    }
  }, []);

  return {
    triggerAgenticWorkflow,
    getWorkflowStatus,
    processing
  };
};
