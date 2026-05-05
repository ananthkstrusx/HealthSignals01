
import { SocialHistoryEntry, SocialHistoryCategory, SocialHistorySubcategory } from '../data-models';

export interface FormSubmissionData {
  category: string;
  subcategory: string;
  status: string;
  details: string;
  quantity: string;
  frequency: string;
  impact_level: string;
  start_date: string;
  end_date: string;
}

export interface FormSubmissionHandlerProps {
  onSubmit: (data: Omit<SocialHistoryEntry, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => Promise<boolean>;
  category: SocialHistoryCategory;
  subcategory: SocialHistorySubcategory;
  dietType: string;
  cuisine: string;
  mealType: string;
  culturalAspects: string;
  addedMenuItems: any[];
  stressLevel: string;
  environmentalConditions: string[];
  resetForm: () => void;
  resetDietFields: () => void;
  resetOccupationFields: () => void;
}

export const handleFormSubmission = async (
  data: FormSubmissionData,
  props: FormSubmissionHandlerProps
): Promise<boolean> => {
  console.log('Form submission data:', data);
  console.log('Category:', props.category);
  console.log('Stress Level:', props.stressLevel);
  console.log('Environmental Conditions:', props.environmentalConditions);

  // Helper function to convert empty strings to undefined for proper saving
  const formatValue = (value: string): string | undefined => {
    return value && value.trim() !== '' ? value : undefined;
  };

  // Create structured data object based on form values
  const structuredData: any = {};

  // Add diet-specific structured data
  if (props.category === 'diet_nutrition') {
    if (formatValue(props.dietType)) structuredData.diet_type = formatValue(props.dietType);
    if (formatValue(props.cuisine)) structuredData.cuisine = formatValue(props.cuisine);
    if (formatValue(props.mealType)) structuredData.meal_type = formatValue(props.mealType);
    if (formatValue(props.culturalAspects)) structuredData.cultural_aspects = formatValue(props.culturalAspects);
    if (props.addedMenuItems.length > 0) structuredData.menu_items = props.addedMenuItems;
    
    // Calculate total nutritional values from added menu items
    if (props.addedMenuItems.length > 0) {
      const totals = props.addedMenuItems.reduce((acc, item) => {
        const multiplier = parseFloat(item.quantity) || 1;
        return {
          calories: acc.calories + (item.calories * multiplier),
          protein: acc.protein + (item.protein * multiplier),
          carbs: acc.carbs + (item.carbs * multiplier),
          fat: acc.fat + (item.fat * multiplier)
        };
      }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      structuredData.total_nutrition = totals;
    }
  }

  // Add occupation & environment specific structured data
  if (props.category === 'occupation_environment') {
    if (formatValue(props.stressLevel)) {
      structuredData.stress_level = formatValue(props.stressLevel);
    }
    if (props.environmentalConditions.length > 0) {
      structuredData.environmental_conditions = props.environmentalConditions;
    }
  }

  // Add tobacco specific fields if applicable
  if (data.subcategory === 'tobacco_smoking' || data.subcategory === 'tobacco_chewing') {
    structuredData.tobacco_type = data.subcategory === 'tobacco_smoking' ? 'smoking' : 'chewing';
    if (formatValue(data.quantity)) {
      structuredData.tobacco_quantity = formatValue(data.quantity);
    }
  }

  const formData: Omit<SocialHistoryEntry, 'id' | 'created_at' | 'updated_at' | 'user_id'> = {
    category: props.category as SocialHistoryCategory,
    subcategory: props.subcategory as SocialHistorySubcategory,
    status: formatValue(data.status),
    details: formatValue(data.details),
    quantity: formatValue(data.quantity),
    frequency: formatValue(data.frequency),
    impact_level: formatValue(data.impact_level),
    started_on: formatValue(data.start_date),
    ended_on: formatValue(data.end_date),
    structured_data: Object.keys(structuredData).length > 0 ? structuredData : undefined
  };

  console.log('Final form data being submitted:', formData);

  try {
    const success = await props.onSubmit(formData);
    console.log('Submit result:', success);
    if (success) {
      props.resetForm();
      props.resetDietFields();
      props.resetOccupationFields();
    }
    return success;
  } catch (error) {
    console.error('Error during form submission:', error);
    return false;
  }
};
