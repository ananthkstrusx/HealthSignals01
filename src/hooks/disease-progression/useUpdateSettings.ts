
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { updateDiseaseProgressionSettings } from '@/services/aiDiseaseProgressionService';
import { DiseaseProgressionSettings } from '@/models/aiDiseaseProgressionTypes';

/**
 * Hook to handle general settings updates
 */
export function useUpdateSettings(
  settings: DiseaseProgressionSettings | null,
  setSettings: React.Dispatch<React.SetStateAction<DiseaseProgressionSettings | null>>
) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // General settings update function
  const updateSettings = async (newSettings: Partial<DiseaseProgressionSettings>) => {
    if (!settings || !user?.id) return false;
    
    try {
      // Update in database
      await updateDiseaseProgressionSettings(user.id, newSettings);
      
      // Update local state
      setSettings(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          ...newSettings
        };
      });
      
      toast({
        title: "Settings Updated",
        description: "Disease progression settings have been updated."
      });
      
      return true;
    } catch (error) {
      console.error("Error updating settings:", error);
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive"
      });
      return false;
    }
  };

  return { updateSettings };
}
