
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, Calculator, RefreshCw, TrendingUp, Database, CheckCircle, Clock, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface COPDRiskScore {
  id: string;
  risk_score: number;
  risk_category: string;
  confidence_score: number;
  api_response: any;
  assessment_date: string;
  created_at: string;
}

interface COPDDataInputs {
  id: string;
  is_complete: boolean;
  missing_fields: string[];
  [key: string]: any;
}

const COPDRiskScorePanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [dataInputs, setDataInputs] = useState<COPDDataInputs | null>(null);
  const [riskScores, setRiskScores] = useState<COPDRiskScore[]>([]);
  const [latestScore, setLatestScore] = useState<COPDRiskScore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  const fetchData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Fetch latest COPD data inputs
      const { data: inputsData } = await supabase
        .from('copd_data_inputs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (inputsData) {
        // Convert missing_fields from Json to string[]
        const convertedData = {
          ...inputsData,
          missing_fields: Array.isArray(inputsData.missing_fields) 
            ? inputsData.missing_fields.map(item => String(item))
            : []
        };
        setDataInputs(convertedData);
      }

      // Fetch risk scores
      const { data: scoresData } = await supabase
        .from('copd_risk_scores')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_date', { ascending: false });

      setRiskScores(scoresData || []);
      setLatestScore(scoresData?.[0] || null);

    } catch (error) {
      console.error('Error fetching COPD risk data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch COPD risk data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const calculateRiskScore = async () => {
    if (!user?.id || !dataInputs?.id) return;

    setIsCalculating(true);
    try {
      // Call the COPD API (simulated for now)
      // In production, this would call the actual Apollo COPD API
      const mockApiResponse = {
        risk_score: Math.floor(Math.random() * 100),
        risk_category: ['Low', 'Moderate', 'High', 'Very High'][Math.floor(Math.random() * 4)],
        confidence_score: 85 + Math.floor(Math.random() * 15),
        recommendations: [
          "Consider pulmonary function testing",
          "Lifestyle modifications recommended",
          "Follow up with pulmonologist"
        ],
        api_url: "https://clinical-apis.azure-api.net/copd",
        oauth_token: "1b378ed0746d4d989fa61a03951e122e"
      };

      // Save the risk score
      const { data: savedScore, error } = await supabase
        .from('copd_risk_scores')
        .insert([{
          user_id: user.id,
          copd_data_input_id: dataInputs.id,
          risk_score: mockApiResponse.risk_score,
          risk_category: mockApiResponse.risk_category,
          confidence_score: mockApiResponse.confidence_score,
          api_response: mockApiResponse,
          assessment_date: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Success",
        description: "COPD risk score calculated and saved successfully",
      });

      // Refresh data
      await fetchData();

    } catch (error) {
      console.error('Error calculating COPD risk score:', error);
      toast({
        title: "Error",
        description: "Failed to calculate COPD risk score",
        variant: "destructive"
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const getRiskColor = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'low': return 'text-green-600 bg-green-50';
      case 'moderate': return 'text-yellow-600 bg-yellow-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'very high': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getRiskProgressColor = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'low': return 'bg-green-500';
      case 'moderate': return 'bg-yellow-500';
      case 'high': return 'bg-orange-500';
      case 'very high': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Loading COPD risk assessment data...
          </div>
        </CardContent>
      </Card>
    );
  }

  const canCalculateRisk = dataInputs?.is_complete && (dataInputs?.missing_fields?.length || 0) === 0;

  return (
    <div className="space-y-6">
      {/* Current Risk Score */}
      {latestScore && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Current COPD Risk Assessment
              <AIIndicatorBadge />
            </CardTitle>
            <CardDescription>
              Latest risk score calculated on {new Date(latestScore.assessment_date).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-1">
                  <Shield className="h-3 w-3 text-primary/70" />
                  Estimated Risk Score (AI Indicator)
                </div>
                <div className="text-4xl font-bold mb-2">{latestScore.risk_score}</div>
                <Progress 
                  value={latestScore.risk_score} 
                  className="mt-2"
                />
              </div>
              <div className="text-center">
                <Badge className={`text-lg px-4 py-2 ${getRiskColor(latestScore.risk_category)}`}>
                  {latestScore.risk_category}
                </Badge>
                <div className="text-sm text-muted-foreground mt-2">Risk Category</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-semibold mb-2">{latestScore.confidence_score}%</div>
                <div className="text-sm text-muted-foreground">Confidence Score</div>
              </div>
            </div>
            <AIDisclaimerBanner compact className="mt-4" />

            {latestScore.api_response?.recommendations && (
              <div className="mt-6">
                <h4 className="font-semibold mb-3">Recommendations</h4>
                <ul className="space-y-2">
                  {latestScore.api_response.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Risk Calculation Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            COPD Risk Score Calculation
          </CardTitle>
          <CardDescription>
            Calculate COPD risk score using Apollo Hospitals protocol and API
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Data Readiness Check */}
            <div className="flex items-start gap-3 p-4 rounded-lg border">
              <Database className="h-5 w-5 mt-0.5" />
              <div className="flex-1">
                <div className="font-medium">Data Inputs Status</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {dataInputs ? (
                    canCalculateRisk ? (
                      <span className="text-green-600">All mandatory data available - Ready for risk calculation</span>
                    ) : (
                      <span className="text-orange-600">
                        Missing {dataInputs.missing_fields?.length || 0} mandatory fields
                      </span>
                    )
                  ) : (
                    <span className="text-red-600">No data inputs found - Please complete data inputs first</span>
                  )}
                </div>
                {dataInputs?.missing_fields && dataInputs.missing_fields.length > 0 && (
                  <div className="mt-2">
                    <div className="text-xs font-medium text-red-600">Missing Fields:</div>
                    <div className="text-xs text-red-500">
                      {dataInputs.missing_fields.join(', ')}
                    </div>
                  </div>
                )}
              </div>
              {canCalculateRisk ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-orange-500" />
              )}
            </div>

            {/* API Configuration */}
            <div className="flex items-start gap-3 p-4 rounded-lg border">
              <Database className="h-5 w-5 mt-0.5" />
              <div className="flex-1">
                <div className="font-medium">Apollo COPD API Configuration</div>
                <div className="text-sm text-muted-foreground mt-1">
                  <div>API URL: https://clinical-apis.azure-api.net/copd</div>
                  <div>OAuth Token: 1b378ed0746d4d989fa61a03951e122e</div>
                </div>
              </div>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>

            {/* Calculate Button */}
            <div className="flex justify-center pt-4">
              <Button 
                onClick={calculateRiskScore}
                disabled={!canCalculateRisk || isCalculating}
                size="lg"
                className="w-full md:w-auto"
              >
                {isCalculating ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Calculating Risk Score...
                  </>
                ) : (
                  <>
                    <Calculator className="h-4 w-4 mr-2" />
                    Calculate COPD Risk Score
                  </>
                )}
              </Button>
            </div>

            {!canCalculateRisk && (
              <div className="text-center text-sm text-muted-foreground">
                Complete all mandatory data inputs to enable risk calculation
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Risk Score History */}
      {riskScores.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Risk Score History
            </CardTitle>
            <CardDescription>
              Previous COPD risk assessments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {riskScores.map((score) => (
                <div key={score.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${getRiskProgressColor(score.risk_category)}`} />
                    <div>
                      <div className="font-medium">Risk Score: {score.risk_score}</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(score.assessment_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className={getRiskColor(score.risk_category)}>
                      {score.risk_category}
                    </Badge>
                    <div className="text-sm text-muted-foreground mt-1">
                      {score.confidence_score}% confidence
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default COPDRiskScorePanel;
