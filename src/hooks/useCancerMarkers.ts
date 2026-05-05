
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchCancerMarkers, 
  addCancerMarker,
  updateCancerMarker,
  deleteCancerMarker
} from '@/services/cancerMarkerService';
import { CancerMarker } from '@/models/diagnosticTypes';

export const useCancerMarkers = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [cancerMarkers, setCancerMarkers] = useState<CancerMarker[]>([]);

  const loadCancerMarkers = async () => {
    setIsLoading(true);
    
    try {
      if (user?.id) {
        console.log('Loading cancer markers for user:', user.id);
        const data = await fetchCancerMarkers(user.id);
        setCancerMarkers(data);
        console.log('Cancer markers loaded:', data.length);
      }
    } catch (error) {
      console.error('Error loading cancer markers:', error);
      toast({
        title: "Error",
        description: "Failed to load cancer markers",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addMarker = async (newMarker: Omit<CancerMarker, 'id' | 'user_id'>) => {
    if (!user?.id) return null;
    
    try {
      console.log('Adding new cancer marker:', newMarker);
      const result = await addCancerMarker(user.id, newMarker);
      
      if (result) {
        toast({
          title: "Success",
          description: "Cancer marker added successfully",
        });
        
        // Refresh the markers
        await loadCancerMarkers();
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in addMarker:', error);
      toast({
        title: "Error",
        description: "Could not add cancer marker",
        variant: "destructive",
      });
      return null;
    }
  };

  const updateMarker = async (marker: CancerMarker) => {
    try {
      const result = await updateCancerMarker(marker);
      if (result) {
        toast({
          title: "Success",
          description: "Cancer marker updated successfully",
        });
        await loadCancerMarkers();
        return result;
      }
      return null;
    } catch (error) {
      console.error('Error updating cancer marker:', error);
      toast({
        title: "Error",
        description: "Could not update cancer marker",
        variant: "destructive",
      });
      return null;
    }
  };

  const deleteMarker = async (markerId: string) => {
    try {
      const success = await deleteCancerMarker(markerId);
      if (success) {
        toast({
          title: "Success",
          description: "Cancer marker deleted successfully",
        });
        await loadCancerMarkers();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting cancer marker:', error);
      toast({
        title: "Error",
        description: "Could not delete cancer marker",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    loadCancerMarkers();
  }, [user?.id]);

  return {
    isLoading,
    cancerMarkers,
    addCancerMarker: addMarker,
    updateCancerMarker: updateMarker,
    deleteCancerMarker: deleteMarker,
    refreshCancerMarkers: loadCancerMarkers
  };
};
