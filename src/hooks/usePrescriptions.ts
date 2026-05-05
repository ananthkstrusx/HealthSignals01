
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchPrescriptions, 
  addPrescription as apiAddPrescription,
  updatePrescription as apiUpdatePrescription,
  deletePrescription as apiDeletePrescription
} from '@/services/prescriptionService';
import { Prescription } from '@/models/medicationTypes';

export const usePrescriptions = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  const loadPrescriptions = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    
    try {
      const data = await fetchPrescriptions(user.id);
      setPrescriptions(data);
    } catch (error) {
      console.error('Error loading prescriptions:', error);
      toast({
        title: "Error",
        description: "Failed to load prescriptions",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addNewPrescription = async (newPrescription: Omit<Prescription, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) return null;
    
    try {
      const result = await apiAddPrescription(user.id, newPrescription);
      
      if (result) {
        toast({
          title: "Success",
          description: "Prescription added successfully",
        });
        await loadPrescriptions();
        return result;
      }
      return null;
    } catch (error) {
      console.error('Error adding prescription:', error);
      toast({
        title: "Error",
        description: "Could not add prescription",
        variant: "destructive",
      });
      return null;
    }
  };

  const updatePrescription = async (prescriptionId: string, updates: Partial<Prescription>) => {
    try {
      const result = await apiUpdatePrescription(prescriptionId, updates);
      
      if (result) {
        toast({
          title: "Success",
          description: "Prescription updated successfully",
        });
        await loadPrescriptions();
        return result;
      }
      return null;
    } catch (error) {
      console.error('Error updating prescription:', error);
      toast({
        title: "Error",
        description: "Could not update prescription",
        variant: "destructive",
      });
      return null;
    }
  };

  const deletePrescription = async (prescriptionId: string) => {
    try {
      const success = await apiDeletePrescription(prescriptionId);
      
      if (success) {
        toast({
          title: "Success",
          description: "Prescription deleted successfully",
        });
        await loadPrescriptions();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting prescription:', error);
      toast({
        title: "Error",
        description: "Could not delete prescription",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    if (user?.id) {
      loadPrescriptions();
    }
  }, [user?.id]);

  return {
    isLoading,
    prescriptions,
    addPrescription: addNewPrescription,
    updatePrescription,
    deletePrescription,
    refreshPrescriptions: loadPrescriptions
  };
};
