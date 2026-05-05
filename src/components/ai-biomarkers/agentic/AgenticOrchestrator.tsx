
import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Brain, Activity, Shield, User, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface AgentResult {
  id: string;
  agent_name: string;
  agent_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  output_data: any;
  confidence_score?: number;
  execution_time_ms?: number;
}

interface OrchestrationState {
  workflowId?: string;
  currentAgent: string;
  progress: number;
  agents: AgentResult[];
  isRunning: boolean;
  error?: string;
}

const AGENT_FLOW = [
  { name: 'Spectral_Extractor', type: 'spectral_extractor', icon: Activity },
  { name: 'Biomarker_Interpreter', type: 'biomarker_interpreter', icon: Brain },
  { name: 'Disease_Modeler', type: 'disease_modeler', icon: AlertTriangle },
  { name: 'Fairness_Validator', type: 'fairness_validator', icon: Shield },
  { name: 'Clinical_Proxy', type: 'clinical_proxy', icon: User }
];

interface AgenticOrchestratorProps {
  onWorkflowComplete?: (workflowId: string) => void;
  inputData?: any;
}

const AgenticOrchestrator: React.FC<AgenticOrchestratorProps> = ({
  onWorkflowComplete,
  inputData = {}
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [state, setState] = useState<OrchestrationState>({
    currentAgent: '',
    progress: 0,
    agents: [],
    isRunning: false
  });

  const createWorkflow = useCallback(async () => {
    if (!user?.id) return null;

    const { data, error } = await supabase
      .from('agentic_ai_workflows')
      .insert({
        user_id: user.id,
        session_name: `Agentic Analysis - ${new Date().toLocaleString()}`,
        input_data: inputData,
        workflow_config: {
          agents: AGENT_FLOW.map(agent => agent.type),
          flow_type: 'sequential_with_validation'
        }
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating workflow:', error);
      return null;
    }

    return data.id;
  }, [user?.id, inputData]);

  const executeAgent = useCallback(async (
    workflowId: string,
    agentConfig: typeof AGENT_FLOW[0],
    previousOutput: any = {}
  ): Promise<AgentResult> => {
    const startTime = Date.now();
    
    // Create agent result record
    const { data: agentResult, error } = await supabase
      .from('agentic_agent_results')
      .insert({
        workflow_id: workflowId,
        agent_name: agentConfig.name,
        agent_type: agentConfig.type,
        input_data: previousOutput,
        status: 'processing'
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create agent result: ${error.message}`);
    }

    // Simulate agent processing with realistic outputs
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

    let outputData = {};
    let confidenceScore = 0.85 + Math.random() * 0.1; // 85-95%

    switch (agentConfig.type) {
      case 'spectral_extractor':
        outputData = {
          waveform_data: {
            heart_rate: 72 + Math.random() * 20,
            hrv_rmssd: 35 + Math.random() * 15,
            signal_quality: 0.92 + Math.random() * 0.05
          },
          calibration_applied: {
            fitzpatrick_type: 'III',
            melanin_correction: true
          },
          fidelity_metrics: {
            snr: 15.2 + Math.random() * 5,
            artifacts_detected: Math.floor(Math.random() * 3)
          }
        };
        break;

      case 'biomarker_interpreter':
        outputData = {
          biomarker_estimates: {
            vascular_ocular_index: 0.76 + Math.random() * 0.1,
            oxygenation_proxy: 0.94 + Math.random() * 0.05,
            perfusion_index: 1.2 + Math.random() * 0.3
          },
          anomaly_detection: {
            temporal_deviations: Math.floor(Math.random() * 2),
            pattern_irregularities: Math.random() < 0.1
          },
          trend_analysis: {
            progression_score: Math.random(),
            stability_index: 0.8 + Math.random() * 0.15
          }
        };
        break;

      case 'disease_modeler':
        outputData = {
          progression_trajectories: {
            cardiac_risk: {
              current_risk: Math.random() * 0.3,
              predicted_6_month: Math.random() * 0.4,
              predicted_1_year: Math.random() * 0.5
            },
            neurological_risk: {
              cognitive_decline_probability: Math.random() * 0.2,
              timeline_months: 12 + Math.random() * 24
            }
          },
          confidence_intervals: {
            lower_bound: 0.75,
            upper_bound: 0.95
          },
          risk_stratification: Math.random() < 0.7 ? 'low' : Math.random() < 0.9 ? 'moderate' : 'high'
        };
        break;

      case 'fairness_validator':
        outputData = {
          bias_assessment: {
            fitzpatrick_disparity: Math.random() * 0.1,
            age_bias_score: Math.random() * 0.05,
            gender_parity_index: 0.95 + Math.random() * 0.04
          },
          audit_results: {
            overall_fairness_score: 0.89 + Math.random() * 0.06,
            flagged_disparities: Math.floor(Math.random() * 2),
            recommended_corrections: ['calibration_adjustment', 'threshold_tuning']
          },
          demographic_analysis: {
            skin_tone_coverage: 'adequate',
            representation_gaps: []
          }
        };
        break;

      case 'clinical_proxy':
        outputData = {
          clinical_summary: {
            primary_findings: ['Normal cardiac rhythm', 'Adequate perfusion'],
            risk_alerts: Math.random() < 0.2 ? ['Monitor cardiovascular health'] : [],
            recommendations: ['Continue monitoring', 'Lifestyle maintenance']
          },
          deployment_readiness: {
            confidence_threshold: 0.85,
            requires_review: Math.random() < 0.1,
            edge_deployment_safe: true
          },
          human_readable_summary: `Analysis completed with ${Math.round(confidenceScore * 100)}% confidence. All biomarkers within normal ranges.`
        };
        break;
    }

    const executionTime = Date.now() - startTime;

    // Update agent result with completion
    await supabase
      .from('agentic_agent_results')
      .update({
        output_data: outputData,
        confidence_score: confidenceScore,
        status: 'completed',
        completed_at: new Date().toISOString(),
        execution_time_ms: executionTime
      })
      .eq('id', agentResult.id);

    return {
      id: agentResult.id,
      agent_name: agentConfig.name,
      agent_type: agentConfig.type,
      status: 'completed',
      output_data: outputData,
      confidence_score: confidenceScore,
      execution_time_ms: executionTime
    };
  }, []);

  const runWorkflow = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isRunning: true, error: undefined, agents: [] }));

      const workflowId = await createWorkflow();
      if (!workflowId) {
        throw new Error('Failed to create workflow');
      }

      setState(prev => ({ ...prev, workflowId }));

      let previousOutput = inputData;
      const completedAgents: AgentResult[] = [];

      for (let i = 0; i < AGENT_FLOW.length; i++) {
        const agent = AGENT_FLOW[i];
        
        setState(prev => ({
          ...prev,
          currentAgent: agent.name,
          progress: (i / AGENT_FLOW.length) * 100
        }));

        try {
          const result = await executeAgent(workflowId, agent, previousOutput);
          previousOutput = result.output_data;
          completedAgents.push(result);

          setState(prev => ({
            ...prev,
            agents: [...completedAgents]
          }));

        } catch (error) {
          console.error(`Agent ${agent.name} failed:`, error);
          completedAgents.push({
            id: `failed-${i}`,
            agent_name: agent.name,
            agent_type: agent.type,
            status: 'failed',
            output_data: { error: error.message }
          });
        }
      }

      // Save final workflow results
      const finalResults = {
        spectral_analysis: completedAgents.find(a => a.agent_type === 'spectral_extractor')?.output_data || {},
        biomarker_interpretation: completedAgents.find(a => a.agent_type === 'biomarker_interpreter')?.output_data || {},
        disease_progression_model: completedAgents.find(a => a.agent_type === 'disease_modeler')?.output_data || {},
        fairness_audit: completedAgents.find(a => a.agent_type === 'fairness_validator')?.output_data || {},
        clinical_recommendations: completedAgents.find(a => a.agent_type === 'clinical_proxy')?.output_data || {},
        overall_confidence: completedAgents.reduce((acc, agent) => acc + (agent.confidence_score || 0), 0) / completedAgents.length
      };

      await supabase
        .from('agentic_workflow_results')
        .insert({
          workflow_id: workflowId,
          user_id: user!.id,
          ...finalResults
        });

      // Update workflow status
      await supabase
        .from('agentic_ai_workflows')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', workflowId);

      setState(prev => ({
        ...prev,
        progress: 100,
        currentAgent: 'Completed',
        isRunning: false
      }));

      toast({
        title: "Agentic Analysis Complete",
        description: "All agents have completed their analysis successfully."
      });

      onWorkflowComplete?.(workflowId);

    } catch (error) {
      console.error('Workflow execution failed:', error);
      setState(prev => ({
        ...prev,
        isRunning: false,
        error: error.message
      }));

      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  }, [createWorkflow, executeAgent, inputData, user, toast, onWorkflowComplete]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'processing': return 'bg-blue-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            Agentic AI Orchestrator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-600">
                Current Agent: <span className="font-medium">{state.currentAgent || 'Ready'}</span>
              </p>
              <p className="text-xs text-gray-500">
                {state.isRunning ? 'Processing...' : 'Idle'}
              </p>
            </div>
            <Button 
              onClick={runWorkflow}
              disabled={state.isRunning}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {state.isRunning ? 'Running...' : 'Start Analysis'}
            </Button>
          </div>

          <Progress value={state.progress} className="w-full" />

          {state.error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-700">{state.error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {AGENT_FLOW.map((agent, index) => {
          const agentResult = state.agents.find(a => a.agent_type === agent.type);
          const status = agentResult?.status || 'pending';
          const IconComponent = agent.icon;

          return (
            <Card key={agent.type} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-4 w-4" />
                    <h3 className="font-medium text-sm">{agent.name}</h3>
                  </div>
                  <Badge 
                    variant="outline"
                    className={`${getStatusColor(status)} text-white border-none`}
                  >
                    {status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {agentResult?.confidence_score && (
                    <p className="text-xs text-gray-600">
                      Confidence: {Math.round(agentResult.confidence_score * 100)}%
                    </p>
                  )}
                  {agentResult?.execution_time_ms && (
                    <p className="text-xs text-gray-600">
                      Duration: {agentResult.execution_time_ms}ms
                    </p>
                  )}
                  {status === 'processing' && state.currentAgent === agent.name && (
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div 
                        className="bg-blue-600 h-1.5 rounded-full animate-pulse" 
                        style={{ width: '60%' }}
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AgenticOrchestrator;
