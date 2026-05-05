
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Plus } from 'lucide-react';
import { StressEntry } from '../data-models';

interface StressSectionProps {
  entries: StressEntry[];
  addEntry: (entry: Omit<StressEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
}

const StressSection: React.FC<StressSectionProps> = ({ entries, addEntry }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Stress Log</h3>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Entry
        </Button>
      </div>

      {entries.length === 0 ? (
        <div className="text-center p-4 border rounded-md bg-muted/50">
          <p className="text-muted-foreground">No stress entries recorded yet.</p>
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
                  <h4 className="font-medium">Stress Level: {entry.stress_level}/10</h4>
                  <p className="text-sm text-muted-foreground">{entry.entry_date}</p>
                </div>
                {entry.hrv_value && (
                  <div className="text-right">
                    <p className="text-sm font-medium">HRV: {entry.hrv_value}</p>
                  </div>
                )}
              </div>
              {entry.triggers && entry.triggers.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground">Triggers:</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {entry.triggers.map((trigger, index) => (
                      <span key={index} className="bg-muted px-2 py-1 rounded-md text-xs">
                        {trigger}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {entry.notes && (
                <p className="mt-2 text-sm text-muted-foreground">{entry.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Placeholder for the form dialog */}
      {/* <StressForm open={isFormOpen} onOpenChange={setIsFormOpen} onSubmit={addEntry} /> */}
    </div>
  );
};

export default StressSection;
