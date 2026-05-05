
import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { 
  RegionalSettings, 
  AppRegion,
  LanguageInfo 
} from '@/types/regional-settings';
import AutoDetectToggle from './AutoDetectToggle';
import RegionCountrySection from './sections/RegionCountrySection';
import PreferencesSection from './sections/PreferencesSection';
import LocationSection from './sections/LocationSection';

interface RegionalSettingsFormProps {
  settings: RegionalSettings | null;
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  isLoading: boolean;
  detectRegion: () => AppRegion;
  availableLanguages: LanguageInfo[];
  reloadSettings?: () => Promise<void>;
}

const RegionalSettingsForm: React.FC<RegionalSettingsFormProps> = ({
  settings,
  updateSettings,
  isLoading,
  detectRegion,
  availableLanguages,
  reloadSettings
}) => {
  const [autoDetect, setAutoDetect] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Set initial values after component mounts to prevent hydration issues
  useEffect(() => {
    setMounted(true);
    if (settings) {
      setAutoDetect(settings.auto_detect_region);
    }
  }, [settings]);

  const handleAutoDetectChange = async (checked: boolean) => {
    console.log('Auto detect changed to:', checked);
    setAutoDetect(checked);
    try {
      if (checked) {
        setDetecting(true);
        const detectedRegion = detectRegion();
        
        await updateSettings({ 
          auto_detect_region: checked,
          region: detectedRegion
        });
      } else {
        // When turning OFF auto-detect, just update that setting without changing the region
        await updateSettings({ auto_detect_region: checked });
      }
      
      // Reload settings to ensure we have the latest data
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating auto-detect setting:', error);
    } finally {
      setDetecting(false);
    }
  };

  // Don't render anything until mounting is complete
  if (!mounted || (isLoading && !settings)) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AutoDetectToggle
        autoDetect={autoDetect}
        onAutoDetectChange={handleAutoDetectChange}
        disabled={isLoading || detecting}
      />
      
      <RegionCountrySection 
        settings={settings}
        updateSettings={updateSettings}
        isLoading={isLoading}
        autoDetect={autoDetect}
        reloadSettings={reloadSettings}
      />
      
      <LocationSection
        settings={settings}
        updateSettings={updateSettings}
        isLoading={isLoading}
        autoDetect={autoDetect}
        reloadSettings={reloadSettings}
      />
      
      <PreferencesSection 
        settings={settings}
        updateSettings={updateSettings}
        isLoading={isLoading}
        availableLanguages={availableLanguages}
        reloadSettings={reloadSettings}
      />

      {detecting && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Detecting your region...</span>
        </div>
      )}
    </div>
  );
};

export default RegionalSettingsForm;
