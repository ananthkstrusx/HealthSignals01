
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  Brain, 
  Shield, 
  User, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  TrendingUp,
  Eye,
  Heart
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface WorkflowResult {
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

interface AgenticResultsDisplayProps {
  workflowId?: string;
}

const AgenticResultsDisplay: React.FC<AgenticResultsDisplayProps> = ({ workflowId }) => {
  const { user } = useAuth();
  const [results, setResults] = useState<WorkflowResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<WorkflowResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      if (!user?.id) return;

      setLoading(true);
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
          console.error('Error fetching results:', error);
          return;
        }

        setResults(data || []);
        if (data && data.length > 0) {
          setSelectedResult(data[0]);
        }
      } catch (error) {
        console.error('Unexpected error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [user?.id, workflowId]);

  const formatConfidence = (confidence: number) => {
    return Math.round(confidence * 100);
  };

  const getRiskLevel = (score: number) => {
    if (score < 0.3) return { level: 'Low', color: 'text-green-600', bg: 'bg-green-100' };
    if (score < 0.7) return { level: 'Moderate', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { level: 'High', color: 'text-red-600', bg: 'bg-red-100' };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!results.length) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Analysis Results</h3>
          <p className="text-gray-600">Run an agentic analysis to see results here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Results Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{results.length}</p>
                <p className="text-sm text-gray-600">Completed Analyses</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">
                  {selectedResult ? formatConfidence(selectedResult.overall_confidence) : 0}%
                </p>
                <p className="text-sm text-gray-600">Overall Confidence</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-lg font-bold">
                  {selectedResult ? new Date(selectedResult.created_at).toLocaleDateString() : 'N/A'}
                </p>
                <p className="text-sm text-gray-600">Latest Analysis</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Results */}
      {selectedResult && (
        <Tabs defaultValue="spectral" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
            <TabsTrigger value="spectral" className="flex items-center gap-1">
              <Activity className="h-4 w-4" />
              Spectral
            </TabsTrigger>
            <TabsTrigger value="biomarkers" className="flex items-center gap-1">
              <Brain className="h-4 w-4" />
              Biomarkers
            </TabsTrigger>
            <TabsTrigger value="progression" className="flex items-center gap-1">
              <AlertTriangle className="h-4 w-4" />
              Progression
            </TabsTrigger>
            <TabsTrigger value="fairness" className="flex items-center gap-1">
              <Shield className="h-4 w-4" />
              Fairness
            </TabsTrigger>
            <TabsTrigger value="clinical" className="flex items-center gap-1">
              <User className="h-4 w-4" />
              Clinical
            </TabsTrigger>
          </TabsList>

          <TabsContent value="spectral" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-600" />
                  Spectral Analysis Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-900">Waveform Data</h4>
                    {selectedResult.spectral_analysis.waveform_data && (
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Heart Rate:</span>
                          <span className="font-medium">
                            {Math.round(selectedResult.spectral_analysis.waveform_data.heart_rate)} bpm
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">HRV RMSSD:</span>
                          <span className="font-medium">
                            {Math.round(selectedResult.spectral_analysis.waveform_data.hrv_rmssd)} ms
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Signal Quality:</span>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={selectedResult.spectral_analysis.waveform_data.signal_quality * 100} 
                              className="w-20" 
                            />
                            <span className="text-sm">
                              {Math.round(selectedResult.spectral_analysis.waveform_data.signal_quality * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-900">Calibration Status</h4>
                    {selectedResult.spectral_analysis.calibration_applied && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            Fitzpatrick Type {selectedResult.spectral_analysis.calibration_applied.fitzpatrick_type}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedResult.spectral_analysis.calibration_applied.melanin_correction ? (
                            <Badge className="bg-green-100 text-green-800">
                              Melanin Correction Applied
                            </Badge>
                          ) : (
                            <Badge variant="outline">No Correction Needed</Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="biomarkers" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  Biomarker Interpretation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-900">Biomarker Estimates</h4>
                    {selectedResult.biomarker_interpretation.biomarker_estimates && (
                      <div className="space-y-3">
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Eye className="h-4 w-4 text-blue-600" />
                            <span className="font-medium text-blue-900">Vascular-Ocular Index</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={selectedResult.biomarker_interpretation.biomarker_estimates.vascular_ocular_index * 100} 
                              className="flex-1" 
                            />
                            <span className="text-sm font-medium">
                              {(selectedResult.biomarker_interpretation.biomarker_estimates.vascular_ocular_index * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-green-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Heart className="h-4 w-4 text-green-600" />
                            <span className="font-medium text-green-900">Oxygenation Proxy</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={selectedResult.biomarker_interpretation.biomarker_estimates.oxygenation_proxy * 100} 
                              className="flex-1" 
                            />
                            <span className="text-sm font-medium">
                              {(selectedResult.biomarker_interpretation.biomarker_estimates.oxygenation_proxy * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-purple-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Activity className="h-4 w-4 text-purple-600" />
                            <span className="font-medium text-purple-900">Perfusion Index</span>
                          </div>
                          <p className="text-sm">
                            {selectedResult.biomarker_interpretation.biomarker_estimates.perfusion_index.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-900">Trend Analysis</h4>
                    {selectedResult.biomarker_interpretation.trend_analysis && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Progression Score:</span>
                          <Badge variant="outline">
                            {(selectedResult.biomarker_interpretation.trend_analysis.progression_score * 100).toFixed(0)}%
                          </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Stability Index:</span>
                          <Badge className="bg-green-100 text-green-800">
                            {(selectedResult.biomarker_interpretation.trend_analysis.stability_index * 100).toFixed(0)}%
                          </Badge>
                        </div>
                      </div>
                    )}

                    {selectedResult.biomarker_interpretation.anomaly_detection && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          {selectedResult.biomarker_interpretation.anomaly_detection.pattern_irregularities
                            ? 'Pattern irregularities detected - recommend follow-up'
                            : 'No significant anomalies detected'
                          }
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="progression" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  Disease Progression Modeling
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedResult.disease_progression_model.progression_trajectories && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-gray-900">Cardiac Risk Trajectory</h4>
                        <div className="space-y-3">
                          {Object.entries(selectedResult.disease_progression_model.progression_trajectories.cardiac_risk).map(([key, value]) => {
                            const risk = getRiskLevel(value as number);
                            return (
                              <div key={key} className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 capitalize">
                                  {key.replace('_', ' ')}:
                                </span>
                                <Badge className={`${risk.bg} ${risk.color} border-none`}>
                                  {risk.level} ({Math.round((value as number) * 100)}%)
                                </Badge>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="font-medium text-gray-900">Neurological Assessment</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Cognitive Decline Probability:</span>
                            <Badge variant="outline">
                              {Math.round(selectedResult.disease_progression_model.progression_trajectories.neurological_risk.cognitive_decline_probability * 100)}%
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Timeline:</span>
                            <span className="text-sm font-medium">
                              {Math.round(selectedResult.disease_progression_model.progression_trajectories.neurological_risk.timeline_months)} months
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-900">Overall Risk Stratification:</span>
                        <Badge 
                          className={
                            selectedResult.disease_progression_model.risk_stratification === 'low' 
                              ? 'bg-green-100 text-green-800' 
                              : selectedResult.disease_progression_model.risk_stratification === 'moderate'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }
                        >
                          {selectedResult.disease_progression_model.risk_stratification.toUpperCase()} RISK
                        </Badge>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fairness" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  Fairness Validation
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedResult.fairness_audit.bias_assessment && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-blue-50 rounded-lg text-center">
                        <h4 className="font-medium text-blue-900 mb-2">Fitzpatrick Disparity</h4>
                        <p className="text-2xl font-bold text-blue-700">
                          {(selectedResult.fairness_audit.bias_assessment.fitzpatrick_disparity * 100).toFixed(1)}%
                        </p>
                        <p className="text-xs text-blue-600 mt-1">Lower is better</p>
                      </div>

                      <div className="p-4 bg-green-50 rounded-lg text-center">
                        <h4 className="font-medium text-green-900 mb-2">Gender Parity</h4>
                        <p className="text-2xl font-bold text-green-700">
                          {(selectedResult.fairness_audit.bias_assessment.gender_parity_index * 100).toFixed(1)}%
                        </p>
                        <p className="text-xs text-green-600 mt-1">Higher is better</p>
                      </div>

                      <div className="p-4 bg-purple-50 rounded-lg text-center">
                        <h4 className="font-medium text-purple-900 mb-2">Overall Fairness</h4>
                        <p className="text-2xl font-bold text-purple-700">
                          {(selectedResult.fairness_audit.audit_results.overall_fairness_score * 100).toFixed(1)}%
                        </p>
                        <p className="text-xs text-purple-600 mt-1">Audit score</p>
                      </div>
                    </div>

                    {selectedResult.fairness_audit.audit_results.flagged_disparities > 0 && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          {selectedResult.fairness_audit.audit_results.flagged_disparities} potential fairness issues detected.
                          Recommended corrections: {selectedResult.fairness_audit.audit_results.recommended_corrections.join(', ')}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clinical" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  Clinical Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedResult.clinical_recommendations.clinical_summary && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Primary Findings</h4>
                      <div className="space-y-2">
                        {selectedResult.clinical_recommendations.clinical_summary.primary_findings.map((finding: string, index: number) => (
                          <div key={index} className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="text-sm">{finding}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedResult.clinical_recommendations.clinical_summary.risk_alerts.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Risk Alerts</h4>
                        <div className="space-y-2">
                          {selectedResult.clinical_recommendations.clinical_summary.risk_alerts.map((alert: string, index: number) => (
                            <Alert key={index}>
                              <AlertTriangle className="h-4 w-4" />
                              <AlertDescription>{alert}</AlertDescription>
                            </Alert>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Recommendations</h4>
                      <div className="space-y-2">
                        {selectedResult.clinical_recommendations.clinical_summary.recommendations.map((rec: string, index: number) => (
                          <div key={index} className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                            <span className="text-sm">{rec}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="font-medium text-gray-900 mb-2">Deployment Status</h4>
                      <div className="flex items-center gap-4">
                        <Badge 
                          className={
                            selectedResult.clinical_recommendations.deployment_readiness.edge_deployment_safe
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }
                        >
                          {selectedResult.clinical_recommendations.deployment_readiness.edge_deployment_safe 
                            ? 'Edge Deployment Safe' 
                            : 'Requires Review'
                          }
                        </Badge>
                        <span className="text-sm text-gray-600">
                          Confidence Threshold: {Math.round(selectedResult.clinical_recommendations.deployment_readiness.confidence_threshold * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900 mb-2">Clinical Summary</h4>
                      <p className="text-sm text-gray-700">
                        {selectedResult.clinical_recommendations.human_readable_summary}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default AgenticResultsDisplay;
