
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchMedications, 
  addMedication as apiAddMedication
} from '@/services/medicationService';
import { Medication } from '@/models/diagnosticTypes';

export const useMedications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [medications, setMedications] = useState<Medication[]>([]);

  const loadMedications = async () => {
    setIsLoading(true);
    
    try {
      if (user?.id) {
        console.log("Fetching medications for user:", user.id);
        const data = await fetchMedications(user.id);
        console.log("Medications fetched:", data);
        setMedications(data);
      }
    } catch (error) {
      console.error('Error loading medications:', error);
      toast({
        title: "Error",
        description: "Failed to load medications",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addNewMedication = async (newMedication: Omit<Medication, 'id' | 'user_id'>) => {
    if (!user?.id) return null;
    
    try {
      console.log("Adding medication:", newMedication, "for user:", user.id);
      const result = await apiAddMedication(user.id, newMedication);
      
      if (result) {
        toast({
          title: "Success",
          description: "Medication added successfully",
        });
        
        // Refresh the medications
        await loadMedications();
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in addNewMedication:', error);
      toast({
        title: "Error",
        description: "Could not add medication",
        variant: "destructive",
      });
      return null;
    }
  };

  // Load medications on mount and when user changes
  useEffect(() => {
    if (user?.id) {
      loadMedications();
    }
  }, [user?.id]);

  return {
    isLoading,
    medications,
    addMedication: addNewMedication,
    refreshMedications: loadMedications
  };
};
