
import React, { useMemo } from 'react';
import { RegionalSettings, AppRegion, LanguageInfo } from '@/types/regional-settings';
import RegionalSettingsForm from './RegionalSettingsForm';
import { Loader2 } from 'lucide-react';

interface ProfileRegionalSettingsProps {
  settings: RegionalSettings | null;
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  isLoading: boolean;
  detectRegion: () => AppRegion;
  availableLanguages: LanguageInfo[];
  reloadSettings?: () => Promise<void>;
}

export const ProfileRegionalSettings: React.FC<ProfileRegionalSettingsProps> = ({
  settings,
  updateSettings,
  isLoading,
  detectRegion,
  availableLanguages,
  reloadSettings
}) => {
  // Provide default languages when availableLanguages is empty
  const languages = useMemo(() => {
    if (availableLanguages && availableLanguages.length > 0) {
      return availableLanguages;
    }
    return [
      { code: 'en', name: 'English', native_name: 'English' },
      { code: 'es', name: 'Spanish', native_name: 'Español' },
      { code: 'fr', name: 'French', native_name: 'Français' },
      { code: 'de', name: 'German', native_name: 'Deutsch' },
      { code: 'zh', name: 'Chinese', native_name: '中文' },
      { code: 'ja', name: 'Japanese', native_name: '日本語' },
      { code: 'ar', name: 'Arabic', native_name: 'العربية' },
    ];
  }, [availableLanguages]);

  // Only show loading state for initial load, not for updates
  if (isLoading && !settings) {
    return (
      <div className="flex justify-center items-center h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <RegionalSettingsForm
      settings={settings}
      updateSettings={updateSettings}
      isLoading={isLoading}
      detectRegion={detectRegion}
      availableLanguages={languages}
      reloadSettings={reloadSettings}
    />
  );
};

export default ProfileRegionalSettings;
