
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchRadiologyTests, 
  addRadiologyTest as addRadiologyTestService,
  updateRadiologyTest as updateRadiologyTestService,
  deleteRadiologyTest as deleteRadiologyTestService
} from '@/services/radiologyService';
import { RadiologyTest } from '@/models/diagnosticTypes';

export const useRadiology = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [radiologyTests, setRadiologyTests] = useState<RadiologyTest[]>([]);

  const loadRadiologyTests = async () => {
    setIsLoading(true);
    
    try {
      if (user?.id) {
        const data = await fetchRadiologyTests(user.id);
        setRadiologyTests(data);
      }
    } catch (error) {
      console.error('Error loading radiology data:', error);
      toast({
        title: "Error",
        description: "Failed to load radiology tests",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addRadiologyTest = async (newTest: Omit<RadiologyTest, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) return null;
    
    try {
      const result = await addRadiologyTestService(user.id, newTest);
      
      if (result) {
        toast({
          title: "Success",
          description: "Radiology test added successfully",
        });
        
        // Refresh the tests
        loadRadiologyTests();
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in addRadiologyTest:', error);
      toast({
        title: "Error",
        description: "Could not add radiology test",
        variant: "destructive",
      });
      return null;
    }
  };

  const updateRadiologyTest = async (updatedTest: RadiologyTest) => {
    try {
      const result = await updateRadiologyTestService(updatedTest);
      
      if (result) {
        toast({
          title: "Success",
          description: "Radiology test updated successfully",
        });
        
        // Refresh the tests
        loadRadiologyTests();
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in updateRadiologyTest:', error);
      toast({
        title: "Error",
        description: "Could not update radiology test",
        variant: "destructive",
      });
      return null;
    }
  };

  const deleteRadiologyTest = async (testId: string) => {
    try {
      const success = await deleteRadiologyTestService(testId);
      
      if (success) {
        toast({
          title: "Success",
          description: "Radiology test deleted successfully",
        });
        
        // Refresh the tests
        loadRadiologyTests();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error in deleteRadiologyTest:', error);
      toast({
        title: "Error",
        description: "Could not delete radiology test",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    loadRadiologyTests();
  }, [user?.id]);

  return {
    isLoading,
    radiologyTests,
    addRadiologyTest,
    updateRadiologyTest,
    deleteRadiologyTest,
    refreshRadiologyTests: loadRadiologyTests
  };
};
