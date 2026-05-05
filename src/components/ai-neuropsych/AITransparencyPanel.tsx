
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  AlertTriangle, 
  Brain, 
  TrendingUp, 
  Eye, 
  BarChart3,
  Lightbulb,
  Shield,
  Info
} from 'lucide-react';

interface AITransparencyLog {
  id: string;
  user_id: string;
  assessment_id?: string;
  risk_assessment_id?: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  explanation_type: 'risk_flagging' | 'mood_prediction' | 'intervention_trigger' | 'model_decision';
  key_input_signals: any;
  signal_contributions: any;
  decision_pathway: any;
  confidence_breakdown: any;
  model_reasoning: string;
  intervention_rationale?: string;
  alternative_scenarios: any;
  human_interpretable_summary: string;
  technical_details: any;
  created_at: string;
  updated_at: string;
}

interface SignalContribution {
  signal: string;
  value: number;
  contribution: number;
  interpretation: string;
  source: string;
}

const AITransparencyPanel: React.FC = () => {
  const { user } = useAuth();
  const [transparencyLogs, setTransparencyLogs] = useState<AITransparencyLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AITransparencyLog | null>(null);

  useEffect(() => {
    if (user) {
      loadTransparencyLogs();
    }
  }, [user]);

  const loadTransparencyLogs = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_transparency_logs',
          user_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading transparency logs:', error);
        return;
      }

      if (data) {
        setTransparencyLogs(data);
        if (data.length > 0) {
          setSelectedLog(data[0]);
        }
      }
    } catch (error) {
      console.error('Error in loadTransparencyLogs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskBadgeColor = (level: string) => {
    switch (level) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      default: return 'bg-green-500 text-white';
    }
  };

  const getExplanationIcon = (type: string) => {
    switch (type) {
      case 'risk_flagging': return <AlertTriangle className="h-4 w-4" />;
      case 'mood_prediction': return <Brain className="h-4 w-4" />;
      case 'intervention_trigger': return <Shield className="h-4 w-4" />;
      default: return <Eye className="h-4 w-4" />;
    }
  };

  const renderSignalContributions = (contributions: any) => {
    if (!contributions || typeof contributions !== 'object') return null;

    const signals = Object.entries(contributions).map(([key, value]: [string, any]) => ({
      signal: key,
      value: value.value || 0,
      contribution: value.contribution || 0,
      interpretation: value.interpretation || '',
      source: value.source || 'unknown'
    })) as SignalContribution[];

    return (
      <div className="space-y-3">
        {signals.map((signal, index) => (
          <div key={index} className="border rounded-lg p-3">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h5 className="font-medium text-sm">{signal.signal}</h5>
                <p className="text-xs text-gray-600">{signal.source}</p>
              </div>
              <Badge variant="outline" className="text-xs">
                {Math.abs(signal.contribution * 100).toFixed(1)}% impact
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Contribution</span>
                <span className={signal.contribution > 0 ? 'text-red-600' : 'text-green-600'}>
                  {signal.contribution > 0 ? '+' : ''}{(signal.contribution * 100).toFixed(1)}%
                </span>
              </div>
              <Progress 
                value={Math.abs(signal.contribution * 100)} 
                className="h-2"
              />
              <p className="text-xs text-gray-700">{signal.interpretation}</p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderDecisionPathway = (pathway: any) => {
    if (!pathway || typeof pathway !== 'object') return null;

    const steps = pathway.steps || [];
    
    return (
      <div className="space-y-3">
        {steps.map((step: any, index: number) => (
          <div key={index} className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">
              {index + 1}
            </div>
            <div className="flex-1">
              <h5 className="font-medium text-sm">{step.title}</h5>
              <p className="text-xs text-gray-600 mt-1">{step.description}</p>
              {step.confidence && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs">
                    <span>Confidence</span>
                    <span>{Math.round(step.confidence * 100)}%</span>
                  </div>
                  <Progress value={step.confidence * 100} className="h-1 mt-1" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            AI Transparency & Explainability Panel
          </CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              PyTorch Enhanced
            </Badge>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              Explainable AI
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Real-time Analysis
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {transparencyLogs.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Eye className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No AI Decisions Yet</h3>
            <p className="text-gray-600">
              AI transparency logs will appear here when the system makes assessments or predictions.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Decision History */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Recent AI Decisions</h3>
            {transparencyLogs.map((log) => (
              <Card 
                key={log.id} 
                className={`cursor-pointer transition-colors ${
                  selectedLog?.id === log.id ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => setSelectedLog(log)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getExplanationIcon(log.explanation_type)}
                      <span className="text-sm font-medium">
                        {log.explanation_type.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <Badge className={getRiskBadgeColor(log.risk_level)}>
                      {log.risk_level}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {log.human_interpretable_summary}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(log.created_at).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Detailed Explanation */}
          <div className="lg:col-span-2">
            {selectedLog ? (
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="summary">Summary</TabsTrigger>
                  <TabsTrigger value="signals">Input Signals</TabsTrigger>
                  <TabsTrigger value="pathway">Decision Process</TabsTrigger>
                  <TabsTrigger value="technical">Technical Details</TabsTrigger>
                </TabsList>

                <TabsContent value="summary">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Lightbulb className="h-5 w-5" />
                        AI Decision Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-medium mb-2">Why this decision was made:</h4>
                          <p className="text-gray-700">{selectedLog.model_reasoning}</p>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Human-friendly explanation:</h4>
                          <p className="text-gray-700">{selectedLog.human_interpretable_summary}</p>
                        </div>

                        {selectedLog.intervention_rationale && (
                          <div>
                            <h4 className="font-medium mb-2">Intervention rationale:</h4>
                            <p className="text-gray-700">{selectedLog.intervention_rationale}</p>
                          </div>
                        )}

                        {selectedLog.confidence_breakdown && (
                          <div>
                            <h4 className="font-medium mb-2">Confidence breakdown:</h4>
                            <div className="space-y-2">
                              {Object.entries(selectedLog.confidence_breakdown).map(([key, value]: [string, any]) => (
                                <div key={key} className="flex justify-between items-center">
                                  <span className="text-sm capitalize">{key.replace('_', ' ')}</span>
                                  <div className="flex items-center gap-2">
                                    <Progress value={value * 100} className="w-20 h-2" />
                                    <span className="text-sm">{Math.round(value * 100)}%</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="signals">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        Key Input Signals & Contributions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {renderSignalContributions(selectedLog.signal_contributions)}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="pathway">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Decision Process Flow
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {renderDecisionPathway(selectedLog.decision_pathway)}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="technical">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Brain className="h-5 w-5" />
                        Technical Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-medium mb-2">Model Information:</h4>
                          <div className="bg-gray-50 p-3 rounded text-sm">
                            <pre>{JSON.stringify(selectedLog.technical_details, null, 2)}</pre>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Raw Input Signals:</h4>
                          <div className="bg-gray-50 p-3 rounded text-sm">
                            <pre>{JSON.stringify(selectedLog.key_input_signals, null, 2)}</pre>
                          </div>
                        </div>

                        {selectedLog.alternative_scenarios && (
                          <div>
                            <h4 className="font-medium mb-2">Alternative scenarios considered:</h4>
                            <div className="bg-gray-50 p-3 rounded text-sm">
                              <pre>{JSON.stringify(selectedLog.alternative_scenarios, null, 2)}</pre>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Info className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Decision</h3>
                  <p className="text-gray-600">
                    Choose an AI decision from the left panel to see detailed explanations.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Information Panel */}
      <Card className="bg-purple-50 border-purple-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Eye className="h-5 w-5 text-purple-600 mt-0.5" />
            <div className="text-sm text-purple-800">
              <p className="font-medium mb-1">AI Transparency & Explainability</p>
              <p>
                This panel provides complete transparency into how our AI models make decisions about your mental health. 
                See exactly which signals contributed to risk assessments, understand the decision-making process, 
                and access technical details about model confidence and reasoning. All analyses are enhanced with 
                PyTorch machine learning for maximum accuracy and interpretability.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AITransparencyPanel;
