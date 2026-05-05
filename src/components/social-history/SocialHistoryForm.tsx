
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { SocialHistoryCategory, SocialHistorySubcategory, SocialHistoryEntry } from './data-models';
import SocialHistoryFormContent from './form/SocialHistoryFormContent';
import FormFooter from './form/FormFooter';

export interface SocialHistoryFormProps {
  onSubmit: (data: any) => Promise<boolean>;
  onCancel: () => void;
  isSubmitting: boolean;
  initialValues?: Partial<SocialHistoryEntry>;
}

const SocialHistoryForm: React.FC<SocialHistoryFormProps> = ({
  onSubmit,
  onCancel,
  isSubmitting,
  initialValues
}) => {
  const [category, setCategory] = useState<SocialHistoryCategory>(
    initialValues?.category || 'substance_use'
  );
  const [subcategory, setSubcategory] = useState<SocialHistorySubcategory>(
    initialValues?.subcategory || 'alcohol'
  );

  // Diet & Nutrition specific states
  const [dietType, setDietType] = useState(initialValues?.structured_data?.diet_type || '');
  const [cuisine, setCuisine] = useState(initialValues?.structured_data?.cuisine || '');
  const [mealType, setMealType] = useState(initialValues?.structured_data?.meal_type || '');
  const [culturalAspects, setCulturalAspects] = useState(initialValues?.structured_data?.cultural_aspects || '');
  const [selectedMenu, setSelectedMenu] = useState('');
  const [menuQuantity, setMenuQuantity] = useState('1');
  const [addedMenuItems, setAddedMenuItems] = useState<any[]>(
    initialValues?.structured_data?.menu_items || []
  );

  const formId = 'social-history-form';

  const form = useForm({
    defaultValues: {
      category,
      subcategory,
      status: initialValues?.status || '',
      details: initialValues?.details || '',
      quantity: initialValues?.quantity || '',
      frequency: initialValues?.frequency || '',
      impact_level: initialValues?.impact_level || '',
      start_date: initialValues?.started_on || '',
      end_date: initialValues?.ended_on || '',
    }
  });

  useEffect(() => {
    form.setValue('category', category);
  }, [category, form]);

  useEffect(() => {
    form.setValue('subcategory', subcategory);
  }, [subcategory, form]);

  const handleAddToMeal = (menuItem: any, quantity: string) => {
    const newItem = {
      ...menuItem,
      quantity,
      id: `${menuItem.name}-${Date.now()}`
    };
    setAddedMenuItems(prev => [...prev, newItem]);
    setSelectedMenu('');
    setMenuQuantity('1');
  };

  const handleRemoveMenuItem = (itemId: string) => {
    setAddedMenuItems(prev => prev.filter(item => item.id !== itemId));
  };

  const handleSubmit = async (data: any) => {
    const submissionData = {
      ...data,
      category,
      subcategory,
      structured_data: category === 'diet_nutrition' ? {
        diet_type: dietType,
        cuisine,
        meal_type: mealType,
        cultural_aspects: culturalAspects,
        menu_items: addedMenuItems
      } : (initialValues?.structured_data || {})
    };

    const success = await onSubmit(submissionData);
    if (success) {
      form.reset();
      setCategory('substance_use');
      setSubcategory('alcohol');
      setDietType('');
      setCuisine('');
      setMealType('');
      setCulturalAspects('');
      setAddedMenuItems([]);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <form id={formId} onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col flex-1">
        <SocialHistoryFormContent
          form={form}
          category={category}
          subcategory={subcategory}
          onCategoryChange={setCategory}
          onSubcategoryChange={setSubcategory}
          isSubmitting={isSubmitting}
          dietType={dietType}
          cuisine={cuisine}
          mealType={mealType}
          culturalAspects={culturalAspects}
          onDietTypeChange={setDietType}
          onCuisineChange={setCuisine}
          onMealTypeChange={setMealType}
          onCulturalAspectsChange={setCulturalAspects}
          selectedMenu={selectedMenu}
          menuQuantity={menuQuantity}
          onMenuChange={setSelectedMenu}
          onQuantityChange={setMenuQuantity}
          onAddToMeal={handleAddToMeal}
          addedMenuItems={addedMenuItems}
          onRemoveMenuItem={handleRemoveMenuItem}
        />
        
        <FormFooter 
          onCancel={onCancel}
          isSubmitting={isSubmitting}
          formId={formId}
        />
      </form>
    </div>
  );
};

export default SocialHistoryForm;
