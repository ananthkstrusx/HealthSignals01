
import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SocialHistoryCategory, SocialHistorySubcategory } from '../data-models';
import { Separator } from "@/components/ui/separator";
import TextField from './TextField';
import DropdownField from './DropdownField';
import CategorySubcategorySection from './CategorySubcategorySection';
import QuantityFrequencySection from './QuantityFrequencySection';
import DateSection from './DateSection';
import DietNutritionSection from './DietNutritionSection';
import PrebuiltMenuSection from './PrebuiltMenuSection';

export interface SocialHistoryFormContentProps {
  form: UseFormReturn<any>;
  category: SocialHistoryCategory;
  subcategory: SocialHistorySubcategory;
  onCategoryChange: (value: SocialHistoryCategory) => void;
  onSubcategoryChange: (value: SocialHistorySubcategory) => void;
  isSubmitting: boolean;
  
  // Diet-specific props
  dietType: string;
  cuisine: string;
  mealType: string;
  culturalAspects: string;
  onDietTypeChange: (value: string) => void;
  onCuisineChange: (value: string) => void;
  onMealTypeChange: (value: string) => void;
  onCulturalAspectsChange: (value: string) => void;
  selectedMenu: string;
  menuQuantity: string;
  onMenuChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onAddToMeal: (menuItem: any, quantity: string) => void;
  addedMenuItems: any[];
  onRemoveMenuItem: (itemId: string) => void;
}

const SocialHistoryFormContent: React.FC<SocialHistoryFormContentProps> = ({
  form,
  category,
  subcategory,
  onCategoryChange,
  onSubcategoryChange,
  isSubmitting,
  dietType,
  cuisine,
  mealType,
  culturalAspects,
  onDietTypeChange,
  onCuisineChange,
  onMealTypeChange,
  onCulturalAspectsChange,
  selectedMenu,
  menuQuantity,
  onMenuChange,
  onQuantityChange,
  onAddToMeal,
  addedMenuItems,
  onRemoveMenuItem,
}) => {
  const isDietNutrition = category === 'diet_nutrition';

  return (
    <ScrollArea className="flex-1 pr-4">
      <div className="space-y-4 pb-20">
        <CategorySubcategorySection
          category={category}
          subcategory={subcategory}
          onCategoryChange={onCategoryChange}
          onSubcategoryChange={onSubcategoryChange}
          isSubmitting={isSubmitting}
        />

        <Separator />

        {/* Status */}
        <div>
          <DropdownField
            label="Status"
            value={form.watch('status')}
            onChange={(value) => form.setValue('status', value)}
            disabled={isSubmitting}
            options={[
              { label: 'Current', value: 'Current' },
              { label: 'Former', value: 'Former' },
              { label: 'Never', value: 'Never' },
              { label: 'Unknown', value: 'Unknown' }
            ]}
          />
        </div>

        {/* Diet & Nutrition specific fields */}
        {isDietNutrition && (
          <>
            <Separator />
            <DietNutritionSection
              subcategory={subcategory}
              dietType={dietType}
              cuisine={cuisine}
              mealType={mealType}
              culturalAspects={culturalAspects}
              onDietTypeChange={onDietTypeChange}
              onCuisineChange={onCuisineChange}
              onMealTypeChange={onMealTypeChange}
              onCulturalAspectsChange={onCulturalAspectsChange}
              isSubmitting={isSubmitting}
            />

            <PrebuiltMenuSection
              selectedMenu={selectedMenu}
              quantity={menuQuantity}
              onMenuChange={onMenuChange}
              onQuantityChange={onQuantityChange}
              onAddToMeal={onAddToMeal}
              cuisine={cuisine}
              mealType={mealType}
              isSubmitting={isSubmitting}
            />

            {/* Added Menu Items Display */}
            {addedMenuItems.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Added Menu Items:</h4>
                <ScrollArea className="max-h-32">
                  <div className="space-y-2">
                    {addedMenuItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between bg-muted/30 p-2 rounded">
                        <div className="text-sm">
                          <span className="font-medium">{item.name}</span>
                          <span className="text-muted-foreground ml-2">({item.quantity})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveMenuItem(item.id)}
                          disabled={isSubmitting}
                          className="text-sm text-red-600 hover:text-red-800 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </>
        )}

        {/* Details */}
        <div>
          <TextField
            label="Details"
            value={form.watch('details')}
            onChange={(value) => form.setValue('details', value)}
            multiline={true}
            placeholder="Enter details about this social history item"
            disabled={isSubmitting}
          />
        </div>

        {!isDietNutrition && (
          <QuantityFrequencySection
            quantity={form.watch('quantity')}
            frequency={form.watch('frequency')}
            subcategory={subcategory}
            onQuantityChange={(value) => form.setValue('quantity', value)}
            onFrequencyChange={(value) => form.setValue('frequency', value)}
            isSubmitting={isSubmitting}
          />
        )}

        {/* Impact Level */}
        <DropdownField
          label="Impact Level"
          value={form.watch('impact_level')}
          onChange={(value) => form.setValue('impact_level', value)}
          disabled={isSubmitting}
          options={[
            { label: 'None', value: 'None' },
            { label: 'Low', value: 'Low' },
            { label: 'Moderate', value: 'Moderate' },
            { label: 'High', value: 'High' },
            { label: 'Severe', value: 'Severe' }
          ]}
        />

        <DateSection
          startDate={form.watch('start_date')}
          endDate={form.watch('end_date')}
          onStartDateChange={(value) => form.setValue('start_date', value)}
          onEndDateChange={(value) => form.setValue('end_date', value)}
          isSubmitting={isSubmitting}
        />
      </div>
    </ScrollArea>
  );
};

export default SocialHistoryFormContent;
