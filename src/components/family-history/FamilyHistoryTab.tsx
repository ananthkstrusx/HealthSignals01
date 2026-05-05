
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFamilyHistory } from '@/hooks/useFamilyHistory';
import { FamilyHistoryEntry } from '@/components/family-history/data-models';
import FamilyHistoryTable from './FamilyHistoryTable';
import AddFamilyHistoryDialog from './AddFamilyHistoryDialog';
import { Loader2, Plus } from 'lucide-react';

const FamilyHistoryTab: React.FC<{userId?: string}> = ({ userId }) => {
  const {
    entries,
    isLoading,
    error,
    addEntry,
    updateEntry,
    deleteEntry,
    fetchEntries
  } = useFamilyHistory();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Add a refresh entries function
  const refreshEntries = () => {
    fetchEntries();
  };
  
  if (isLoading) {
    return (
      <div className="h-48 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-united-navy" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border border-united-navy/30 rounded bg-red-50 text-red-800">
        <p>Error loading family history: {error.message}</p>
        <Button 
          variant="outline" 
          className="mt-2 border-united-navy text-united-navy hover:bg-united-navy/10"
          onClick={() => refreshEntries()}
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xl text-united-navy dark:text-white">Family History</CardTitle>
        <Button
          onClick={() => setDialogOpen(true)}
          className="flex items-center gap-1 bg-united-navy hover:bg-united-navy/90 text-white"
          size="sm"
        >
          <Plus className="h-4 w-4" /> Add Entry
        </Button>
      </CardHeader>
      
      <CardContent>
        <AddFamilyHistoryDialog 
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSubmit={addEntry}
        />
        
        <FamilyHistoryTable 
          entries={entries}
          isLoading={isLoading}
          onUpdate={updateEntry}
          onDelete={deleteEntry}
        />
      </CardContent>
    </Card>
  );
};

export default FamilyHistoryTab;
