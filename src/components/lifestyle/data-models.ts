
export interface PhysicalActivityEntry {
  id: string;
  user_id: string;
  activity_date: string;
  activity_type: string;
  duration_minutes: number;
  steps?: number;
  heart_rate_avg?: number;
  calories_burned?: number;
  intensity_level?: string;
  source?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface NutritionEntry {
  id: string;
  user_id: string;
  meal_date: string;
  meal_type: string;
  diet_preference?: string;
  food_items: any[];
  calories?: number;
  proteins?: number;
  carbs?: number;
  fats?: number;
  image_url?: string;
  tags?: string[];
  cultural_aspects?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SleepEntry {
  id: string;
  user_id: string;
  sleep_date: string;
  bedtime: string;
  wake_time: string;
  total_duration_minutes: number;
  quality_rating?: number;
  restless_periods?: number;
  deep_sleep_minutes?: number;
  rem_sleep_minutes?: number;
  light_sleep_minutes?: number;
  source?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface StressEntry {
  id: string;
  user_id: string;
  entry_date: string;
  stress_level: number;
  hrv_value?: number;
  triggers?: string[];
  coping_strategies?: string[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SubstanceUseEntry {
  id: string;
  user_id: string;
  entry_date: string;
  substance_type: string;
  quantity: string;
  frequency: string;
  context?: string;
  started_on?: string;
  quit_on?: string;
  status: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
