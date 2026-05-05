
import React from 'react';
import DropdownField from './DropdownField';
import TextField from './TextField';
import { SocialHistorySubcategory } from '../data-models';

interface DietNutritionSectionProps {
  subcategory: SocialHistorySubcategory;
  dietType: string;
  cuisine: string;
  mealType: string;
  culturalAspects: string;
  onDietTypeChange: (value: string) => void;
  onCuisineChange: (value: string) => void;
  onMealTypeChange: (value: string) => void;
  onCulturalAspectsChange: (value: string) => void;
  isSubmitting: boolean;
}

const DietNutritionSection: React.FC<DietNutritionSectionProps> = ({
  subcategory,
  dietType,
  cuisine,
  mealType,
  culturalAspects,
  onDietTypeChange,
  onCuisineChange,
  onMealTypeChange,
  onCulturalAspectsChange,
  isSubmitting
}) => {
  const dietTypeOptions = [
    { label: 'Non Vegetarian', value: 'non_vegetarian' },
    { label: 'Vegetarian', value: 'vegetarian' },
    { label: 'Vegan', value: 'vegan' },
    { label: 'Pescatarian', value: 'pescatarian' },
    { label: 'Keto', value: 'keto' },
    { label: 'Paleo', value: 'paleo' },
    { label: 'Other', value: 'other' }
  ];

  const cuisineOptions = [
    { label: 'Western', value: 'western' },
    { label: 'American', value: 'american' },
    { label: 'British', value: 'british' },
    { label: 'French', value: 'french' },
    { label: 'Italian', value: 'italian' },
    { label: 'Spanish', value: 'spanish' },
    { label: 'Mediterranean', value: 'mediterranean' },
    { label: 'Japanese', value: 'japanese' },
    { label: 'Chinese', value: 'chinese' },
    { label: 'Korean', value: 'korean' },
    { label: 'Thai', value: 'thai' },
    { label: 'Vietnamese', value: 'vietnamese' },
    { label: 'Indian', value: 'indian' },
    { label: 'Malaysian', value: 'malaysian' },
    { label: 'Singaporean', value: 'singaporean' },
    { label: 'Indonesian', value: 'indonesian' },
    { label: 'Filipino', value: 'filipino' },
    { label: 'Mid Eastern', value: 'mid_eastern' },
    { label: 'Arabic', value: 'arabic' },
    { label: 'Turkish', value: 'turkish' },
    { label: 'Persian', value: 'persian' },
    { label: 'Mexican', value: 'mexican' },
    { label: 'Brazilian', value: 'brazilian' },
    { label: 'Argentinian', value: 'argentinian' },
    { label: 'African', value: 'african' },
    { label: 'Ethiopian', value: 'ethiopian' },
    { label: 'Moroccan', value: 'moroccan' },
    { label: 'Russian', value: 'russian' },
    { label: 'German', value: 'german' },
    { label: 'Scandinavian', value: 'scandinavian' },
    { label: 'Other', value: 'other' }
  ];

  const mealTypeOptions = [
    { label: 'Breakfast', value: 'breakfast' },
    { label: 'Lunch', value: 'lunch' },
    { label: 'Snack', value: 'snack' },
    { label: 'Dinner', value: 'dinner' },
    { label: 'Brunch', value: 'brunch' },
    { label: 'Late Night', value: 'late_night' }
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Diet Type */}
        <DropdownField
          label="Diet Type"
          value={dietType}
          onChange={onDietTypeChange}
          disabled={isSubmitting}
          options={dietTypeOptions}
          placeholder="Select diet type"
        />

        {/* Cuisine */}
        <DropdownField
          label="Cuisine"
          value={cuisine}
          onChange={onCuisineChange}
          disabled={isSubmitting}
          options={cuisineOptions}
          placeholder="Select cuisine type"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Meal Type */}
        <DropdownField
          label="Meal Type"
          value={mealType}
          onChange={onMealTypeChange}
          disabled={isSubmitting}
          options={mealTypeOptions}
          placeholder="Select meal type"
        />

        {/* Cultural Aspects */}
        <TextField
          label="Cultural Aspects"
          value={culturalAspects}
          onChange={onCulturalAspectsChange}
          placeholder="e.g. Religious dietary restrictions, family traditions"
          disabled={isSubmitting}
        />
      </div>
    </div>
  );
};

export default DietNutritionSection;
