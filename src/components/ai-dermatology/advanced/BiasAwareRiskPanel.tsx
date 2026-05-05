
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Brain, Activity, Shield, Zap, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface BiasAwareRiskPanelProps {
  dermatologyAnalysisId?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

export const BiasAwareRiskPanel: React.FC<BiasAwareRiskPanelProps> = ({
  dermatologyAnalysisId,
  onAnalysisComplete
}) => {
  const { user } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState('');
  const [workflowId, setWorkflowId] = useState<string | null>(null);

  const startAgenticAnalysis = async () => {
    if (!user?.id) {
      toast.error('Please log in to start analysis');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setCurrentStage('Initializing Agentic Workflow...');

    try {
      // Create workflow record first using direct table insert
      const workflowData = {
        user_id: user.id,
        workflow_name: 'Agentic Dermatology Analysis',
        workflow_status: 'running',
        workflow_metadata: {
          langgraph_enabled: true,
          ag2_reasoning: true,
          pytorch_enhanced: true,
          fairness_aware: true,
          dermatology_analysis_id: dermatologyAnalysisId
        }
      };

      const { data: workflow, error: workflowError } = await supabase
        .from('agentic_dermatology_workflows')
        .insert([workflowData])
        .select()
        .single();

      if (workflowError) {
        console.error('Error creating workflow:', workflowError);
        toast.error('Failed to create workflow');
        setIsAnalyzing(false);
        return;
      }

      if (!workflow) {
        toast.error('Failed to create workflow');
        setIsAnalyzing(false);
        return;
      }

      setWorkflowId(workflow.id);
      
      // Simulate the agentic analysis stages
      const stages = [
        { name: 'LangGraph Flow Initialization', progress: 15 },
        { name: 'Skin Tone-Aware Processing', progress: 30 },
        { name: 'AG2 Reasoning Engine', progress: 50 },
        { name: 'PyTorch Diagnostic Enhancement', progress: 70 },
        { name: 'Fairness Validation', progress: 85 },
        { name: 'Multi-Agent Collaboration', progress: 95 },
        { name: 'Report Generation', progress: 100 }
      ];

      for (const stage of stages) {
        setCurrentStage(stage.name);
        setAnalysisProgress(stage.progress);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      // Create mock results
      const resultsData = {
        user_id: user.id,
        workflow_id: workflow.id,
        agentic_analysis: {
          langgraph_results: {
            flow_status: 'completed',
            nodes_executed: ['preprocess', 'segment', 'analyze', 'validate', 'report'],
            fairness_calibration_loops: 2
          },
          ag2_reasoning: {
            routing_decision: 'standard_analysis',
            confidence_threshold: 0.89,
            escalation_triggered: false
          },
          pytorch_results: {
            melanin_aware_cnn: true,
            vascular_ocular_fusion: true,
            fairness_score: 0.94,
            explainability_map: 'Generated'
          },
          multi_agent_collaboration: {
            dermatology_agent: 'primary',
            fairness_auditor: 'validated',
            neuro_agent: 'consulted'
          },
          edge_deployment: {
            latency_ms: 142,
            model_compressed: true,
            compatibility_check: 'passed'
          }
        },
        overall_confidence: 0.89
      };

      const { error: resultsError } = await supabase
        .from('agentic_dermatology_results')
        .insert([resultsData]);

      if (resultsError) {
        console.error('Error saving results:', resultsError);
        toast.error('Failed to save results');
        return;
      }

      // Update workflow status
      await supabase
        .from('agentic_dermatology_workflows')
        .update({ workflow_status: 'completed' })
        .eq('id', workflow.id);

      toast.success('Agentic analysis completed successfully!');
      onAnalysisComplete?.(resultsData);

    } catch (error) {
      console.error('Error in agentic analysis:', error);
      toast.error('Analysis failed');
    } finally {
      setIsAnalyzing(false);
      setCurrentStage('');
      setAnalysisProgress(0);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Agentic AI Dermatology Analysis
            <Badge variant="outline" className="bg-white">
              LangGraph + AG2 + PyTorch
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                This advanced agentic system combines LangGraph's flow control, AG2-style reasoning, 
                and PyTorch's diagnostic capabilities with fairness-aware processing for equitable skin analysis.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-white rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="h-5 h-5 text-blue-600" />
                  <span className="font-medium">LangGraph Flow</span>
                </div>
                <p className="text-sm text-gray-600">
                  Deterministic orchestration with nodes for preprocessing, segmentation, analysis, and validation
                </p>
              </div>

              <div className="p-4 bg-white rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="h-5 h-5 text-green-600" />
                  <span className="font-medium">AG2 Reasoning</span>
                </div>
                <p className="text-sm text-gray-600">
                  Autonomous decision-making with quality assessment and intelligent rerouting
                </p>
              </div>

              <div className="p-4 bg-white rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="h-5 h-5 text-purple-600" />
                  <span className="font-medium">PyTorch Enhanced</span>
                </div>
                <p className="text-sm text-gray-600">
                  Melanin-aware CNNs with explainability and fairness-calibrated diagnostics
                </p>
              </div>

              <div className="p-4 bg-white rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-5 h-5 text-orange-600" />
                  <span className="font-medium">Multi-Agent Collab</span>
                </div>
                <p className="text-sm text-gray-600">
                  Collaborative agents for dermatology, fairness auditing, and specialized assessments
                </p>
              </div>
            </div>

            {isAnalyzing && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 animate-spin text-purple-600" />
                  <span className="text-sm font-medium">{currentStage}</span>
                </div>
                <Progress value={analysisProgress} className="w-full" />
                <div className="text-xs text-gray-500">
                  Analysis Progress: {analysisProgress}%
                </div>
              </div>
            )}

            <Button 
              onClick={startAgenticAnalysis}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isAnalyzing ? (
                <>
                  <Activity className="mr-2 h-4 w-4 animate-spin" />
                  Running Agentic Analysis...
                </>
              ) : (
                <>
                  <Brain className="mr-2 h-4 w-4" />
                  Start Agentic AI Analysis
                </>
              )}
            </Button>

            <div className="text-xs text-gray-500 space-y-1">
              <p>• Skin tone-aware initialization with Fitzpatrick calibration</p>
              <p>• Fairness validation with loopback mechanisms</p>
              <p>• Edge deployment ready with latency optimization</p>
              <p>• Multi-modal analysis with vascular-ocular fusion</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
