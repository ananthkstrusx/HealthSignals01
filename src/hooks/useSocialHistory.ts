
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { SocialHistoryEntry } from '@/components/social-history/data-models';
import { 
  fetchSocialHistoryEntries,
  addSocialHistoryEntry,
  updateSocialHistoryEntry,
  deleteSocialHistoryEntry,
  createInitialSocialHistoryEntries
} from '@/services/socialHistoryService';
import { groupEntriesByCategory } from '@/utils/socialHistoryUtils';

export type { SocialHistoryCategory, SocialHistorySubcategory, SocialHistoryEntry } from '@/components/social-history/data-models';

export function useSocialHistory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entries, setEntries] = useState<SocialHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch entries from the database
  const fetchEntries = async () => {
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await fetchSocialHistoryEntries(user.id);
      setEntries(data);
    } catch (err: any) {
      console.error('Error fetching social history:', err);
      setError(err);
      toast({
        title: "Error",
        description: `Failed to load social history: ${err.message}`,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add a new entry
  const addEntry = async (entry: Omit<SocialHistoryEntry, "id" | "created_at" | "updated_at" | "user_id">) => {
    if (!user) return false;
    
    try {
      const success = await addSocialHistoryEntry(user.id, entry);
      
      if (success) {
        toast({
          title: "Success",
          description: "Social history entry added successfully",
          variant: "default",
        });
        
        // Refresh entries
        await fetchEntries();
        return true;
      }
      return false;
    } catch (err: any) {
      console.error('Error adding social history entry:', err);
      toast({
        title: "Error",
        description: `Failed to add entry: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Update an existing entry
  const updateEntry = async (id: string, updates: Partial<SocialHistoryEntry>) => {
    if (!user) return false;
    
    try {
      const success = await updateSocialHistoryEntry(user.id, id, updates);
      
      if (success) {
        toast({
          title: "Success",
          description: "Social history entry updated successfully",
          variant: "default",
        });
        
        // Refresh entries
        await fetchEntries();
        return true;
      }
      return false;
    } catch (err: any) {
      console.error('Error updating social history entry:', err);
      toast({
        title: "Error",
        description: `Failed to update entry: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Delete an entry
  const deleteEntry = async (id: string) => {
    if (!user) return false;
    
    try {
      const success = await deleteSocialHistoryEntry(user.id, id);
      
      if (success) {
        toast({
          title: "Success",
          description: "Social history entry deleted successfully",
          variant: "default",
        });
        
        // Refresh entries after deletion
        await fetchEntries();
        return true;
      }
      return false;
    } catch (err: any) {
      console.error('Error deleting social history entry:', err);
      toast({
        title: "Error",
        description: `Failed to delete entry: ${err.message}`,
        variant: "destructive"
      });
      return false;
    }
  };

  // Create initial social history entries for a new user
  const createInitialEntries = async () => {
    if (!user || entries.length > 0) return false;
    
    try {
      const success = await createInitialSocialHistoryEntries(user.id);
      
      if (success) {
        toast({
          title: "Success",
          description: "Initial social history entries created",
          variant: "default",
        });
        
        // Refresh entries
        await fetchEntries();
        return true;
      }
      return false;
    } catch (err: any) {
      console.error('Error creating initial social history entries:', err);
      toast({
        title: "Error",
        description: `Failed to create initial entries: ${err.message}`,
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
    fetchEntries,
    createInitialEntries,
    entriesByCategory: () => groupEntriesByCategory(entries)
  };
}
