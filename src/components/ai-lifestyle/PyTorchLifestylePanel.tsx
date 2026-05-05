
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, Lightbulb, TrendingUp, Users, Zap, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PyTorchLifestyleEngine, type RecommendationInput, type PyTorchLifestyleRecommendation } from '@/services/pytorch/lifestyleRecommendationEngine';

const PyTorchLifestylePanel: React.FC = () => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<PyTorchLifestyleRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const lifestyleData: RecommendationInput = {
          sleep_quality: Math.random() * 5,
          stress_level: Math.random() * 5,
          activity_level: Math.random() * 5,
          diet_quality: Math.random() * 5,
          social_interaction: Math.random() * 5,
        };

        const generatedRecommendations = await PyTorchLifestyleEngine.generateRecommendations(
          user?.id || 'test_user',
          lifestyleData
        );

        setRecommendations(generatedRecommendations);
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred.');
        setRecommendations([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecommendations();
  }, [user?.id]);

  const handleGenerateRecommendations = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const lifestyleData: RecommendationInput = {
        sleep_quality: Math.random() * 5,
        stress_level: Math.random() * 5,
        activity_level: Math.random() * 5,
        diet_quality: Math.random() * 5,
        social_interaction: Math.random() * 5,
      };

      const generatedRecommendations = await PyTorchLifestyleEngine.generateRecommendations(
        user?.id || 'test_user',
        lifestyleData
      );

      setRecommendations(generatedRecommendations);
    } catch (err: any) {
      setError(err.message || 'Failed to generate recommendations.');
      setRecommendations([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedback = async (recommendationId: string, feedback: any) => {
    try {
      await PyTorchLifestyleEngine.processUserFeedback(
        user?.id || 'test_user',
        recommendationId,
        feedback
      );
    } catch (err) {
      console.error('Failed to process feedback:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <CardTitle>
                  <Skeleton className="h-4 w-32" />
                </CardTitle>
                <CardDescription>
                  <Skeleton className="h-3 w-48" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-red-100 border-red-200">
        <CardHeader>
          <CardTitle className="text-red-500">Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-700">{error}</p>
          <Button onClick={handleGenerateRecommendations} className="mt-4">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <Brain className="h-6 w-6" />
            PyTorch Lifestyle Analysis
          </CardTitle>
          <CardDescription>
            Advanced machine learning powered lifestyle recommendations using PyTorch models
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGenerateRecommendations} className="w-full">
            <Zap className="h-4 w-4 mr-2" />
            Generate New Recommendations
          </Button>
        </CardContent>
      </Card>

      {recommendations.length === 0 ? (
        <Card className="bg-gray-50 border-gray-200">
          <CardHeader>
            <CardTitle>No Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500">
              No PyTorch lifestyle recommendations available at this time.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendations.map((rec, index) => (
            <Card key={`recommendation-${index}`} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  {rec.situation_analysis?.situation_label || 'Lifestyle Recommendation'}
                </CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <Badge variant={rec.situation_analysis?.urgency_level > 7 ? 'destructive' : 'secondary'}>
                    Urgency: {rec.situation_analysis?.urgency_level}/10
                  </Badge>
                  {rec.situation_analysis?.risk_flags && rec.situation_analysis.risk_flags.length > 0 && (
                    <Badge variant="outline">
                      {rec.situation_analysis.risk_flags.length} Risk Factor(s)
                    </Badge>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Recommendation:</h4>
                  <p className="text-sm">{rec.recommendation_vector.actionable_item}</p>
                  <Badge 
                    variant="outline" 
                    className="mt-2"
                  >
                    Difficulty: {rec.recommendation_vector.implementation_difficulty}/5
                  </Badge>
                </div>

                {rec.recommendation_vector?.recommendations && rec.recommendation_vector.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2">Action Steps:</h4>
                    <ul className="text-sm space-y-1">
                      {rec.recommendation_vector.recommendations.map((step, stepIndex) => (
                        <li key={stepIndex} className="flex items-start gap-2">
                          <span className="text-blue-500">•</span>
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <details className="group">
                  <summary className="text-sm text-gray-600 hover:text-gray-800 cursor-pointer">
                    Why this recommendation?
                  </summary>
                  <div className="mt-2 text-sm space-y-2">
                    <p><strong>Reasoning:</strong> {rec.health_insights.reasoning}</p>
                    {rec.health_insights.supporting_evidence && rec.health_insights.supporting_evidence.length > 0 && (
                      <div>
                        <strong>Evidence:</strong>
                        <ul className="mt-1 space-y-1">
                          {rec.health_insights.supporting_evidence.map((evidence, evidenceIndex) => (
                            <li key={evidenceIndex} className="text-xs text-gray-600">• {evidence}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rec.health_insights?.attribution_analysis && (
                      <div className="text-xs text-gray-500">
                        <strong>Primary Factors:</strong> {JSON.stringify(rec.health_insights.attribution_analysis)}
                      </div>
                    )}
                  </div>
                </details>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    Trust: {(rec.trust_weight * 100).toFixed(0)}%
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Adoption: {(rec.user_adoption_rate * 100).toFixed(0)}%
                  </div>
                </div>

                {rec.explainability_data && (
                  <details className="group">
                    <summary className="text-xs text-gray-500 hover:text-gray-700 cursor-pointer">
                      Model Insights (Confidence: {rec.explainability_data.model_confidence})
                    </summary>
                    <div className="mt-1 text-xs text-gray-500">
                      {JSON.stringify(rec.explainability_data.feature_importance, null, 2)}
                    </div>
                  </details>
                )}

                <div className="pt-3 border-t">
                  <details className="group">
                    <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                      Personalization Details
                    </summary>
                    <div className="mt-2 text-xs text-gray-600 space-y-1">
                      {rec.fitzpatrick_adjustments && Object.keys(rec.fitzpatrick_adjustments).length > 0 && (
                        <div>
                          <strong>Skin Type Adjustments:</strong>
                          {Object.entries(rec.fitzpatrick_adjustments).map(([key, value]) => (
                            <div key={key} className="ml-2">• {key}: {value}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleFeedback(`recommendation-${index}`, { helpful: true })}
                  >
                    👍 Helpful
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleFeedback(`recommendation-${index}`, { helpful: false })}
                  >
                    👎 Not Helpful
                  </Button>
                </div>

                {rec.created_at && (
                  <div className="text-xs text-gray-400 pt-2 border-t">
                    Generated: {new Date(rec.created_at).toLocaleString()}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default PyTorchLifestylePanel;
