
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchTreatments, 
  addTreatment as apiAddTreatment,
  updateTreatment as apiUpdateTreatment,
  deleteTreatment as apiDeleteTreatment
} from '@/services/treatmentService';
import { Treatment } from '@/models/medicationTypes';

export const useTreatments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [treatments, setTreatments] = useState<Treatment[]>([]);

  const loadTreatments = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    
    try {
      const data = await fetchTreatments(user.id);
      setTreatments(data);
    } catch (error) {
      console.error('Error loading treatments:', error);
      toast({
        title: "Error",
        description: "Failed to load treatments",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addNewTreatment = async (newTreatment: Omit<Treatment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) return null;
    
    try {
      const result = await apiAddTreatment(user.id, newTreatment);
      
      if (result) {
        toast({
          title: "Success",
          description: "Treatment added successfully",
        });
        await loadTreatments();
        return result;
      }
      return null;
    } catch (error) {
      console.error('Error adding treatment:', error);
      toast({
        title: "Error",
        description: "Could not add treatment",
        variant: "destructive",
      });
      return null;
    }
  };

  const updateTreatment = async (treatmentId: string, updates: Partial<Treatment>) => {
    try {
      const result = await apiUpdateTreatment(treatmentId, updates);
      
      if (result) {
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        });
        await loadTreatments();
        return result;
      }
      return null;
    } catch (error) {
      console.error('Error updating treatment:', error);
      toast({
        title: "Error",
        description: "Could not update treatment",
        variant: "destructive",
      });
      return null;
    }
  };

  const deleteTreatment = async (treatmentId: string) => {
    try {
      const success = await apiDeleteTreatment(treatmentId);
      
      if (success) {
        toast({
          title: "Success",
          description: "Treatment deleted successfully",
        });
        await loadTreatments();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting treatment:', error);
      toast({
        title: "Error",
        description: "Could not delete treatment",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    if (user?.id) {
      loadTreatments();
    }
  }, [user?.id]);

  return {
    isLoading,
    treatments,
    addTreatment: addNewTreatment,
    updateTreatment,
    deleteTreatment,
    refreshTreatments: loadTreatments
  };
};
