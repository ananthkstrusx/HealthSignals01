
import React, { memo } from 'react';
import { Card } from '@/components/ui/card';
import { ProfileRegionalSettings } from '@/components/regional-settings/ProfileRegionalSettings';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';
import { ProfileProvider } from '@/contexts/ProfileContext';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Globe, Map, Languages, DollarSign } from 'lucide-react';

const LoadingState = () => (
  <div className="space-y-6">
    <div className="space-y-2">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-72" />
    </div>
    <Card className="p-6">
      <div className="space-y-8">
        <div className="flex justify-center items-center h-[300px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    </Card>
  </div>
);

const RegionalSettingsContent: React.FC = () => {
  const { 
    settings, 
    loading, 
    updateSettings, 
    detectRegion, 
    availableLanguages,
    reloadSettings 
  } = useRegionalSettings();

  const badges = [
    { label: 'Location Settings', variant: 'default' as const, icon: Map },
    { label: 'Language & Currency', variant: 'secondary' as const, icon: Languages },
    { label: 'Regional Preferences', variant: 'outline' as const, icon: DollarSign }
  ];

  return (
    <SettingsMobileLayout
      title="Regional Settings"
      description="Configure your region, language, currency preferences, and localization settings for optimal user experience"
      icon={Globe}
      badges={badges}
    >
      {loading ? (
        <LoadingState />
      ) : (
        <Card className="p-6">
          <ProfileRegionalSettings 
            settings={settings}
            updateSettings={updateSettings}
            isLoading={loading}
            detectRegion={detectRegion}
            availableLanguages={availableLanguages}
            reloadSettings={reloadSettings}
          />
        </Card>
      )}
    </SettingsMobileLayout>
  );
};

const RegionalSettingsPage: React.FC = () => {
  return (
    <ProfileProvider>
      <RegionalSettingsContent />
    </ProfileProvider>
  );
};

export default RegionalSettingsPage;
