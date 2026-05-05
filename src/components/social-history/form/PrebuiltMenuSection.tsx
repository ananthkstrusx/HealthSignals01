
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import DropdownField from './DropdownField';
import TextField from './TextField';

interface MenuItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  cuisine: string;
  mealType: string;
}

interface PrebuiltMenuSectionProps {
  selectedMenu: string;
  quantity: string;
  onMenuChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onAddToMeal: (menuItem: MenuItem, quantity: string) => void;
  cuisine: string;
  mealType: string;
  isSubmitting: boolean;
}

const PrebuiltMenuSection: React.FC<PrebuiltMenuSectionProps> = ({
  selectedMenu,
  quantity,
  onMenuChange,
  onQuantityChange,
  onAddToMeal,
  cuisine,
  mealType,
  isSubmitting
}) => {
  // Expanded menu items with more cuisines and dishes
  const menuItems: MenuItem[] = [
    // Breakfast items
    { id: '1', name: 'Scrambled Eggs with Toast', calories: 350, protein: 20, carbs: 25, fat: 18, cuisine: 'western', mealType: 'breakfast' },
    { id: '2', name: 'Idli with Sambar', calories: 200, protein: 8, carbs: 40, fat: 2, cuisine: 'indian', mealType: 'breakfast' },
    { id: '3', name: 'Kaya Toast Set', calories: 400, protein: 12, carbs: 45, fat: 20, cuisine: 'singaporean', mealType: 'breakfast' },
    { id: '4', name: 'Congee with Pickles', calories: 250, protein: 6, carbs: 50, fat: 3, cuisine: 'chinese', mealType: 'breakfast' },
    { id: '5', name: 'Croissant with Coffee', calories: 380, protein: 8, carbs: 40, fat: 22, cuisine: 'french', mealType: 'breakfast' },
    { id: '6', name: 'Pancakes with Syrup', calories: 520, protein: 12, carbs: 75, fat: 18, cuisine: 'american', mealType: 'breakfast' },
    { id: '7', name: 'Greek Yogurt with Honey', calories: 180, protein: 15, carbs: 20, fat: 5, cuisine: 'mediterranean', mealType: 'breakfast' },
    { id: '8', name: 'Avocado Toast', calories: 290, protein: 8, carbs: 30, fat: 18, cuisine: 'western', mealType: 'breakfast' },
    
    // Lunch items
    { id: '9', name: 'Chicken Rice', calories: 550, protein: 35, carbs: 65, fat: 15, cuisine: 'singaporean', mealType: 'lunch' },
    { id: '10', name: 'Sushi Combo', calories: 450, protein: 25, carbs: 60, fat: 8, cuisine: 'japanese', mealType: 'lunch' },
    { id: '11', name: 'Nasi Lemak', calories: 600, protein: 20, carbs: 70, fat: 25, cuisine: 'malaysian', mealType: 'lunch' },
    { id: '12', name: 'Chicken Biryani', calories: 680, protein: 28, carbs: 80, fat: 22, cuisine: 'indian', mealType: 'lunch' },
    { id: '13', name: 'Pad Thai', calories: 540, protein: 18, carbs: 70, fat: 20, cuisine: 'thai', mealType: 'lunch' },
    { id: '14', name: 'Caesar Salad', calories: 320, protein: 12, carbs: 15, fat: 25, cuisine: 'western', mealType: 'lunch' },
    { id: '15', name: 'Pho Bo', calories: 380, protein: 25, carbs: 45, fat: 8, cuisine: 'vietnamese', mealType: 'lunch' },
    { id: '16', name: 'Bibimbap', calories: 490, protein: 22, carbs: 65, fat: 14, cuisine: 'korean', mealType: 'lunch' },
    { id: '17', name: 'Fish and Chips', calories: 720, protein: 35, carbs: 60, fat: 40, cuisine: 'british', mealType: 'lunch' },
    { id: '18', name: 'Pasta Carbonara', calories: 650, protein: 25, carbs: 70, fat: 30, cuisine: 'italian', mealType: 'lunch' },
    
    // Dinner items
    { id: '19', name: 'Grilled Salmon with Vegetables', calories: 480, protein: 40, carbs: 15, fat: 28, cuisine: 'western', mealType: 'dinner' },
    { id: '20', name: 'Butter Chicken with Rice', calories: 650, protein: 35, carbs: 55, fat: 30, cuisine: 'indian', mealType: 'dinner' },
    { id: '21', name: 'Hummus with Pita', calories: 320, protein: 12, carbs: 40, fat: 14, cuisine: 'mid_eastern', mealType: 'dinner' },
    { id: '22', name: 'Teriyaki Chicken Bowl', calories: 580, protein: 32, carbs: 68, fat: 16, cuisine: 'japanese', mealType: 'dinner' },
    { id: '23', name: 'Beef Rendang with Rice', calories: 720, protein: 38, carbs: 50, fat: 40, cuisine: 'malaysian', mealType: 'dinner' },
    { id: '24', name: 'Greek Moussaka', calories: 420, protein: 25, carbs: 30, fat: 22, cuisine: 'mediterranean', mealType: 'dinner' },
    { id: '25', name: 'Tom Yum Soup', calories: 180, protein: 15, carbs: 12, fat: 8, cuisine: 'thai', mealType: 'dinner' },
    { id: '26', name: 'Beef Bulgogi', calories: 520, protein: 35, carbs: 25, fat: 28, cuisine: 'korean', mealType: 'dinner' },
    { id: '27', name: 'Chicken Shawarma', calories: 480, protein: 30, carbs: 35, fat: 24, cuisine: 'mid_eastern', mealType: 'dinner' },
    { id: '28', name: 'Fish Curry', calories: 380, protein: 28, carbs: 20, fat: 22, cuisine: 'indian', mealType: 'dinner' },
    
    // Snacks
    { id: '29', name: 'Mixed Nuts', calories: 180, protein: 6, carbs: 8, fat: 16, cuisine: 'western', mealType: 'snack' },
    { id: '30', name: 'Onigiri', calories: 150, protein: 4, carbs: 30, fat: 1, cuisine: 'japanese', mealType: 'snack' },
    { id: '31', name: 'Samosa', calories: 250, protein: 6, carbs: 30, fat: 12, cuisine: 'indian', mealType: 'snack' },
    { id: '32', name: 'Spring Rolls', calories: 120, protein: 4, carbs: 18, fat: 4, cuisine: 'vietnamese', mealType: 'snack' },
    { id: '33', name: 'Hummus with Carrots', calories: 140, protein: 5, carbs: 12, fat: 8, cuisine: 'mid_eastern', mealType: 'snack' },
    { id: '34', name: 'Fruit Smoothie', calories: 220, protein: 8, carbs: 45, fat: 2, cuisine: 'western', mealType: 'snack' },
    { id: '35', name: 'Mochi', calories: 100, protein: 2, carbs: 22, fat: 1, cuisine: 'japanese', mealType: 'snack' },
    { id: '36', name: 'Churros', calories: 280, protein: 4, carbs: 35, fat: 14, cuisine: 'spanish', mealType: 'snack' }
  ];

  // Filter menu items based on selected cuisine and meal type - show all if no filters
  const filteredMenuItems = menuItems.filter(item => {
    const matchesCuisine = !cuisine || cuisine === '' || item.cuisine === cuisine;
    const matchesMealType = !mealType || mealType === '' || item.mealType === mealType;
    return matchesCuisine && matchesMealType;
  });

  // Show all items if no matches and filters are applied
  const displayMenuItems = filteredMenuItems.length > 0 ? filteredMenuItems : menuItems;

  const menuOptions = displayMenuItems.map(item => ({
    label: `${item.name} (${item.calories} cal)`,
    value: item.id
  }));

  const selectedMenuItem = displayMenuItems.find(item => item.id === selectedMenu);

  const handleAddToMeal = () => {
    if (selectedMenuItem && quantity) {
      onAddToMeal(selectedMenuItem, quantity);
    }
  };

  return (
    <div className="space-y-4 border-t pt-4">
      <h4 className="text-sm font-medium">Prebuilt Menu Items</h4>
      
      {filteredMenuItems.length === 0 && (cuisine || mealType) && (
        <p className="text-sm text-muted-foreground">
          No menu items match your selected cuisine/meal type. Showing all available items:
        </p>
      )}
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Menu Selection with ScrollArea */}
        <div className="space-y-2">
          <label className="block text-sm font-medium">Select Menu Item</label>
          <ScrollArea className="h-32">
            <DropdownField
              label=""
              value={selectedMenu}
              onChange={onMenuChange}
              disabled={isSubmitting}
              options={menuOptions}
              placeholder="Choose a menu item"
            />
          </ScrollArea>
        </div>

        {/* Quantity */}
        <TextField
          label="Quantity/Serving"
          value={quantity}
          onChange={onQuantityChange}
          placeholder="e.g. 1 plate, 2 pieces"
          disabled={isSubmitting}
        />

        {/* Add Button */}
        <div className="flex items-end">
          <Button
            type="button"
            onClick={handleAddToMeal}
            disabled={!selectedMenuItem || !quantity || isSubmitting}
            className="w-full"
          >
            Add to Meal
          </Button>
        </div>
      </div>

      {/* Selected item details */}
      {selectedMenuItem && (
        <div className="bg-muted/50 p-3 rounded-md text-sm">
          <div className="font-medium">{selectedMenuItem.name}</div>
          <div className="text-muted-foreground mt-1">
            Calories: {selectedMenuItem.calories} | 
            Protein: {selectedMenuItem.protein}g | 
            Carbs: {selectedMenuItem.carbs}g | 
            Fat: {selectedMenuItem.fat}g
          </div>
        </div>
      )}
    </div>
  );
};

export default PrebuiltMenuSection;
