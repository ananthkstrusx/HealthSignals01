
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  searchFood, 
  searchExercises, 
  calculateSleepQuality, 
  getMentalWellbeingTips,
  getActivityRecommendations,
  type NutritionData,
  type ExerciseData
} from '@/services/lifestyleApiService';

export const useRealLifestyleData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [nutritionData, setNutritionData] = useState<NutritionData[]>([]);
  const [exerciseData, setExerciseData] = useState<ExerciseData[]>([]);
  const [sleepQuality, setSleepQuality] = useState<string>('');
  const [mentalWellbeingTips, setMentalWellbeingTips] = useState<string[]>([]);
  const [activityRecommendations, setActivityRecommendations] = useState<string[]>([]);

  // Search for nutrition data
  const searchNutritionData = async (query: string) => {
    if (!query.trim()) return;
    
    setIsLoading(true);
    try {
      const data = await searchFood(query);
      setNutritionData(data);
      
      if (data.length === 0) {
        toast({
          title: 'No Results',
          description: 'No nutrition data found for your search.',
          variant: 'default',
        });
      }
    } catch (error) {
      toast({
        title: 'Search Failed',
        description: 'Failed to fetch nutrition data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Search for exercise data
  const searchExerciseData = async (muscle?: string, type?: string) => {
    setIsLoading(true);
    try {
      const data = await searchExercises(muscle, type);
      setExerciseData(data);
    } catch (error) {
      toast({
        title: 'Search Failed',
        description: 'Failed to fetch exercise data. Showing fallback exercises.',
        variant: 'default',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate sleep quality
  const updateSleepQuality = (duration: number, efficiency: number) => {
    const quality = calculateSleepQuality(duration, efficiency);
    setSleepQuality(quality);
  };

  // Load mental wellbeing tips
  const loadMentalWellbeingTips = () => {
    const tips = getMentalWellbeingTips();
    setMentalWellbeingTips(tips.slice(0, 4)); // Show 4 random tips
  };

  // Load activity recommendations
  const loadActivityRecommendations = (activityLevel: 'low' | 'moderate' | 'high') => {
    const recommendations = getActivityRecommendations(activityLevel);
    setActivityRecommendations(recommendations);
  };

  // Initialize data on mount
  useEffect(() => {
    if (user) {
      loadMentalWellbeingTips();
      loadActivityRecommendations('moderate'); // Default to moderate
      searchExerciseData(); // Load default exercises
    }
  }, [user]);

  return {
    isLoading,
    nutritionData,
    exerciseData,
    sleepQuality,
    mentalWellbeingTips,
    activityRecommendations,
    searchNutritionData,
    searchExerciseData,
    updateSleepQuality,
    loadMentalWellbeingTips,
    loadActivityRecommendations,
  };
};
