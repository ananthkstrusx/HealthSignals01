import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CircadianAnnotation {
  id: string;
  user_id: string;
  event_date: string;
  event_type: 'travel' | 'stress' | 'illness' | 'medication' | 'sleep_disruption' | 'diet_change' | 'exercise' | 'other';
  title: string;
  description?: string;
  severity?: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
}

export const useCircadianAnnotations = (userId?: string) => {
  const [annotations, setAnnotations] = useState<CircadianAnnotation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchAnnotations = useCallback(async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('circadian_event_annotations')
        .select('*')
        .eq('user_id', userId)
        .order('event_date', { ascending: false });

      if (error) throw error;
      setAnnotations((data || []) as CircadianAnnotation[]);
    } catch (error) {
      console.error('Error fetching annotations:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load annotations'
      });
    } finally {
      setIsLoading(false);
    }
  }, [userId, toast]);

  const addAnnotation = async (annotation: Omit<CircadianAnnotation, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!userId) return null;

    try {
      const { data, error } = await supabase
        .from('circadian_event_annotations')
        .insert({
          user_id: userId,
          ...annotation
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Annotation Added',
        description: 'Event annotation has been saved successfully'
      });

      await fetchAnnotations();
      return data;
    } catch (error) {
      console.error('Error adding annotation:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add annotation'
      });
      return null;
    }
  };

  const updateAnnotation = async (id: string, updates: Partial<CircadianAnnotation>) => {
    try {
      const { error } = await supabase
        .from('circadian_event_annotations')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Annotation Updated',
        description: 'Event annotation has been updated successfully'
      });

      await fetchAnnotations();
    } catch (error) {
      console.error('Error updating annotation:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update annotation'
      });
    }
  };

  const deleteAnnotation = async (id: string) => {
    try {
      const { error } = await supabase
        .from('circadian_event_annotations')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Annotation Deleted',
        description: 'Event annotation has been removed'
      });

      await fetchAnnotations();
    } catch (error) {
      console.error('Error deleting annotation:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete annotation'
      });
    }
  };

  useEffect(() => {
    fetchAnnotations();
  }, [fetchAnnotations]);

  return {
    annotations,
    isLoading,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    refreshAnnotations: fetchAnnotations
  };
};
