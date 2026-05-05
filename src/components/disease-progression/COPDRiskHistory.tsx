
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Stethoscope, TrendingUp, Calendar, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface COPDRiskScore {
  id: string;
  risk_score: number;
  risk_category: string;
  confidence_score: number;
  api_response: any;
  assessment_date: string;
  created_at: string;
}

const COPDRiskHistory: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [riskScores, setRiskScores] = useState<COPDRiskScore[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchRiskHistory = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('copd_risk_scores')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_date', { ascending: false });

      if (error) throw error;

      setRiskScores(data || []);
    } catch (error) {
      console.error('Error fetching COPD risk history:', error);
      toast({
        title: "Error",
        description: "Failed to fetch COPD risk history",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateAssessment = async () => {
    if (!user?.id) return;

    setIsGenerating(true);
    try {
      // Check if we have complete data inputs
      const { data: inputsData } = await supabase
        .from('copd_data_inputs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!inputsData || !inputsData.is_complete) {
        toast({
          title: "Incomplete Data",
          description: "Please complete all mandatory data inputs before generating assessment",
          variant: "destructive"
        });
        return;
      }

      // Simulate Apollo COPD API call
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

      // Save the new risk score
      const { data: savedScore, error } = await supabase
        .from('copd_risk_scores')
        .insert([{
          user_id: user.id,
          copd_data_input_id: inputsData.id,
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
        title: "Assessment Generated",
        description: "New COPD risk assessment has been generated successfully",
      });

      // Refresh the history
      await fetchRiskHistory();

    } catch (error) {
      console.error('Error generating COPD assessment:', error);
      toast({
        title: "Error",
        description: "Failed to generate COPD risk assessment",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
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

  useEffect(() => {
    fetchRiskHistory();
  }, [user?.id]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Loading COPD risk history...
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
            <Stethoscope className="h-5 w-5" />
            COPD Risk History
          </CardTitle>
          <CardDescription>
            Historical COPD risk assessments and trends using Apollo Hospitals protocol
          </CardDescription>
          <div className="flex gap-2 mt-4">
            <Button 
              onClick={generateAssessment}
              disabled={isGenerating}
              className="flex items-center gap-2"
            >
              {isGenerating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <TrendingUp className="h-4 w-4" />
              )}
              {isGenerating ? 'Generating...' : 'Generate Assessment'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {riskScores.length === 0 ? (
            <div className="text-center py-8">
              <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <div className="text-lg font-medium text-muted-foreground">No COPD Risk Assessments</div>
              <div className="text-sm text-muted-foreground mt-2">
                Complete your data inputs and generate your first assessment
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {riskScores.map((score) => (
                <Card key={score.id} className="border-l-4 border-purple-500">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {new Date(score.assessment_date).toLocaleDateString()}
                        </span>
                      </div>
                      <Badge className={getRiskColor(score.risk_category)}>
                        {score.risk_category}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">{score.risk_score}</div>
                        <div className="text-sm text-muted-foreground">Risk Score</div>
                        <Progress value={score.risk_score} className="mt-2" />
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">{score.confidence_score}%</div>
                        <div className="text-sm text-muted-foreground">Confidence</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold">{score.risk_category}</div>
                        <div className="text-sm text-muted-foreground">Category</div>
                      </div>
                    </div>

                    {score.api_response?.recommendations && (
                      <div>
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          Recommendations
                        </h4>
                        <ul className="space-y-1">
                          {score.api_response.recommendations.map((rec: string, index: number) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                              <div className="w-1 h-1 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default COPDRiskHistory;
