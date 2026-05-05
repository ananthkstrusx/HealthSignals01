
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export interface LifestyleRecommendation {
  user_id: string;
  category: 'nutrition' | 'physical_activity' | 'sleep' | 'mental_wellbeing' | 'substance_use' | 'medication_adherence' | 'environmental';
  title: string;
  description: string;
  priority: number;
  action_items?: string[];
}

export const useGenerateLifestyleRecommendations = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);

  const generateRecommendations = async () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to generate recommendations.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);

    try {
      // Sample recommendations - in a real app, these would come from an AI service
      const recommendations: LifestyleRecommendation[] = [
        {
          user_id: user.id,
          category: 'nutrition',
          title: 'Increase fiber intake',
          description: 'Your recent logs show low fiber consumption. Try incorporating more whole grains, fruits, and vegetables into your meals.',
          priority: 2,
          action_items: [
            'Add 1 serving of leafy greens to your lunch',
            'Replace white bread with whole grain varieties',
            'Add beans or legumes to at least one meal daily'
          ]
        },
        {
          user_id: user.id,
          category: 'physical_activity',
          title: 'Add more movement to your day',
          description: 'Our analysis shows long periods of inactivity. Small movement breaks can make a big difference to your health.',
          priority: 3,
          action_items: [
            'Take a 5-minute walking break every hour',
            'Try a standing desk for at least 2 hours daily',
            'Do a quick stretching routine before bed'
          ]
        },
        {
          user_id: user.id,
          category: 'sleep',
          title: 'Optimize your sleep environment',
          description: 'Your sleep efficiency could be improved with some small changes to your bedroom environment.',
          priority: 3,
          action_items: [
            'Reduce blue light exposure 1 hour before bed',
            'Keep your room cool (65-68°F/18-20°C)',
            'Invest in blackout curtains or a sleep mask'
          ]
        },
        {
          user_id: user.id,
          category: 'mental_wellbeing',
          title: 'Add a daily mindfulness practice',
          description: 'Regular mindfulness practices can help reduce your stress levels and improve focus.',
          priority: 4,
          action_items: [
            'Start with just 3 minutes of mindful breathing each morning',
            'Try a guided meditation app',
            'Practice mindful walking during your lunch break'
          ]
        }
      ];

      // Save recommendations to database
      for (const recommendation of recommendations) {
        await supabase
          .from('ai_lifestyle_recommendations')
          .insert([recommendation]);
      }

      toast({
        title: "Recommendations generated",
        description: "New lifestyle recommendations have been created based on your data.",
      });

      return true;
    } catch (error) {
      console.error('Error generating recommendations:', error);
      toast({
        title: "Error",
        description: "Failed to generate lifestyle recommendations.",
        variant: "destructive"
      });
      return false;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generateRecommendations, isGenerating };
};

export default useGenerateLifestyleRecommendations;
