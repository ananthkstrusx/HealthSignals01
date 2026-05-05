
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { getDiseaseProgressionSettings } from '@/services/diseaseProgression/baseService';
import { DiseaseProgressionSettings, DiseaseTypeSettings } from '@/types/diseaseProgression';

/**
 * Hook to load disease progression settings
 */
export function useLoadDiseaseSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [settings, setSettings] = useState<DiseaseProgressionSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Create default disease type settings
  const createDefaultDiseaseSettings = (): DiseaseTypeSettings => ({
    enabled: false,
    apiKey: null,
    apiUrl: null,
    oauthPassword: null
  });
  
  // Load settings
  useEffect(() => {
    if (!user?.id) return;
    
    const loadSettings = async () => {
      setIsLoading(true);
      try {
        // Load settings using the exported function
        const settingsData = await getDiseaseProgressionSettings(user.id);
        
        if (settingsData) {
          // Ensure proper structure for all disease settings
          const normalizedSettings: DiseaseProgressionSettings = {
            cvd: settingsData.cvd || createDefaultDiseaseSettings(),
            liver: settingsData.liver || createDefaultDiseaseSettings(),
            prediabetes: settingsData.prediabetes || createDefaultDiseaseSettings(),
            copd: settingsData.copd || createDefaultDiseaseSettings(),
            ckd: settingsData.ckd || createDefaultDiseaseSettings()
          };
          
          setSettings(normalizedSettings);
        } else {
          // Initialize with default settings if none found
          const defaultSettings: DiseaseProgressionSettings = {
            cvd: createDefaultDiseaseSettings(),
            liver: createDefaultDiseaseSettings(),
            prediabetes: createDefaultDiseaseSettings(),
            copd: createDefaultDiseaseSettings(),
            ckd: createDefaultDiseaseSettings()
          };
          setSettings(defaultSettings);
        }
      } catch (error) {
        console.error("Error loading disease progression settings:", error);
        toast({
          title: "Error",
          description: "Failed to load disease progression settings. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSettings();
  }, [user?.id, toast]);

  return {
    settings,
    setSettings,
    isLoading,
  };
}
