
import { useState } from 'react';
import { updateDiseaseProgressionSettings, getDiseaseProgressionSettings } from '@/services/diseaseProgression/baseService';
import { DiseaseType } from '@/types/diseaseProgression';

export const useEnableAllDiseases = () => {
  const [isEnabling, setIsEnabling] = useState<boolean>(false);

  const enableAll = async (userId: string): Promise<boolean> => {
    if (!userId) return false;

    try {
      setIsEnabling(true);
      
      // Get current settings or create if they don't exist
      const settings = await getDiseaseProgressionSettings(userId);
      if (!settings) return false;
      
      // Enable all disease types
      const diseaseTypes: DiseaseType[] = ['cvd', 'liver', 'ckd', 'prediabetes', 'copd'];
      
      // Create an updated settings object with all diseases enabled
      const updatedSettings = { ...settings };
      
      diseaseTypes.forEach(diseaseType => {
        updatedSettings[diseaseType] = {
          ...updatedSettings[diseaseType],
          enabled: true
        };
      });
      
      // Update the settings
      const success = await updateDiseaseProgressionSettings(userId, updatedSettings);
      return success;
    } catch (error) {
      console.error('Error enabling all disease models:', error);
      return false;
    } finally {
      setIsEnabling(false);
    }
  };

  return { enableAll, isEnabling };
};
