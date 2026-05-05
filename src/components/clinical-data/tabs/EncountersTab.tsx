
import React, { useState } from 'react';
import { Calendar, Plus, History } from 'lucide-react';
import DataCard from '../DataCard';
import AddNewCard from '../AddNewCard';
import { format } from 'date-fns';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import EncounterForm from '../encounters/EncounterForm';
import EncounterHistory from '../encounters/EncounterHistory';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';

interface EncountersTabProps {
  encounters: any[];
}

const EncountersTab: React.FC<EncountersTabProps> = ({ encounters }) => {
  const { toast } = useToast();
  const [selectedEncounterId, setSelectedEncounterId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const handleNewEncounterSuccess = () => {
    toast({
      title: "Success",
      description: "Encounter added successfully",
    });
  };

  const openHistory = (encounterId: string) => {
    setSelectedEncounterId(encounterId);
    setIsHistoryOpen(true);
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {encounters.map(encounter => (
          <DataCard 
            key={encounter.id}
            id={encounter.id}
            title={encounter.type}
            description={encounter.reason}
            source={encounter.source}
            footer={`Visit type: ${encounter.type}`}
          >
            <div className="flex justify-between">
              <span className="text-sm font-medium">Date:</span>
              <span className="text-sm">{format(new Date(encounter.date), 'yyyy-MM-dd')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Provider:</span>
              <span className="text-sm">{encounter.provider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Facility:</span>
              <span className="text-sm">{encounter.location || 'Not specified'}</span>
            </div>
            {encounter.summary && (
              <div className="mt-2">
                <span className="text-sm font-medium">Summary:</span>
                <p className="text-sm mt-1 line-clamp-3">{encounter.summary}</p>
              </div>
            )}
            <div className="mt-2 flex justify-end">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => openHistory(encounter.id)}
                className="flex items-center gap-1 border-united-navy text-united-navy hover:bg-united-navy/5"
              >
                <History className="h-3 w-3" /> History
              </Button>
            </div>
          </DataCard>
        ))}

        <Sheet>
          <SheetTrigger asChild>
            <div>
              <AddNewCard title="Encounter" icon={Calendar} />
            </div>
          </SheetTrigger>
          <SheetContent className="sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Add New Encounter</SheetTitle>
              <SheetDescription>
                Record details of a healthcare encounter or visit
              </SheetDescription>
            </SheetHeader>
            <div className="mt-4">
              <EncounterForm onSuccess={handleNewEncounterSuccess} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
      
      {selectedEncounterId && (
        <EncounterHistory 
          encounterId={selectedEncounterId}
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </>
  );
};

export default EncountersTab;
