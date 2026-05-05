
import React from 'react';
import { FileText, Plus } from 'lucide-react';
import DataCard from '../DataCard';
import AddNewCard from '../AddNewCard';
import { format } from 'date-fns';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import ClinicalNoteForm from '../clinical-notes/ClinicalNoteForm';
import { useToast } from '@/components/ui/use-toast';

interface ClinicalNotesTabProps {
  clinicalNotes: any[];
}

const ClinicalNotesTab: React.FC<ClinicalNotesTabProps> = ({ clinicalNotes }) => {
  const { toast } = useToast();

  const handleNewNoteSuccess = () => {
    toast({
      title: "Success",
      description: "Clinical note added successfully",
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {clinicalNotes.map(note => (
        <DataCard 
          key={note.id}
          id={note.id}
          title={note.title}
          description={note.category}
          source={note.source}
          footer={`Note type: ${note.category}`}
        >
          <div className="flex justify-between">
            <span className="text-sm font-medium">Date:</span>
            <span className="text-sm">{format(new Date(note.date), 'yyyy-MM-dd')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm font-medium">Author:</span>
            <span className="text-sm">{note.author}</span>
          </div>
          <div className="mt-2 text-sm">
            <p className="line-clamp-3">{note.content}</p>
          </div>
        </DataCard>
      ))}

      <Sheet>
        <SheetTrigger asChild>
          <div>
            <AddNewCard title="Clinical Note" icon={FileText} />
          </div>
        </SheetTrigger>
        <SheetContent className="sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Add New Clinical Note</SheetTitle>
            <SheetDescription>
              Record a clinical note, observation, or medical documentation
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            <ClinicalNoteForm onSuccess={handleNewNoteSuccess} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default ClinicalNotesTab;
