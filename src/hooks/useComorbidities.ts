
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  fetchComorbidities, 
  addComorbidity 
} from '@/services/comorbidityService';
import { Comorbidity } from '@/models/diagnosticTypes';

export const useComorbidities = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [comorbidities, setComorbidities] = useState<Comorbidity[]>([]);

  const loadComorbidities = async () => {
    setIsLoading(true);
    
    try {
      if (user?.id) {
        const data = await fetchComorbidities(user.id);
        setComorbidities(data);
      }
    } catch (error) {
      console.error('Error loading comorbidities:', error);
      toast({
        title: "Error",
        description: "Failed to load comorbidities",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addNewComorbidity = async (newComorbidity: Omit<Comorbidity, 'id' | 'user_id'>) => {
    if (!user?.id) return null;
    
    try {
      const result = await addComorbidity(user.id, newComorbidity);
      
      if (result) {
        toast({
          title: "Success",
          description: "Comorbidity added successfully",
        });
        
        // Refresh the comorbidities
        loadComorbidities();
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Error in addNewComorbidity:', error);
      toast({
        title: "Error",
        description: "Could not add comorbidity",
        variant: "destructive",
      });
      return null;
    }
  };

  useEffect(() => {
    loadComorbidities();
  }, [user?.id]);

  return {
    isLoading,
    comorbidities,
    addComorbidity: addNewComorbidity,
    refreshComorbidities: loadComorbidities
  };
};
