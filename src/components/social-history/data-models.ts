
// Category types
export type SocialHistoryCategory = 
  'substance_use' | 
  'mental_health' | 
  'social_relationships' | 
  'cultural_factors' | 
  'safety_issues' | 
  'lifestyle' | 
  'diet_nutrition' |
  'occupation_environment' |
  'living_situation';
export type CategoryType = SocialHistoryCategory;

// Subcategory types
export type SocialHistorySubcategory = 
  // Substance Use
  'tobacco' | 'tobacco_smoking' | 'tobacco_chewing' | 'alcohol' | 'recreational_drugs' | 'prescription_misuse' | 'caffeine' | 
  // Mental Health
  'condition' | 'stress' | 'support' | 'sleep' | 'trauma' |
  // Social Relationships 
  'marital_status' | 'living_situation' | 'caregiver_status' | 'social_isolation' |
  // Cultural Factors
  'ethnicity' | 'religious_beliefs' | 'language_barriers' |
  // Safety Issues
  'domestic_violence' | 'elder_abuse' | 'child_abuse' | 'occupational_hazards' | 'housing_safety' |
  // Lifestyle
  'physical_activity' | 'sleep_patterns' | 'sexual_activity' |
  // Diet & Nutrition
  'diet_type' | 'meal_frequency' | 'special_diets' | 'caffeine_intake' | 'fluid_intake' | 
  'food_insecurity' | 'supplements' |
  // Occupation & Environment
  'current_occupation' | 'work_environment' | 'work_hours' | 'occupational_risks' | 'past_occupations' |
  // Living Situation & Support
  'living_arrangements' | 'primary_caregiver' | 'social_support' | 'marital_status' | 'dependents';
export type SubcategoryType = SocialHistorySubcategory;

// Base social history entry interface
export interface SocialHistoryEntry {
  id: string;
  user_id: string;
  category: SocialHistoryCategory;
  subcategory: SocialHistorySubcategory;
  status?: string;
  details?: string;
  quantity?: string;
  frequency?: string;
  impact_level?: string;
  started_on?: string; // Map to started_on in database
  ended_on?: string;   // Map to ended_on in database
  notes?: string;
  created_at: string;
  updated_at: string;
  // Additional fields for specific categories
  structured_data?: {
    // Lifestyle
    activity_level?: 'Sedentary' | 'Light' | 'Moderate' | 'Vigorous' | 'Unknown';
    sleep_hours?: number;
    sleep_quality?: 'Good' | 'Fair' | 'Poor';
    shift_work?: boolean;
    tobacco_type?: string;
    tobacco_quantity?: string;
    alcohol_type?: string;
    drug_type?: string;
    sexual_partners?: number;
    protection_use?: boolean;
    
    // Diet & Nutrition - NEW PROPERTIES
    diet_type?: 'Non Vegetarian' | 'Vegetarian' | 'Vegan' | 'Pescatarian' | 'Keto' | 'Other';
    cuisine?: string;
    meal_type?: string;
    cultural_aspects?: string;
    menu_items?: any[];
    total_nutrition?: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
    meals_per_day?: number;
    snacking?: string;
    diet_restrictions?: string[];
    caffeine_quantity?: string;
    fluid_intake?: number;
    food_insecurity?: boolean;
    supplement_types?: string[];
    
    // Occupation & Environment - NEW PROPERTIES
    occupation_title?: string;
    industry?: string;
    exposure_types?: string[];
    work_hours?: 'Full-time' | 'Part-time';
    shift_type?: string;
    occupational_risk_factors?: string[];
    stress_level?: 'High' | 'Moderate' | 'Low' | 'Psychological Stress';
    environmental_conditions?: string[];
    
    // Living Situation
    living_arrangement?: 'Alone' | 'With family' | 'Assisted living' | 'Homeless' | 'Other';
    is_caregiver?: boolean;
    caregiver_relationship?: string;
    support_level?: 'Strong' | 'Moderate' | 'Weak' | 'None';
    marital_status?: 'Single' | 'Married' | 'Divorced' | 'Widowed' | 'Other';
    dependents_count?: number;
    dependents_type?: string[];
  };
  // Audit and versioning
  version?: number;
  high_risk?: boolean;
  last_modified_by?: string;
}

export interface MentalHealthEntry {
  id: string;
  date: string;
  mood_score: number;
  stress_level: number;
  anxiety_level: number;
  sleep_quality?: number;
  activities?: string[];
  journal_entry?: string;
}
