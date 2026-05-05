
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { updateDiseaseProgressionSettings } from '@/services/diseaseProgression/baseService';
import { DiseaseProgressionSettings, DiseaseTypeSettings } from '@/types/diseaseProgression';

/**
 * Hook to handle toggling disease enabled status
 */
export function useToggleDiseaseEnabled(
  settings: DiseaseProgressionSettings | null,
  setSettings: React.Dispatch<React.SetStateAction<DiseaseProgressionSettings | null>>
) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Toggle disease type enabled status
  const toggleDiseaseEnabled = async (diseaseType: keyof DiseaseProgressionSettings) => {
    if (!settings || !user?.id) {
      console.error('Missing settings or user ID for toggle:', { settings: !!settings, userId: user?.id });
      toast({
        title: "Error",
        description: "Unable to toggle - missing user authentication or settings.",
        variant: "destructive"
      });
      return;
    }
    
    // Safely get current setting, ensuring it's an object
    const currentSetting = settings[diseaseType];
    console.log(`Current ${diseaseType} setting:`, currentSetting);
    
    // Type guard to ensure currentSetting is a DiseaseTypeSettings object
    if (typeof currentSetting !== 'object' || currentSetting === null) {
      console.error(`Invalid setting for ${diseaseType}:`, currentSetting);
      toast({
        title: "Error",
        description: `Invalid configuration for ${diseaseType}. Please refresh and try again.`,
        variant: "destructive"
      });
      return;
    }
    
    const newEnabled = !currentSetting.enabled;
    
    try {
      console.log(`Toggling ${diseaseType} from ${currentSetting.enabled} to ${newEnabled}`);
      
      // Create updated settings object with proper type
      const settingToUpdate: DiseaseTypeSettings = {
        ...currentSetting,
        enabled: newEnabled,
        lastSync: newEnabled ? new Date().toISOString() : undefined
      };
      
      const updatedSettings: Partial<DiseaseProgressionSettings> = {
        [diseaseType]: settingToUpdate
      };
      
      console.log(`Updating ${diseaseType} settings:`, updatedSettings);
      
      // Update local state immediately for better UX
      setSettings(prev => {
        if (!prev) return prev;
        const newSettings = {
          ...prev,
          [diseaseType]: settingToUpdate
        };
        console.log(`Updated local settings for ${diseaseType}:`, newSettings);
        return newSettings;
      });
      
      // Update in database
      const success = await updateDiseaseProgressionSettings(user.id, updatedSettings);
      console.log(`Database update result for ${diseaseType}:`, success);
      
      if (success) {
        toast({
          title: newEnabled ? "Disease Model Enabled" : "Disease Model Disabled",
          description: `${diseaseType.toUpperCase()} progression model has been ${newEnabled ? "enabled" : "disabled"}.`
        });
      } else {
        // Revert local state if database update failed
        setSettings(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            [diseaseType]: currentSetting
          };
        });
        
        throw new Error('Failed to update settings in database');
      }
    } catch (error) {
      console.error(`Error toggling ${diseaseType} enabled status:`, error);
      
      // Ensure local state is reverted on error
      setSettings(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          [diseaseType]: currentSetting
        };
      });
      
      toast({
        title: "Error",
        description: `Failed to ${newEnabled ? 'enable' : 'disable'} ${diseaseType.toUpperCase()}. Please try again.`,
        variant: "destructive"
      });
    }
  };

  return { toggleDiseaseEnabled };
}
