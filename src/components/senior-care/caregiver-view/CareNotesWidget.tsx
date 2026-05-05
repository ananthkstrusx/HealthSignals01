import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Plus, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useCareNotes, CareNote } from '@/hooks/useCareNotes';
import { formatDistanceToNow } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'observation':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
    case 'incident':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
    case 'general':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

interface CareNotesWidgetProps {
  patientId?: string | null;
}

export const CareNotesWidget: React.FC<CareNotesWidgetProps> = ({ patientId }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [category, setCategory] = useState<CareNote['category']>('general');
  const { notes, isLoading, addNote, isAddingNote } = useCareNotes(patientId || undefined);

  // Reset form when adding mode changes
  useEffect(() => {
    if (!isAdding) {
      setNewNote('');
      setCategory('general');
    }
  }, [isAdding]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!patientId) return;

    const channel = supabase
      .channel('care-notes-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_care_notes',
          filter: `senior_id=eq.${patientId}`
        },
        () => {
          // Query will automatically refetch due to invalidation in mutation
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [patientId]);

  const handleSave = () => {
    const trimmedNote = newNote.trim();
    
    if (!trimmedNote) {
      return;
    }

    if (!patientId) {
      return;
    }

    if (trimmedNote.length > 2000) {
      return;
    }

    addNote(
      {
        note_text: trimmedNote,
        category,
        senior_id: patientId,
      },
      {
        onSuccess: () => {
          setNewNote('');
          setCategory('general');
          setIsAdding(false);
        },
      }
    );
  };

  if (!patientId) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <span>Care Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>Select a patient to view care notes</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <span>Care Notes</span>
          </CardTitle>
          {!isAdding && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAdding(true)}
              className="h-9"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Note
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <div className="mb-4 p-4 rounded-lg border-2 border-primary/50 bg-primary/5">
            <div className="mb-3">
              <label className="text-sm font-medium mb-2 block">Category</label>
              <Select value={category} onValueChange={(val) => setCategory(val as CareNote['category'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="observation">Observation</SelectItem>
                  <SelectItem value="incident">Incident</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Textarea
              placeholder="Enter your observation or note... (max 2000 characters)"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value.slice(0, 2000))}
              className="mb-3 min-h-[100px]"
              autoFocus
            />
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted-foreground">
                {newNote.length}/2000 characters
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={!newNote.trim() || isAddingNote}
                className="flex-1 h-10"
              >
                <Save className="h-4 w-4 mr-2" />
                {isAddingNote ? 'Saving...' : 'Save Note'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsAdding(false);
                  setNewNote('');
                  setCategory('general');
                }}
                disabled={isAddingNote}
                className="h-10"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <ScrollArea className="h-[400px]">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading notes...
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No care notes yet</p>
              <p className="text-sm mt-1">Click "Add Note" to create the first note</p>
            </div>
          ) : (
            <div className="space-y-3 pr-4">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="p-3 md:p-4 rounded-lg bg-card border"
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge className={`${getCategoryColor(note.category)} text-xs`}>
                      {note.category}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm mb-2 whitespace-pre-wrap">{note.note_text}</p>
                  <p className="text-xs text-muted-foreground">By {note.author_name}</p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
