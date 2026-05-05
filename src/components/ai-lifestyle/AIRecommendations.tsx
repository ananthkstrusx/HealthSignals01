import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useRealLifestyleData } from '@/hooks/useRealLifestyleData';
import { 
  Card,
  CardContent, 
  CardDescription,
  CardFooter,
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Check, 
  Info, 
  AlertCircle, 
  Sparkles, 
  Loader2, 
  X, 
  Search,
  Apple,
  Dumbbell,
  Moon,
  Brain
} from 'lucide-react';

interface Recommendation {
  id: string;
  title: string;
  description: string;
  category: 'nutrition' | 'physical_activity' | 'sleep' | 'mental_wellbeing' | 'substance_use' | 'medication_adherence' | 'environmental';
  priority: number;
  action_items?: string[];
  is_dismissed: boolean;
}

const categoryIcons: Record<string, React.ReactNode> = {
  nutrition: <span className="text-lg">🍎</span>,
  physical_activity: <span className="text-lg">🏃‍♂️</span>,
  sleep: <span className="text-lg">😴</span>,
  mental_wellbeing: <span className="text-lg">🧘</span>,
  substance_use: <span className="text-lg">🚭</span>,
  medication_adherence: <span className="text-lg">💊</span>,
  environmental: <span className="text-lg">🌱</span>,
};

const categoryColors: Record<string, string> = {
  nutrition: 'bg-green-100 border-green-200 text-green-800',
  physical_activity: 'bg-blue-100 border-blue-200 text-blue-800',
  sleep: 'bg-purple-100 border-purple-200 text-purple-800',
  mental_wellbeing: 'bg-yellow-100 border-yellow-200 text-yellow-800',
  substance_use: 'bg-red-100 border-red-200 text-red-800',
  medication_adherence: 'bg-cyan-100 border-cyan-200 text-cyan-800',
  environmental: 'bg-emerald-100 border-emerald-200 text-emerald-800',
};

const categoryLabels: Record<string, string> = {
  nutrition: 'Nutrition',
  physical_activity: 'Physical Activity',
  sleep: 'Sleep',
  mental_wellbeing: 'Mental Well-being',
  substance_use: 'Substance Use',
  medication_adherence: 'Medication',
  environmental: 'Environmental',
};

const priorityBadges: Record<number, JSX.Element> = {
  1: <Badge variant="destructive">High</Badge>,
  2: <Badge variant="destructive">High</Badge>,
  3: <Badge variant="secondary">Medium</Badge>,
  4: <Badge variant="secondary">Low</Badge>,
  5: <Badge variant="secondary">Low</Badge>,
};

