
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Zap, Activity, Shield, AlertTriangle, CheckCircle } from 'lucide-react';

interface AgenticAnalysisResultsProps {
  results?: {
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
  } | null;
  isProcessing?: boolean;
}

const AgenticAnalysisResults: React.FC<AgenticAnalysisResultsProps> = ({
  results,
  isProcessing = false
}) => {
  if (isProcessing) {
    return (
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600 animate-pulse" />
            Agentic AI Analysis in Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-medium text-purple-900 mb-2">
              Multi-Agent Processing Active
            </h3>
            <p className="text-sm text-purple-700">
              Advanced AI agents are collaborating to analyze your biomarker data with enhanced accuracy and fairness calibration.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Agent Consensus</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-purple-600 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Fairness Audit</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-purple-600 rounded-full animate-pulse" style={{ width: '80%' }}></div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">PyTorch Analysis</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-purple-600 rounded-full animate-pulse" style={{ width: '40%' }}></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Agentic AI Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Brain className="h-12 w-12 mx-auto text-purple-300 mb-4" />
            <h3 className="text-lg font-medium text-purple-900 mb-2">
              No Agentic Analysis Available
            </h3>
            <p className="text-sm text-purple-700 max-w-md mx-auto">
              Complete a spectral biomarker scan to see advanced multi-agent AI analysis results with enhanced accuracy and fairness calibration.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const confidenceColor = results.overall_confidence >= 90 ? 'text-green-600' : 
                         results.overall_confidence >= 75 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="space-y-6">
      {/* Main Results Card */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-6 w-6 text-purple-600" />
              Agentic AI Analysis Results
            </div>
            <div className="flex items-center gap-2">
              <Badge 
                variant={results.requires_human_review ? "destructive" : "default"}
                className="bg-purple-600"
              >
                {results.requires_human_review ? "Review Required" : "AI Validated"}
              </Badge>
              <Badge variant="outline" className={confidenceColor}>
                {Math.round(results.overall_confidence)}% Confidence
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Confidence and Risk Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Overall Confidence</span>
                <span className={`text-sm font-bold ${confidenceColor}`}>
                  {Math.round(results.overall_confidence)}%
                </span>
              </div>
              <Progress value={results.overall_confidence} className="h-2" />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Neuropsychiatric Risk Index</span>
                <span className="text-sm font-bold text-blue-600">
                  {results.neuropsychiatric_risk_index?.toFixed(2) || 'N/A'}
                </span>
              </div>
              <Progress value={results.neuropsychiatric_risk_index * 10} className="h-2" />
            </div>
          </div>

          {/* Multi-Agent Consensus */}
          {results.multi_agent_consensus && Object.keys(results.multi_agent_consensus).length > 0 && (
            <div className="bg-white p-4 rounded-lg border border-purple-200">
              <h4 className="font-medium text-purple-900 mb-3 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Multi-Agent Consensus
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {Object.entries(results.multi_agent_consensus).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace('_', ' ')}:</span>
                    <span className="font-medium">
                      {typeof value === 'number' ? value.toFixed(2) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fairness Audit Results */}
          {results.fairness_audit_results && Object.keys(results.fairness_audit_results).length > 0 && (
            <div className="bg-white p-4 rounded-lg border border-green-200">
              <h4 className="font-medium text-green-900 mb-3 flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Fairness Audit Results
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {Object.entries(results.fairness_audit_results).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace('_', ' ')}:</span>
                    <span className="font-medium">
                      {typeof value === 'number' ? value.toFixed(2) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PyTorch Model Diagnostics */}
          {results.pytorch_model_diagnostics && Object.keys(results.pytorch_model_diagnostics).length > 0 && (
            <div className="bg-white p-4 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                PyTorch Model Diagnostics
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {Object.entries(results.pytorch_model_diagnostics).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace('_', ' ')}:</span>
                    <span className="font-medium">
                      {typeof value === 'number' ? value.toFixed(2) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Escalation Recommendations */}
          {results.escalation_recommendations && results.escalation_recommendations.length > 0 && (
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <h4 className="font-medium text-yellow-900 mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Escalation Recommendations
              </h4>
              <ul className="space-y-2">
                {results.escalation_recommendations.map((recommendation, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <span>{recommendation}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgenticAnalysisResults;
