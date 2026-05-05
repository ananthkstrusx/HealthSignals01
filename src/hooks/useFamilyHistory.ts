
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { FamilyHistoryEntry } from '@/components/family-history/data-models';

export function useFamilyHistory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entries, setEntries] = useState<FamilyHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch family history entries
  const fetchEntries = async () => {
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('family_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      
      setEntries(data || []);
    } catch (err: any) {
      console.error('Error fetching family history:', err);
      setError(err);
      toast({
        title: "Error",
        description: `Failed to load family history: ${err.message}`,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add a new family history entry
  const addEntry = async (entry: Omit<FamilyHistoryEntry, "id" | "user_id" | "created_at" | "updated_at">) => {
    if (!user) return false;
    
    try {
      // Add user_id to the entry
      const newEntry = {
        ...entry,
        user_id: user.id
      };
      
      const { error } = await supabase
        .from('family_history')
        .insert(newEntry);
        
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Family history entry added successfully.",
        variant: "default",
      });
      
      // Refresh entries
      await fetchEntries();
      return true;
    } catch (err: any) {
      console.error('Error adding family history:', err);
      toast({
        title: "Error",
        description: `Failed to add family history: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Update an existing family history entry
  const updateEntry = async (id: string, updates: Partial<FamilyHistoryEntry>) => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from('family_history')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);
        
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Family history entry updated successfully.",
        variant: "default",
      });
      
      // Refresh entries
      await fetchEntries();
      return true;
    } catch (err: any) {
      console.error('Error updating family history:', err);
      toast({
        title: "Error",
        description: `Failed to update family history: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Delete a family history entry
  const deleteEntry = async (id: string) => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from('family_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
        
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Family history entry deleted successfully.",
        variant: "default",
      });
      
      // Refresh entries
      await fetchEntries();
      return true;
    } catch (err: any) {
      console.error('Error deleting family history:', err);
      toast({
        title: "Error",
        description: `Failed to delete family history: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Initial fetch of entries
  useEffect(() => {
    if (user) {
      fetchEntries();
    }
  }, [user]);

  return {
    entries,
    isLoading,
    error,
    addEntry,
    updateEntry,
    deleteEntry,
    fetchEntries
  };
}
