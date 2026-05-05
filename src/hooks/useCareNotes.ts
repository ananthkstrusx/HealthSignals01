import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { z } from 'zod';

export interface CareNote {
  id: string;
  senior_id: string;
  author_id: string;
  author_name: string;
  note_text: string;
  category: 'observation' | 'incident' | 'general';
  created_at: string;
  updated_at: string;
}

// Validation schema for care notes
const careNoteSchema = z.object({
  note_text: z.string()
    .trim()
    .min(1, { message: "Note cannot be empty" })
    .max(2000, { message: "Note must be less than 2000 characters" }),
  category: z.enum(['observation', 'incident', 'general'], {
    errorMap: () => ({ message: "Invalid category" })
  }),
  senior_id: z.string().uuid({ message: "Invalid patient ID" }),
});

export function useCareNotes(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch care notes
  const { data: notes = [], isLoading, error } = useQuery({
    queryKey: ['care-notes', seniorId],
    queryFn: async () => {
      if (!seniorId) return [];
      
      const { data, error } = await supabase
        .from('senior_care_notes')
        .select('*')
        .eq('senior_id', seniorId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as CareNote[];
    },
    enabled: !!seniorId
  });

  // Add care note mutation
  const addNote = useMutation({
    mutationFn: async (noteData: {
      note_text: string;
      category: CareNote['category'];
      senior_id: string;
    }) => {
      // Validate input data
      try {
        careNoteSchema.parse(noteData);
      } catch (error) {
        if (error instanceof z.ZodError) {
          throw new Error(error.errors[0]?.message || 'Invalid input data');
        }
        throw error;
      }

      if (!user) {
        throw new Error('User must be authenticated');
      }

      // Get user's profile for author name
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      // Use email as author name if profile doesn't have name fields
      const authorName = user.email || 'Unknown User';

      const { data, error } = await supabase
        .from('senior_care_notes')
        .insert({
          senior_id: noteData.senior_id,
          author_id: user.id,
          author_name: authorName,
          note_text: noteData.note_text.trim(),
          category: noteData.category,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['care-notes'] });
      toast.success('Note added successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to add note: ${error.message}`);
    }
  });

  // Update care note mutation
  const updateNote = useMutation({
    mutationFn: async ({ 
      noteId, 
      note_text,
      category 
    }: { 
      noteId: string; 
      note_text: string;
      category: CareNote['category'];
    }) => {
      // Validate text
      const textValidation = z.string()
        .trim()
        .min(1)
        .max(2000)
        .safeParse(note_text);

      if (!textValidation.success) {
        throw new Error('Invalid note text');
      }

      const { error } = await supabase
        .from('senior_care_notes')
        .update({
          note_text: note_text.trim(),
          category,
          updated_at: new Date().toISOString()
        })
        .eq('id', noteId)
        .eq('author_id', user!.id); // Only allow author to update

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['care-notes'] });
      toast.success('Note updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update note: ${error.message}`);
    }
  });

  // Delete care note mutation
  const deleteNote = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase
        .from('senior_care_notes')
        .delete()
        .eq('id', noteId)
        .eq('author_id', user!.id); // Only allow author to delete

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['care-notes'] });
      toast.success('Note deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete note: ${error.message}`);
    }
  });

  return {
    notes,
    isLoading,
    error,
    addNote: addNote.mutate,
    updateNote: updateNote.mutate,
    deleteNote: deleteNote.mutate,
    isAddingNote: addNote.isPending,
    isUpdatingNote: updateNote.isPending,
    isDeletingNote: deleteNote.isPending,
  };
}
