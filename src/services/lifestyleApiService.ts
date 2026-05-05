
// Free API integrations for lifestyle data
export interface NutritionData {
  food_name: string;
  serving_qty: number;
  serving_unit: string;
  serving_weight_grams: number;
  nf_calories: number;
  nf_total_fat: number;
  nf_saturated_fat: number;
  nf_cholesterol: number;
  nf_sodium: number;
  nf_total_carbohydrate: number;
  nf_dietary_fiber: number;
  nf_sugars: number;
  nf_protein: number;
  nf_potassium: number;
  photo?: {
    thumb: string;
  };
}

export interface ExerciseData {
  name: string;
  type: string;
  muscle: string;
  equipment: string;
  difficulty: string;
  instructions: string;
}

// Free nutrition API (no key required for basic queries)
export const searchFood = async (query: string): Promise<NutritionData[]> => {
  try {
    // Using a free nutrition API - FoodData Central (USDA)
    const response = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&dataType=Foundation,SR%20Legacy&pageSize=5&api_key=DEMO_KEY`
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch nutrition data');
    }
    
    const data = await response.json();
    
    // Transform USDA data to our format
    return data.foods?.slice(0, 5).map((food: any) => ({
      food_name: food.description,
      serving_qty: 100,
      serving_unit: 'g',
      serving_weight_grams: 100,
      nf_calories: food.foodNutrients?.find((n: any) => n.nutrientName === 'Energy')?.value || 0,
      nf_total_fat: food.foodNutrients?.find((n: any) => n.nutrientName === 'Total lipid (fat)')?.value || 0,
      nf_saturated_fat: food.foodNutrients?.find((n: any) => n.nutrientName === 'Fatty acids, total saturated')?.value || 0,
      nf_cholesterol: food.foodNutrients?.find((n: any) => n.nutrientName === 'Cholesterol')?.value || 0,
      nf_sodium: food.foodNutrients?.find((n: any) => n.nutrientName === 'Sodium, Na')?.value || 0,
      nf_total_carbohydrate: food.foodNutrients?.find((n: any) => n.nutrientName === 'Carbohydrate, by difference')?.value || 0,
      nf_dietary_fiber: food.foodNutrients?.find((n: any) => n.nutrientName === 'Fiber, total dietary')?.value || 0,
      nf_sugars: food.foodNutrients?.find((n: any) => n.nutrientName === 'Sugars, total including NLEA')?.value || 0,
      nf_protein: food.foodNutrients?.find((n: any) => n.nutrientName === 'Protein')?.value || 0,
      nf_potassium: food.foodNutrients?.find((n: any) => n.nutrientName === 'Potassium, K')?.value || 0,
    })) || [];
  } catch (error) {
    console.error('Error fetching nutrition data:', error);
    return [];
  }
};

// Free exercise API (no key required)
export const searchExercises = async (muscle?: string, type?: string): Promise<ExerciseData[]> => {
  try {
    let url = 'https://api.api-ninjas.com/v1/exercises';
    const params = new URLSearchParams();
    
    if (muscle) params.append('muscle', muscle);
    if (type) params.append('type', type);
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }
    
    const response = await fetch(url, {
      headers: {
        'X-Api-Key': 'YOUR_API_KEY' // This is a free API but requires signup
      }
    });
    
    if (!response.ok) {
      // Fallback to local exercise data if API fails
      return getFallbackExercises(muscle, type);
    }
    
    const data = await response.json();
    return data.slice(0, 10);
  } catch (error) {
    console.error('Error fetching exercise data:', error);
    return getFallbackExercises(muscle, type);
  }
};

// Fallback exercise data when API is not available
const getFallbackExercises = (muscle?: string, type?: string): ExerciseData[] => {
  const exercises = [
    {
      name: 'Push-ups',
      type: 'strength',
      muscle: 'chest',
      equipment: 'body_only',
      difficulty: 'beginner',
      instructions: 'Start in a plank position. Lower your body until your chest nearly touches the floor. Push back up to starting position.'
    },
    {
      name: 'Squats',
      type: 'strength',
      muscle: 'quadriceps',
      equipment: 'body_only',
      difficulty: 'beginner',
      instructions: 'Stand with feet shoulder-width apart. Lower your body as if sitting back into a chair. Return to standing position.'
    },
    {
      name: 'Plank',
      type: 'strength',
      muscle: 'abdominals',
      equipment: 'body_only',
      difficulty: 'beginner',
      instructions: 'Hold a push-up position with your body in a straight line from head to heels.'
    },
    {
      name: 'Walking',
      type: 'cardio',
      muscle: 'cardiovascular',
      equipment: 'none',
      difficulty: 'beginner',
      instructions: 'Walk at a moderate pace for the desired duration.'
    },
    {
      name: 'Jumping Jacks',
      type: 'cardio',
      muscle: 'cardiovascular',
      equipment: 'body_only',
      difficulty: 'beginner',
      instructions: 'Jump while spreading legs and raising arms overhead. Return to starting position.'
    }
  ];
  
  return exercises.filter(exercise => {
    if (muscle && exercise.muscle !== muscle) return false;
    if (type && exercise.type !== type) return false;
    return true;
  });
};

// Sleep quality calculation based on duration and efficiency
export const calculateSleepQuality = (duration: number, efficiency: number): string => {
  const score = (duration / 480) * 0.4 + (efficiency / 100) * 0.6; // 8 hours = 480 minutes
  
  if (score >= 0.9) return 'Excellent';
  if (score >= 0.8) return 'Good';
  if (score >= 0.7) return 'Fair';
  if (score >= 0.6) return 'Poor';
  return 'Very Poor';
};

// Mental wellbeing suggestions
export const getMentalWellbeingTips = (): string[] => {
  return [
    'Practice deep breathing for 5 minutes daily',
    'Take a 10-minute mindful walk',
    'Write in a gratitude journal',
    'Try a guided meditation app',
    'Limit social media usage',
    'Connect with a friend or family member',
    'Spend time in nature',
    'Practice progressive muscle relaxation'
  ];
};

// Activity recommendations based on current activity level
export const getActivityRecommendations = (currentLevel: 'low' | 'moderate' | 'high'): string[] => {
  const recommendations = {
    low: [
      'Start with 10-minute walks after meals',
      'Take the stairs instead of elevator',
      'Try bodyweight exercises at home',
      'Set hourly movement reminders'
    ],
    moderate: [
      'Add resistance training 2-3 times per week',
      'Increase cardio duration by 5-10 minutes',
      'Try a new physical activity or sport',
      'Add flexibility/stretching sessions'
    ],
    high: [
      'Focus on recovery and rest days',
      'Vary your workout routine to prevent plateau',
      'Consider cross-training activities',
      'Monitor for signs of overtraining'
    ]
  };
  
  return recommendations[currentLevel];
};
