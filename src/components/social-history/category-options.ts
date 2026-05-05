
import { SocialHistoryCategory } from './data-models';

// Category options for dropdown
export const categoryOptions = [
  { label: 'Lifestyle', value: 'lifestyle' },
  { label: 'Diet & Nutrition', value: 'diet_nutrition' },
  { label: 'Substance Use', value: 'substance_use' },
  { label: 'Occupation & Environment', value: 'occupation_environment' },
  { label: 'Living Situation', value: 'living_situation' },
  { label: 'Mental Health', value: 'mental_health' },
  { label: 'Social Relationships', value: 'social_relationships' },
  { label: 'Cultural Factors', value: 'cultural_factors' },
  { label: 'Safety Issues', value: 'safety_issues' }
];

// Get subcategory options based on selected category
export const getSubcategoryOptions = (category: SocialHistoryCategory) => {
  switch(category) {
    case 'substance_use':
      return [
        { label: 'Tobacco (General)', value: 'tobacco' },
        { label: 'Tobacco - Smoking', value: 'tobacco_smoking' },
        { label: 'Tobacco - Chewing', value: 'tobacco_chewing' },
        { label: 'Alcohol', value: 'alcohol' },
        { label: 'Recreational Drugs', value: 'recreational_drugs' },
        { label: 'Prescription Misuse', value: 'prescription_misuse' },
        { label: 'Caffeine', value: 'caffeine' }
      ];
    case 'mental_health':
      return [
        { label: 'Mental Health Condition', value: 'condition' },
        { label: 'Stress', value: 'stress' },
        { label: 'Support Systems', value: 'support' },
        { label: 'Sleep', value: 'sleep' },
        { label: 'Trauma', value: 'trauma' }
      ];
    case 'social_relationships':
      return [
        { label: 'Marital Status', value: 'marital_status' },
        { label: 'Living Situation', value: 'living_situation' },
        { label: 'Caregiver Status', value: 'caregiver_status' },
        { label: 'Social Isolation', value: 'social_isolation' }
      ];
    case 'cultural_factors':
      return [
        { label: 'Ethnicity', value: 'ethnicity' },
        { label: 'Religious Beliefs', value: 'religious_beliefs' },
        { label: 'Language Barriers', value: 'language_barriers' }
      ];
    case 'safety_issues':
      return [
        { label: 'Domestic Violence', value: 'domestic_violence' },
        { label: 'Elder Abuse', value: 'elder_abuse' },
        { label: 'Child Abuse', value: 'child_abuse' },
        { label: 'Occupational Hazards', value: 'occupational_hazards' },
        { label: 'Housing Safety', value: 'housing_safety' }
      ];
    case 'lifestyle':
      return [
        { label: 'Physical Activity', value: 'physical_activity' },
        { label: 'Sleep Patterns', value: 'sleep_patterns' },
        { label: 'Sexual Activity', value: 'sexual_activity' },
        { label: 'Tobacco', value: 'tobacco' },
        { label: 'Tobacco - Smoking', value: 'tobacco_smoking' },
        { label: 'Tobacco - Chewing', value: 'tobacco_chewing' },
        { label: 'Alcohol', value: 'alcohol' },
        { label: 'Recreational Drugs', value: 'recreational_drugs' }
      ];
    case 'diet_nutrition':
      return [
        { label: 'Diet Type', value: 'diet_type' },
        { label: 'Meal Frequency', value: 'meal_frequency' },
        { label: 'Special Diets', value: 'special_diets' },
        { label: 'Caffeine Intake', value: 'caffeine_intake' },
        { label: 'Fluid Intake', value: 'fluid_intake' },
        { label: 'Food Insecurity', value: 'food_insecurity' },
        { label: 'Supplements', value: 'supplements' }
      ];
    case 'occupation_environment':
      return [
        { label: 'Current Occupation', value: 'current_occupation' },
        { label: 'Work Environment', value: 'work_environment' },
        { label: 'Work Hours', value: 'work_hours' },
        { label: 'Occupational Risks', value: 'occupational_risks' },
        { label: 'Past Occupations', value: 'past_occupations' }
      ];
    case 'living_situation':
      return [
        { label: 'Living Arrangements', value: 'living_arrangements' },
        { label: 'Primary Caregiver', value: 'primary_caregiver' },
        { label: 'Social Support', value: 'social_support' },
        { label: 'Marital Status', value: 'marital_status' },
        { label: 'Dependents', value: 'dependents' }
      ];
    default:
      return [];
  }
};

// Helper function to get a human-readable category label
export const getCategoryLabel = (category: string | SocialHistoryCategory): string => {
  const found = categoryOptions.find(opt => opt.value === category);
  return found ? found.label : category.toString();
};

// Helper function to get a human-readable subcategory label
export const getSubcategoryLabel = (category: string | SocialHistoryCategory, subcategory: string): string => {
  const options = getSubcategoryOptions(category as SocialHistoryCategory);
  const found = options.find(opt => opt.value === subcategory);
  return found ? found.label : subcategory.toString()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
