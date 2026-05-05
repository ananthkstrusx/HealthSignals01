
import { useLoadDiseaseSettings } from './disease-progression/useLoadDiseaseSettings';
import { useToggleDiseaseEnabled } from './disease-progression/useToggleDiseaseEnabled';
import { useUpdateApiConfig } from './disease-progression/useUpdateApiConfig';
import { useUpdateSettings } from './disease-progression/useUpdateSettings';
import { useEnableAllDiseases } from '@/hooks/disease-progression/useEnableAllDiseases';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';

/**
 * Main hook for disease progression settings
 * Combines smaller, focused hooks for better maintainability
 */
export function useDiseaseProgressionSettings() {
  const { settings, setSettings, isLoading } = useLoadDiseaseSettings();
  const { toggleDiseaseEnabled } = useToggleDiseaseEnabled(settings, setSettings);
  const { updateApiConfig } = useUpdateApiConfig(settings, setSettings);
  const { updateSettings } = useUpdateSettings(settings, setSettings);
  const { enableAllDiseases, loading: isEnabling } = useEnableAllDiseases();

  // Create a wrapper for enableAllDiseases that works with the current settings
  const enableAll = async () => {
    if (!settings?.user_id) return false;
    return await enableAllDiseases();
  };

  return {
    settings,
    isLoading,
    toggleDiseaseEnabled,
    updateApiConfig,
    updateSettings,
    enableAllDiseases: enableAll,
    isEnabling
  };
}
