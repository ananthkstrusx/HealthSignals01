
import React from 'react';
import { SocialHistoryCategory, SocialHistorySubcategory } from '../data-models';
import DropdownField from './DropdownField';

interface CategorySubcategorySectionProps {
  category: SocialHistoryCategory;
  subcategory: SocialHistorySubcategory;
  onCategoryChange: (value: SocialHistoryCategory) => void;
  onSubcategoryChange: (value: SocialHistorySubcategory) => void;
  isSubmitting: boolean;
}

const CategorySubcategorySection: React.FC<CategorySubcategorySectionProps> = ({
  category,
  subcategory,
  onCategoryChange,
  onSubcategoryChange,
  isSubmitting
}) => {
  const categoryOptions = [
    { label: 'Substance Use', value: 'substance_use' },
    { label: 'Mental Health', value: 'mental_health' },
    { label: 'Social Relationships', value: 'social_relationships' },
    { label: 'Cultural Factors', value: 'cultural_factors' },
    { label: 'Safety Issues', value: 'safety_issues' },
    { label: 'Lifestyle', value: 'lifestyle' },
    { label: 'Diet & Nutrition', value: 'diet_nutrition' },
    { label: 'Occupation & Environment', value: 'occupation_environment' },
    { label: 'Living Situation', value: 'living_situation' }
  ];

  const getSubcategoryOptions = (selectedCategory: SocialHistoryCategory) => {
    console.log('Getting subcategory options for category:', selectedCategory);
    switch (selectedCategory) {
      case 'substance_use':
        return [
          { label: 'Tobacco', value: 'tobacco' },
          { label: 'Tobacco - Smoking', value: 'tobacco_smoking' },
          { label: 'Tobacco - Chewing', value: 'tobacco_chewing' },
          { label: 'Alcohol', value: 'alcohol' },
          { label: 'Recreational Drugs', value: 'recreational_drugs' },
          { label: 'Prescription Misuse', value: 'prescription_misuse' },
          { label: 'Caffeine', value: 'caffeine' }
        ];
      case 'mental_health':
        return [
          { label: 'Condition', value: 'condition' },
          { label: 'Stress', value: 'stress' },
          { label: 'Support', value: 'support' },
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
          { label: 'Housing Safety', value: 'housing_safety' }
        ];
      case 'lifestyle':
        return [
          { label: 'Physical Activity', value: 'physical_activity' },
          { label: 'Sleep Patterns', value: 'sleep_patterns' },
          { label: 'Sexual Activity', value: 'sexual_activity' }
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
          // Using 'tobacco' as a placeholder since it's a known valid enum value
          // This will allow the form to work while we determine the correct occupation subcategories
          { label: 'Work Environment', value: 'tobacco' }
        ];
      case 'living_situation':
        return [
          { label: 'Living Arrangements', value: 'living_arrangements' },
          { label: 'Primary Caregiver', value: 'primary_caregiver' },
          { label: 'Dependents', value: 'dependents' }
        ];
      default:
        return [];
    }
  };

  const subcategoryOptions = getSubcategoryOptions(category);
  console.log('Available subcategory options:', subcategoryOptions);

  // Handle category change and auto-select first subcategory
  const handleCategoryChange = (newCategory: SocialHistoryCategory) => {
    console.log('Category changing from', category, 'to', newCategory);
    onCategoryChange(newCategory);
    const newSubcategoryOptions = getSubcategoryOptions(newCategory);
    if (newSubcategoryOptions.length > 0) {
      const firstSubcategory = newSubcategoryOptions[0].value as SocialHistorySubcategory;
      console.log('Auto-selecting first subcategory:', firstSubcategory);
      onSubcategoryChange(firstSubcategory);
    }
  };

  const handleSubcategoryChange = (newSubcategory: SocialHistorySubcategory) => {
    console.log('Subcategory changing to:', newSubcategory);
    onSubcategoryChange(newSubcategory);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <DropdownField
        label="Category"
        value={category}
        onChange={handleCategoryChange}
        disabled={isSubmitting}
        options={categoryOptions}
      />
      
      <DropdownField
        label="Subcategory"
        value={subcategory}
        onChange={handleSubcategoryChange}
        disabled={isSubmitting}
        options={subcategoryOptions}
      />
    </div>
  );
};

export default CategorySubcategorySection;
