import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, Lightbulb, TrendingUp, Users, Zap, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PyTorchLifestyleEngine } from '@/services/pytorch/lifestyleRecommendationEngine';

interface Recommendation {
  id: string;
  situation: string;
  recommendation: string;
  reasoning: string;
  trustScore: number;
  userAdoptionRate: number;
}

const EnhancedLifestyleRecommendations: React.FC = () => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Simulate fetching recommendations from PyTorch-powered engine
        const lifestyleData = {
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

        if (generatedRecommendations) {
          // Map the recommendations to the Recommendation interface
          const mappedRecommendations: Recommendation[] = generatedRecommendations.map(
            (item, index) => ({
              id: `rec-${index}`,
              situation: item.situation_analysis.context,
              recommendation: item.recommendation_vector.actionable_item,
              reasoning: item.health_insights.reasoning,
              trustScore: item.trust_weight,
              userAdoptionRate: item.user_adoption_rate,
            })
          );
          setRecommendations(mappedRecommendations);
        } else {
          setError('Failed to generate recommendations.');
          setRecommendations([]);
        }
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred.');
        setRecommendations([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecommendations();
  }, [user?.id]);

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
        </CardContent>
      </Card>
    );
  }

  if (!recommendations || recommendations.length === 0) {
    return (
      <Card className="bg-gray-50 border-gray-200">
        <CardHeader>
          <CardTitle>No Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">
            No personalized lifestyle recommendations available at this time.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {recommendations.map((rec) => (
        <Card key={rec.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              {rec.situation}
            </CardTitle>
            <CardDescription>
              <TrendingUp className="h-4 w-4 mr-1 inline-block" />
              Trust Score: {rec.trustScore.toFixed(2)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="font-semibold">Recommendation:</p>
            <p>{rec.recommendation}</p>
            <details>
              <summary className="text-sm text-gray-600 hover:text-gray-800 cursor-pointer">
                Why this recommendation?
              </summary>
              <p className="text-sm mt-1">{rec.reasoning}</p>
            </details>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
              <Users className="h-3 w-3 mr-1 inline-block" />
              Adoption Rate: {(rec.userAdoptionRate * 100).toFixed(1)}%
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default EnhancedLifestyleRecommendations;
