
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AgenticCognitiveResult {
  agentic_analysis: Record<string, any>;
  neuropsychiatric_risk_index: number;
  fairness_audit_results: Record<string, any>;
  agent_collaboration_log: Record<string, any>;
  pytorch_model_diagnostics: Record<string, any>;
  edge_deployment_metadata: Record<string, any>;
  multi_agent_consensus: Record<string, any>;
  adaptive_calibration_log: Record<string, any>;
  overall_confidence: number;
  requires_human_review: boolean;
  escalation_recommendations: string[];
}

export function useParallelAgenticCognitive() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [agenticResults, setAgenticResults] = useState<AgenticCognitiveResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startParallelAgenticAssessment = async (
    assessmentData: {
      assessmentType: string;
      responses: Record<string, any>;
      demographics?: {
        age?: number;
        education?: string;
        language?: string;
      };
    }
  ): Promise<void> => {
    if (!user?.id) {
      setError('User authentication required');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      console.log('Starting parallel agentic cognitive assessment...');

      // Create workflow entry using agentic_ai_workflows instead
      const { data: workflow, error: workflowError } = await supabase
        .from('agentic_ai_workflows')
        .insert({
          user_id: user.id,
          session_name: 'Parallel Agentic Cognitive Analysis',
          status: 'pending',
          input_data: {
            ...assessmentData,
            parallel_mode: true,
            timestamp: new Date().toISOString()
          },
          workflow_config: {
            parallel_processing: true,
            multi_agent_enabled: true,
            pytorch_enhanced: true,
            fairness_calibration: true
          }
        })
        .select()
        .single();

      if (workflowError) {
        console.error('Workflow creation error:', workflowError);
        throw new Error(`Workflow creation failed: ${workflowError.message}`);
      }

      console.log('Workflow created successfully:', workflow.id);

      // Prepare the request payload
      const requestPayload = {
        ...assessmentData,
        userId: user.id,
        workflowId: workflow.id,
        parallelMode: true,
        agenticEnabled: true
      };

      console.log('Calling pytorch-cognitive-ml function with payload:', requestPayload);

      // Start the agentic processing in the background
      const { data: functionResponse, error: functionError } = await supabase.functions.invoke(
        'pytorch-cognitive-ml',
        {
          body: requestPayload
        }
      );

      console.log('Function response:', functionResponse);
      console.log('Function error:', functionError);

      if (functionError) {
        console.error('Edge function error:', functionError);
        throw new Error(`Agentic processing failed: ${functionError.message || 'Unknown edge function error'}`);
      }

      if (!functionResponse) {
        throw new Error('No response received from agentic processing function');
      }

      if (!functionResponse.success) {
        throw new Error(`Processing failed: ${functionResponse.error || 'Unknown processing error'}`);
      }

      if (functionResponse.agenticResult) {
        console.log('Agentic results received:', functionResponse.agenticResult);
        setAgenticResults(functionResponse.agenticResult);
        
        toast({
          title: "Agentic Analysis Complete",
          description: `Multi-agent consensus achieved with ${Math.round(functionResponse.agenticResult.overall_confidence * 100)}% confidence`,
        });
      } else {
        console.warn('No agentic results in response');
        toast({
          title: "Processing Complete",
          description: "Agentic processing completed but no specific results returned",
        });
      }

    } catch (err) {
      console.error('Error in parallel agentic assessment:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      
      toast({
        title: "Agentic Processing Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const clearResults = () => {
    setAgenticResults(null);
    setError(null);
  };

  return {
    startParallelAgenticAssessment,
    isProcessing,
    agenticResults,
    error,
    clearResults,
    isReady: !!user?.id
  };
}
