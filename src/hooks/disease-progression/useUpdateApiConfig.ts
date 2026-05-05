
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { updateDiseaseProgressionSettings } from '@/services/aiDiseaseProgressionService';
import { DiseaseProgressionSettings, DiseaseTypeSettings } from '@/types/diseaseProgression';

/**
 * Hook to handle updating API configurations
 */
export function useUpdateApiConfig(
  settings: DiseaseProgressionSettings | null,
  setSettings: React.Dispatch<React.SetStateAction<DiseaseProgressionSettings | null>>
) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Update API configuration for a disease type
  const updateApiConfig = async (
    diseaseType: keyof DiseaseProgressionSettings, 
    apiKey: string, 
    apiUrl: string, 
    oauthPassword: string
  ) => {
    if (!settings || !user?.id) {
      console.error('Missing settings or user ID');
      toast({
        title: "Error",
        description: "Missing settings or user authentication",
        variant: "destructive"
      });
      return;
    }
    
    // Safely get current setting, ensuring it's an object
    const currentSetting = settings[diseaseType];
    // Type guard to ensure currentSetting is a DiseaseTypeSettings object
    if (typeof currentSetting !== 'object' || currentSetting === null) {
      console.error(`Invalid setting for ${diseaseType}`);
      toast({
        title: "Error",
        description: `Invalid configuration for ${diseaseType}`,
        variant: "destructive"
      });
      return;
    }
    
    try {
      console.log(`Updating API config for ${diseaseType}:`, {
        apiUrl: apiUrl?.substring(0, 50) + '...',
        oauthPasswordLength: oauthPassword?.length || 0,
        enabled: currentSetting.enabled
      });
      
      // Validate required fields
      if (!apiUrl?.trim()) {
        toast({
          title: "Validation Error",
          description: "API URL is required",
          variant: "destructive"
        });
        return;
      }

      if (!oauthPassword?.trim()) {
        toast({
          title: "Validation Error", 
          description: "OAuth token is required",
          variant: "destructive"
        });
        return;
      }
      
      // Create updated settings object with proper type
      const settingToUpdate: DiseaseTypeSettings = {
        ...currentSetting, // Safe because we've verified it's an object
        apiKey: apiKey?.trim() || '', // Keep existing or set empty string
        apiUrl: apiUrl?.trim() || '',
        oauthPassword: oauthPassword?.trim() || '',
        lastSync: new Date().toISOString()
      };
      
      const updatedSettings: Partial<DiseaseProgressionSettings> = {
        [diseaseType]: settingToUpdate
      };
      
      console.log('Calling updateDiseaseProgressionSettings with:', updatedSettings);
      
      // Update in database
      const success = await updateDiseaseProgressionSettings(user.id, updatedSettings);
      
      if (!success) {
        throw new Error('Failed to update settings in database');
      }
      
      // Update local state
      setSettings(prev => {
        if (!prev) return prev;
        const newSettings = {
          ...prev,
          [diseaseType]: settingToUpdate
        };
        console.log('Updated local settings:', newSettings);
        return newSettings;
      });
      
      toast({
        title: "Configuration Saved",
        description: `${diseaseType.toUpperCase()} API configuration has been saved successfully.`
      });
    } catch (error: any) {
      console.error("Error updating API configuration:", error);
      toast({
        title: "Save Failed",
        description: `Failed to save API configuration: ${error.message || 'Unknown error'}`,
        variant: "destructive"
      });
      throw error; // Re-throw to let the component handle it
    }
  };

  return { updateApiConfig };
}
