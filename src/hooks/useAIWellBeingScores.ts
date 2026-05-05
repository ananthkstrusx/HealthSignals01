
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface AIWellBeingScore {
  id: string;
  user_id: string;
  overall_score: number;
  score_category: string;
  ai_module_scores: Record<string, any>;
  calculation_metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface ServiceData {
  id: string;
  name: string;
  weight: number;
  score: number;
  available: boolean;
}

export const useAIWellBeingScores = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [scores, setScores] = useState<AIWellBeingScore[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const getScoreCategory = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Good';
    if (score >= 70) return 'Fair';
    if (score >= 60) return 'Poor';
    return 'Critical';
  };

  const saveScore = async (
    overallScore: number,
    services: ServiceData[]
  ): Promise<boolean> => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "You must be logged in to save scores",
        variant: "destructive",
      });
      return false;
    }

    setIsLoading(true);
    try {
      const category = getScoreCategory(overallScore);
      
      // Prepare service scores for storage
      const serviceScores = services.reduce((acc, service) => {
        acc[service.id] = {
          name: service.name,
          weight: service.weight,
          score: service.score,
          available: service.available
        };
        return acc;
      }, {} as Record<string, any>);

      // Calculate metadata
      const availableServices = services.filter(service => service.available);
      const totalWeight = availableServices.reduce((sum, service) => sum + service.weight, 0);
      
      const calculationMetadata = {
        total_services: services.length,
        available_services: availableServices.length,
        total_weight: totalWeight,
        calculation_date: new Date().toISOString(),
        normalized: totalWeight < 100
      };

      const { data, error } = await supabase
        .from('ai_wellbeing_scores')
        .insert({
          user_id: user.id,
          overall_score: overallScore,
          score_category: category,
          risk_level: category === 'Excellent' ? 'Low' : category === 'Good' ? 'Medium' : 'High',
          ai_module_scores: serviceScores,
          clinical_module_scores: {},
          weighted_contributions: {},
          calculation_metadata: calculationMetadata,
          correlation_adjustments: {},
          personalized_insights: [],
          improvement_recommendations: []
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving score:', error);
        toast({
          title: "Error",
          description: "Failed to save Well Being Score",
          variant: "destructive",
        });
        return false;
      }

      if (data) {
        // Type cast the data to match our interface
        const typedScore: AIWellBeingScore = {
          ...data,
          ai_module_scores: data.ai_module_scores as Record<string, any>,
          calculation_metadata: data.calculation_metadata as Record<string, any>
        };
        
        setScores(prev => [typedScore, ...prev]);
        toast({
          title: "Score Saved",
          description: `Well Being Score of ${overallScore} saved successfully`,
        });
        return true;
      }
    } catch (error) {
      console.error('Unexpected error saving score:', error);
      toast({
        title: "Error", 
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
    return false;
  };

  const fetchScores = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_wellbeing_scores')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching scores:', error);
        toast({
          title: "Error",
          description: "Failed to load Well Being Scores",
          variant: "destructive",
        });
        return;
      }

      // Type cast the data to match our interface
      const typedScores: AIWellBeingScore[] = (data || []).map(score => ({
        ...score,
        ai_module_scores: score.ai_module_scores as Record<string, any> || {},
        calculation_metadata: score.calculation_metadata as Record<string, any>
      }));

      setScores(typedScores);
    } catch (error) {
      console.error('Unexpected error fetching scores:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getLatestScore = (): AIWellBeingScore | null => {
    return scores.length > 0 ? scores[0] : null;
  };

  useEffect(() => {
    if (user?.id) {
      fetchScores();
    }
  }, [user?.id]);

  return {
    scores,
    isLoading,
    saveScore,
    fetchScores,
    getLatestScore
  };
};
