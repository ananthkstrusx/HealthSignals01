
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Brain, Heart, Activity, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface AIHealthScore {
  id: string;
  created_at: string;
  stress_level: number;
  stress_confidence_score: number;
  hrv_patterns: any;
  sns_pns_balance: any;
  heart_disease_risk_score: number;
  heart_disease_confidence: number;
  hrv_metrics: any;
  arrhythmia_detection: any;
  diabetes_risk_score: number;
  diabetes_confidence: number;
  pulse_wave_variability: any;
  microvascular_patterns: any;
  overall_health_score: number;
  model_explainability: any;
  federated_learning_metadata: any;
}

interface AIHealthScoresPanelProps {
  scanId?: string;
  onHealthScoreCalculated?: (score: any) => void;
}

const AIHealthScoresPanel: React.FC<AIHealthScoresPanelProps> = ({ 
  scanId, 
  onHealthScoreCalculated 
}) => {
  const { user } = useAuth();
  const [healthScores, setHealthScores] = useState<AIHealthScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (user?.id) {
      fetchHealthScores();
    }
  }, [user?.id, scanId]);

  const fetchHealthScores = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      let query = supabase
        .from('ai_health_scores')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (scanId) {
        query = query.eq('scan_id', scanId);
      }

      const { data, error } = await query.limit(10);

      if (error) {
        console.error('Error fetching health scores:', error);
      } else {
        setHealthScores(data || []);
        if (data && data.length > 0 && onHealthScoreCalculated) {
          onHealthScoreCalculated(data[0]);
        }
      }
    } catch (error) {
      console.error('Error in fetchHealthScores:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  const getRiskLevel = (score: number) => {
    if (score <= 20) return 'Low';
    if (score <= 40) return 'Low-Medium';
    if (score <= 60) return 'Medium';
    if (score <= 80) return 'Medium-High';
    return 'High';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Health Scoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading AI health scores...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (healthScores.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Health Scoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No AI health scores available yet.</p>
            <p className="text-sm">Complete a scan to see AI-powered health insights.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const latestScore = healthScores[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Health Scoring
          </div>
          <Badge variant="outline" className="bg-purple-50 text-purple-700">
            Explainable AI
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="stress">Stress Analysis</TabsTrigger>
            <TabsTrigger value="cardiac">Cardiac Risk</TabsTrigger>
            <TabsTrigger value="diabetes">Diabetes Risk</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-900">Overall Health Score</h3>
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                </div>
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {latestScore.overall_health_score?.toFixed(1) || 'N/A'}
                </div>
                <Progress 
                  value={latestScore.overall_health_score || 0} 
                  className="h-2" 
                />
                <p className="text-sm text-gray-600 mt-2">
                  Based on comprehensive AI analysis
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium">Stress Level</span>
                  </div>
                  <Badge variant={getScoreBadgeVariant(100 - (latestScore.stress_level || 0))}>
                    {latestScore.stress_level?.toFixed(1) || 'N/A'}%
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium">Cardiac Risk</span>
                  </div>
                  <Badge variant={getScoreBadgeVariant(100 - (latestScore.heart_disease_risk_score || 0))}>
                    {getRiskLevel(latestScore.heart_disease_risk_score || 0)}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium">Diabetes Risk</span>
                  </div>
                  <Badge variant={getScoreBadgeVariant(100 - (latestScore.diabetes_risk_score || 0))}>
                    {getRiskLevel(latestScore.diabetes_risk_score || 0)}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Federated Learning Status */}
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-900">Federated Learning Active</span>
              </div>
              <p className="text-sm text-green-800">
                Your data contributes to model improvement while preserving privacy
              </p>
              {latestScore.federated_learning_metadata?.participation_nodes && (
                <p className="text-xs text-green-700 mt-1">
                  Network: {latestScore.federated_learning_metadata.participation_nodes} participating nodes
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="stress" className="space-y-4">
            <div className="bg-red-50 rounded-lg p-4">
              <h3 className="font-medium text-red-900 mb-3">Stress Level Analysis</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Stress Level</span>
                    <span className="text-lg font-bold text-red-600">
                      {latestScore.stress_level?.toFixed(1) || 'N/A'}%
                    </span>
                  </div>
                  <Progress value={latestScore.stress_level || 0} className="h-2 mb-2" />
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Confidence: {latestScore.stress_confidence_score?.toFixed(1) || 'N/A'}%</span>
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium block mb-2">ANS Balance</span>
                  {latestScore.sns_pns_balance && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs">Sympathetic</span>
                        <span className="text-xs font-medium">
                          {latestScore.sns_pns_balance.sympathetic?.toFixed(1) || 'N/A'}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs">Parasympathetic</span>
                        <span className="text-xs font-medium">
                          {latestScore.sns_pns_balance.parasympathetic?.toFixed(1) || 'N/A'}%
                        </span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {latestScore.sns_pns_balance.balance || 'N/A'}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 p-3 bg-white rounded border">
                <h4 className="text-sm font-medium mb-2">LSTM + CNN Model Insights</h4>
                <p className="text-xs text-gray-600">
                  Model Version: UBFC_Phys_v2.1 • Temporal pattern analysis with attention mechanisms
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="cardiac" className="space-y-4">
            <div className="bg-orange-50 rounded-lg p-4">
              <h3 className="font-medium text-orange-900 mb-3">Heart Disease Risk Assessment</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Risk Score</span>
                    <span className="text-lg font-bold text-orange-600">
                      {latestScore.heart_disease_risk_score?.toFixed(1) || 'N/A'}%
                    </span>
                  </div>
                  <Progress value={latestScore.heart_disease_risk_score || 0} className="h-2 mb-2" />
                  <div className="text-xs text-gray-600">
                    Risk Level: {getRiskLevel(latestScore.heart_disease_risk_score || 0)}
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium block mb-2">HRV Metrics</span>
                  {latestScore.hrv_metrics && (
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>SDNN:</span>
                        <span>{latestScore.hrv_metrics.sdnn?.toFixed(1) || 'N/A'} ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span>RMSSD:</span>
                        <span>{latestScore.hrv_metrics.rmssd?.toFixed(1) || 'N/A'} ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span>LF/HF Ratio:</span>
                        <span>{latestScore.hrv_metrics.lfHfRatio?.toFixed(2) || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {latestScore.arrhythmia_detection && (
                <div className="mt-4 p-3 bg-white rounded border">
                  <h4 className="text-sm font-medium mb-2">Arrhythmia Detection</h4>
                  <div className="flex items-center justify-between">
                    <span className="text-xs">Status:</span>
                    <Badge variant={latestScore.arrhythmia_detection.detected ? "destructive" : "default"}>
                      {latestScore.arrhythmia_detection.detected ? "Detected" : "Normal"}
                    </Badge>
                  </div>
                  {latestScore.arrhythmia_detection.detected && (
                    <div className="mt-2 text-xs">
                      Type: {latestScore.arrhythmia_detection.type || 'Unknown'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="diabetes" className="space-y-4">
            <div className="bg-yellow-50 rounded-lg p-4">
              <h3 className="font-medium text-yellow-900 mb-3">Diabetes Risk Prediction</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Risk Score</span>
                    <span className="text-lg font-bold text-yellow-600">
                      {latestScore.diabetes_risk_score?.toFixed(1) || 'N/A'}%
                    </span>
                  </div>
                  <Progress value={latestScore.diabetes_risk_score || 0} className="h-2 mb-2" />
                  <div className="text-xs text-gray-600">
                    Risk Level: {getRiskLevel(latestScore.diabetes_risk_score || 0)}
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium block mb-2">Vascular Health</span>
                  {latestScore.microvascular_patterns && (
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Vessel Density:</span>
                        <span>{(latestScore.microvascular_patterns.vessel_density * 100)?.toFixed(1) || 'N/A'}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Perfusion Index:</span>
                        <span>{latestScore.microvascular_patterns.perfusion_index?.toFixed(1) || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 p-3 bg-white rounded border">
                <h4 className="text-sm font-medium mb-2">Multi-Domain GAN Analysis</h4>
                <p className="text-xs text-gray-600">
                  Microvascular circulation patterns analyzed using adversarial learning
                </p>
                <div className="mt-2 text-xs">
                  Confidence: {latestScore.diabetes_confidence?.toFixed(1) || 'N/A'}%
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* AI Explainability Footer */}
        <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-purple-600" />
            <span className="font-medium text-purple-900">AI Transparency & Explainability</span>
          </div>
          <p className="text-sm text-purple-800 mb-2">
            All predictions use state-of-the-art explainable AI models with transparency layers
          </p>
          <div className="flex items-center justify-between text-xs text-purple-700">
            <span>Last Analysis: {formatDate(latestScore.created_at)}</span>
            <span>Federated Learning: Active</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIHealthScoresPanel;
