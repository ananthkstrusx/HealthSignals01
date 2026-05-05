
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Plus } from 'lucide-react';
import { SleepEntry } from '../data-models';

interface SleepSectionProps {
  entries: SleepEntry[];
  addEntry: (entry: Omit<SleepEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
}

const SleepSection: React.FC<SleepSectionProps> = ({ entries, addEntry }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Sleep Log</h3>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Entry
        </Button>
      </div>

      {entries.length === 0 ? (
        <div className="text-center p-4 border rounded-md bg-muted/50">
          <p className="text-muted-foreground">No sleep entries recorded yet.</p>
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
                  <h4 className="font-medium">Sleep Session</h4>
                  <p className="text-sm text-muted-foreground">{entry.sleep_date}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    {Math.floor(entry.total_duration_minutes / 60)}h {entry.total_duration_minutes % 60}m
                  </p>
                  {entry.quality_rating && (
                    <p className="text-xs text-muted-foreground">
                      Quality: {entry.quality_rating}/5
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Bedtime:</span> {new Date(entry.bedtime).toLocaleTimeString()}
                </div>
                <div>
                  <span className="text-muted-foreground">Wake time:</span> {new Date(entry.wake_time).toLocaleTimeString()}
                </div>
              </div>
              {entry.notes && (
                <p className="mt-2 text-sm text-muted-foreground">{entry.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Placeholder for the form dialog */}
      {/* <SleepForm open={isFormOpen} onOpenChange={setIsFormOpen} onSubmit={addEntry} /> */}
    </div>
  );
};

export default SleepSection;
