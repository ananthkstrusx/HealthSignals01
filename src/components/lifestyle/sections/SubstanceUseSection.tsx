
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Plus } from 'lucide-react';
import { SubstanceUseEntry } from '../data-models';
import { Badge } from '@/components/ui/badge';
import SubstanceUseForm from '../forms/SubstanceUseForm';

interface SubstanceUseSectionProps {
  entries: SubstanceUseEntry[];
  addEntry: (entry: Omit<SubstanceUseEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
}

const SubstanceUseSection: React.FC<SubstanceUseSectionProps> = ({ entries, addEntry }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'current':
        return 'bg-yellow-100 text-yellow-800';
      case 'past':
        return 'bg-green-100 text-green-800';
      case 'trying_to_quit':
        return 'bg-blue-100 text-blue-800';
      case 'none':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSubstanceTypeDisplay = (type: string) => {
    switch (type) {
      case 'tobacco_smoking':
        return 'Tobacco (Smoking)';
      case 'tobacco_chewing':
        return 'Tobacco (Chewing)';
      case 'recreational_drugs':
        return 'Recreational Drugs';
      case 'prescription_misuse':
        return 'Prescription Misuse';
      case 'alcohol':
        return 'Alcohol';
      case 'caffeine':
        return 'Caffeine';
      case 'tobacco':
        return 'Tobacco (General)';
      default:
        return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'trying_to_quit':
        return 'Trying to Quit';
      default:
        return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  // Group entries by status for better organization
  const groupedEntries = entries.reduce((acc, entry) => {
    const status = entry.status || 'unknown';
    if (!acc[status]) {
      acc[status] = [];
    }
    acc[status].push(entry);
    return acc;
  }, {} as Record<string, SubstanceUseEntry[]>);

  // Order statuses for display
  const statusOrder = ['current', 'past', 'trying_to_quit', 'none'];
  const orderedStatuses = statusOrder.filter(status => groupedEntries[status]?.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Substance Use History</h3>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Entry
        </Button>
      </div>

      {entries.length === 0 ? (
        <div className="text-center p-6 border rounded-md bg-muted/50">
          <p className="text-muted-foreground mb-3">No substance use entries recorded yet.</p>
          <Button
            variant="outline"
            className="mt-2"
            onClick={() => setIsFormOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" /> Add Entry
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {orderedStatuses.map((status) => (
            <div key={status} className="space-y-3">
              <h4 className="text-md font-medium capitalize border-b pb-2">
                {getStatusDisplay(status)} History
                <Badge variant="outline" className="ml-2">
                  {groupedEntries[status].length}
                </Badge>
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedEntries[status].map((entry) => (
                  <div key={entry.id} className="border rounded-md p-4 hover:shadow-sm transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h5 className="font-medium text-base">
                          {getSubstanceTypeDisplay(entry.substance_type)}
                        </h5>
                        <p className="text-sm text-muted-foreground">
                          Recorded on {new Date(entry.entry_date).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className={getStatusBadgeClass(entry.status)}>
                        {getStatusDisplay(entry.status)}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="font-medium text-muted-foreground">Quantity:</span>
                          <p className="text-foreground">{entry.quantity || 'Not specified'}</p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Frequency:</span>
                          <p className="text-foreground">{entry.frequency || 'Not specified'}</p>
                        </div>
                      </div>

                      {(entry.started_on || entry.quit_on) && (
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                          {entry.started_on && (
                            <div>
                              <span className="font-medium text-muted-foreground">Started:</span>
                              <p className="text-foreground">{new Date(entry.started_on).toLocaleDateString()}</p>
                            </div>
                          )}
                          {entry.quit_on && (
                            <div>
                              <span className="font-medium text-muted-foreground">Quit:</span>
                              <p className="text-foreground">{new Date(entry.quit_on).toLocaleDateString()}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {entry.context && (
                        <div className="pt-2 border-t">
                          <span className="font-medium text-muted-foreground">Context:</span>
                          <p className="text-foreground">{entry.context}</p>
                        </div>
                      )}

                      {entry.notes && (
                        <div className="pt-2 border-t">
                          <span className="font-medium text-muted-foreground">Notes:</span>
                          <p className="text-foreground">{entry.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <SubstanceUseForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        onSubmit={addEntry} 
      />
    </div>
  );
};

export default SubstanceUseSection;