const AIRecommendations = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const {
    isLoading: apiLoading,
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
  } = useRealLifestyleData();

  useEffect(() => {
    if (user) {
      fetchRecommendations();
    }
  }, [user]);

  const fetchRecommendations = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('ai_lifestyle_recommendations')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_dismissed', false)
        .order('priority', { ascending: true });

      if (error) throw error;
      
      const typedData: Recommendation[] = data?.map(item => ({
        ...item,
        action_items: Array.isArray(item.action_items) 
          ? item.action_items.map(actionItem => String(actionItem))
          : [],
        category: item.category as Recommendation['category']
      })) || [];
      
      setRecommendations(typedData);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast({
        title: 'Error',
        description: 'Could not load your recommendations',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const dismissRecommendation = async (id: string) => {
    try {
      const { error } = await supabase
        .from('ai_lifestyle_recommendations')
        .update({ is_dismissed: true, dismissed_at: new Date().toISOString() })
        .eq('id', id);
        
      if (error) throw error;
      
      setRecommendations(recommendations.filter(rec => rec.id !== id));
      toast({
        title: 'Recommendation dismissed',
        description: 'You can always see it again in your history',
      });
    } catch (error) {
      console.error('Error dismissing recommendation:', error);
      toast({
        title: 'Error',
        description: 'Could not dismiss the recommendation',
        variant: 'destructive',
      });
    }
  };

  const handleNutritionSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      searchNutritionData(searchQuery);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Live Lifestyle Data & Recommendations</h2>
        <Badge variant="secondary" className="flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          Real API Data
        </Badge>
      </div>
      
      <Tabs defaultValue="nutrition" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="nutrition" className="flex items-center gap-2">
            <Apple className="h-4 w-4" />
            Nutrition
          </TabsTrigger>
          <TabsTrigger value="exercise" className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4" />
            Exercise
          </TabsTrigger>
          <TabsTrigger value="sleep" className="flex items-center gap-2">
            <Moon className="h-4 w-4" />
            Sleep
          </TabsTrigger>
          <TabsTrigger value="mental" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Mental
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="nutrition" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Nutrition Database Search</CardTitle>
              <CardDescription>Search real nutrition data from USDA FoodData Central</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleNutritionSearch} className="flex gap-2 mb-4">
                <Input
                  placeholder="Search for food (e.g., 'apple', 'chicken breast')"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button type="submit" disabled={apiLoading}>
                  {apiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </form>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {nutritionData.map((food, index) => (
                  <Card key={index} className="p-4">
                    <h4 className="font-medium mb-2">{food.food_name}</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span>Calories: {Math.round(food.nf_calories || 0)}</span>
                      <span>Protein: {Math.round(food.nf_protein || 0)}g</span>
                      <span>Carbs: {Math.round(food.nf_total_carbohydrate || 0)}g</span>
                      <span>Fat: {Math.round(food.nf_total_fat || 0)}g</span>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="exercise" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Exercise Recommendations</CardTitle>
              <CardDescription>Personalized exercise suggestions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                <Button onClick={() => searchExerciseData('chest')} variant="outline" size="sm">
                  Chest
                </Button>
                <Button onClick={() => searchExerciseData('legs')} variant="outline" size="sm">
                  Legs
                </Button>
                <Button onClick={() => searchExerciseData('back')} variant="outline" size="sm">
                  Back
                </Button>
                <Button onClick={() => searchExerciseData(undefined, 'cardio')} variant="outline" size="sm">
                  Cardio
                </Button>
              </div>
              
              <div className="space-y-3">
                {exerciseData.map((exercise, index) => (
                  <Card key={index} className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">{exercise.name}</h4>
                      <Badge variant="outline">{exercise.difficulty}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      <strong>Muscle:</strong> {exercise.muscle} | <strong>Type:</strong> {exercise.type}
                    </p>
                    <p className="text-sm">{exercise.instructions}</p>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="sleep" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sleep Quality Analysis</CardTitle>
              <CardDescription>Calculate your sleep quality based on duration and efficiency</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-sm font-medium">Sleep Duration (hours)</label>
                  <Input
                    type="number"
                    placeholder="8"
                    onChange={(e) => {
                      const hours = parseFloat(e.target.value) || 8;
                      updateSleepQuality(hours * 60, 85); // Default 85% efficiency
                    }}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Sleep Efficiency (%)</label>
                  <Input
                    type="number"
                    placeholder="85"
                    onChange={(e) => {
                      const efficiency = parseFloat(e.target.value) || 85;
                      updateSleepQuality(480, efficiency); // Default 8 hours
                    }}
                  />
                </div>
              </div>
              
              {sleepQuality && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium mb-2">Sleep Quality: {sleepQuality}</h4>
                  <p className="text-sm text-muted-foreground">
                    This assessment is based on your sleep duration and efficiency.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="mental" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Mental Wellbeing Tips</CardTitle>
              <CardDescription>Evidence-based recommendations for mental health</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={loadMentalWellbeingTips} className="mb-4" variant="outline">
                <Sparkles className="h-4 w-4 mr-2" />
                Get New Tips
              </Button>
              
              <div className="space-y-3">
                {mentalWellbeingTips.map((tip, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                    <Check className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                    <span className="text-sm">{tip}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Personalized Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recommendations.map((recommendation) => (
                <Card key={recommendation.id} className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">{recommendation.title}</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => dismissRecommendation(recommendation.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{recommendation.description}</p>
                  
                  {recommendation.action_items && (
                    <div className="space-y-1">
                      {recommendation.action_items.map((item, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                          <Check className="h-3 w-3 text-green-500 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AIRecommendations;
