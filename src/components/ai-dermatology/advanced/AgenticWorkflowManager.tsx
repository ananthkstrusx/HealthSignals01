
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Brain, Activity, Settings, Database, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const AgenticWorkflowManager: React.FC = () => {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchWorkflowData();
    }
  }, [user?.id]);

  const fetchWorkflowData = async () => {
    if (!user?.id) return;

    try {
      // Fetch workflows directly from the table
      const { data: workflowData, error: workflowError } = await supabase
        .from('agentic_dermatology_workflows')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (workflowError) {
        console.error('Workflow fetch error:', workflowError);
        setWorkflows([]);
      } else {
        setWorkflows(workflowData || []);
      }

      // Fetch results directly from the table
      const { data: resultsData, error: resultsError } = await supabase
        .from('agentic_dermatology_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (resultsError) {
        console.error('Results fetch error:', resultsError);
        setResults([]);
      } else {
        setResults(resultsData || []);
      }

    } catch (error) {
      console.error('Error fetching workflow data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading workflow data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            Agentic Workflow Management
          </CardTitle>
        </CardHeader>
      </Card>

      <Tabs defaultValue="workflows" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="workflows">Active Workflows</TabsTrigger>
          <TabsTrigger value="results">Analysis Results</TabsTrigger>
        </TabsList>

        <TabsContent value="workflows" className="space-y-4">
          {workflows.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Workflows</h3>
                <p className="text-gray-600">Start an agentic analysis to see workflows here.</p>
              </CardContent>
            </Card>
          ) : (
            workflows.map((workflow) => (
              <Card key={workflow.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{workflow.workflow_name}</CardTitle>
                    <Badge variant={
                      workflow.workflow_status === 'completed' ? 'default' :
                      workflow.workflow_status === 'running' ? 'secondary' :
                      workflow.workflow_status === 'failed' ? 'destructive' : 'outline'
                    }>
                      {workflow.workflow_status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span>Started: {new Date(workflow.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 text-gray-500" />
                        <span>ID: {workflow.id.slice(0, 8)}...</span>
                      </div>
                    </div>

                    {workflow.workflow_metadata && (
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <h4 className="text-sm font-medium mb-2">Configuration</h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>LangGraph: {workflow.workflow_metadata.langgraph_enabled ? '✓' : '✗'}</div>
                          <div>AG2 Reasoning: {workflow.workflow_metadata.ag2_reasoning ? '✓' : '✗'}</div>
                          <div>PyTorch Enhanced: {workflow.workflow_metadata.pytorch_enhanced ? '✓' : '✗'}</div>
                          <div>Fairness Aware: {workflow.workflow_metadata.fairness_aware ? '✓' : '✗'}</div>
                        </div>
                      </div>
                    )}

                    {workflow.workflow_status === 'running' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progress</span>
                          <span>Processing...</span>
                        </div>
                        <Progress value={65} className="w-full" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          {results.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Analysis Results</h3>
                <p className="text-gray-600">Complete an agentic analysis to see results here.</p>
              </CardContent>
            </Card>
          ) : (
            results.map((result) => (
              <Card key={result.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Analysis Result</CardTitle>
                    <Badge variant="default">
                      Confidence: {result.overall_confidence ? (result.overall_confidence * 100).toFixed(0) : '0'}%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-sm text-gray-600">
                      Completed: {new Date(result.created_at).toLocaleString()}
                    </div>

                    {result.agentic_analysis && (
                      <div className="space-y-3">
                        {/* LangGraph Results */}
                        {result.agentic_analysis.langgraph_results && (
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Brain className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-medium text-blue-900">LangGraph Flow</span>
                            </div>
                            <div className="text-xs text-blue-800">
                              Status: {result.agentic_analysis.langgraph_results.flow_status}
                            </div>
                          </div>
                        )}

                        {/* AG2 Reasoning */}
                        {result.agentic_analysis.ag2_reasoning && (
                          <div className="p-3 bg-green-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Activity className="h-4 w-4 text-green-600" />
                              <span className="text-sm font-medium text-green-900">AG2 Reasoning</span>
                            </div>
                            <div className="text-xs text-green-800">
                              Decision: {result.agentic_analysis.ag2_reasoning.routing_decision}
                            </div>
                          </div>
                        )}

                        {/* PyTorch Results */}
                        {result.agentic_analysis.pytorch_results && (
                          <div className="p-3 bg-purple-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Settings className="h-4 w-4 text-purple-600" />
                              <span className="text-sm font-medium text-purple-900">PyTorch Enhanced</span>
                            </div>
                            <div className="text-xs text-purple-800">
                              Fairness: {result.agentic_analysis.pytorch_results.fairness_score ? (result.agentic_analysis.pytorch_results.fairness_score * 100).toFixed(0) : '0'}%
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
