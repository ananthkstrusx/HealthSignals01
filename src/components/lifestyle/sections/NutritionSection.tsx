
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Plus } from 'lucide-react';
import { NutritionEntry } from '../data-models';

interface NutritionSectionProps {
  entries: NutritionEntry[];
  addEntry: (entry: Omit<NutritionEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
}

const NutritionSection: React.FC<NutritionSectionProps> = ({ entries, addEntry }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Nutrition Log</h3>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Entry
        </Button>
      </div>

      {entries.length === 0 ? (
        <div className="text-center p-4 border rounded-md bg-muted/50">
          <p className="text-muted-foreground">No nutrition entries recorded yet.</p>
          <Button
            variant="outline"
            className="mt-2"
            onClick={() => setIsFormOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" /> Add Your First Entry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry) => (
            <div key={entry.id} className="border rounded-md p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-medium">{entry.meal_type}</h4>
                  <p className="text-sm text-muted-foreground">{entry.meal_date}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{entry.calories} calories</p>
                  <p className="text-xs text-muted-foreground">
                    P: {entry.proteins}g | C: {entry.carbs}g | F: {entry.fats}g
                  </p>
                </div>
              </div>
              {entry.diet_preference && (
                <p className="mt-2 text-sm">Diet: {entry.diet_preference}</p>
              )}
              {entry.notes && (
                <p className="mt-2 text-sm text-muted-foreground">{entry.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Placeholder for the form dialog */}
      {/* <NutritionForm open={isFormOpen} onOpenChange={setIsFormOpen} onSubmit={addEntry} /> */}
    </div>
  );
};

export default NutritionSection;
