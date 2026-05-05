
import { useCallback, useEffect, useState } from 'react';
import { useSettingsData } from './regional-settings/useSettingsData';
import { useLanguages } from './regional-settings/useLanguages';
import { detectRegion } from './regional-settings/useRegionDetection';
import { AppRegion, REGION_DEFAULT_COUNTRIES } from '@/types/regional-settings';

/**
 * Main hook that combines all regional settings functionality
 */
export const useRegionalSettings = () => {
  const { settings, loading: settingsLoading, updating, updateSettings, reloadSettings } = useSettingsData();
  const { availableLanguages, fetchLanguagesForRegion, isLoading: loadingLanguages } = useLanguages();
  const [isAutoDetecting, setIsAutoDetecting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Set mounted state after initial render to prevent hydration issues
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fetch languages when region or country changes
  useEffect(() => {
    if (settings?.region) {
      console.log('Region/country changed, fetching languages for:', settings.region, settings.country);
      fetchLanguagesForRegion(settings.region, settings.country);
    }
  }, [settings?.region, settings?.country, fetchLanguagesForRegion]);

  // Auto-detect region if needed
  const autoDetectRegionIfNeeded = useCallback(async () => {
    if (!settings || !settings.auto_detect_region) return;
    
    try {
      setIsAutoDetecting(true);
      const detectedRegion = detectRegion();
      console.log('Detected region:', detectedRegion, 'Current region:', settings.region);
      
      if (detectedRegion !== settings.region) {
        console.log('Auto-detecting region:', detectedRegion);
        
        try {
          await updateSettings({ 
            region: detectedRegion,
          });
        } catch (error) {
          console.error('Error during auto-detect region update:', error);
        }
      }
    } finally {
      setIsAutoDetecting(false);
    }
  }, [settings, updateSettings]);

  // Run auto-detection when settings are loaded or auto_detect_region changes
  useEffect(() => {
    if (isMounted && settings?.auto_detect_region && !settingsLoading) {
      console.log('Auto-detect is enabled, checking region...');
      autoDetectRegionIfNeeded();
    }
  }, [settings?.auto_detect_region, autoDetectRegionIfNeeded, settingsLoading, isMounted]);

  // Combined loading state
  const loading = settingsLoading || loadingLanguages || isAutoDetecting || !isMounted;

  return {
    settings,
    loading,
    updating,
    availableLanguages,
    updateSettings,
    detectRegion,
    fetchLanguagesForRegion,
    reloadSettings
  };
};
