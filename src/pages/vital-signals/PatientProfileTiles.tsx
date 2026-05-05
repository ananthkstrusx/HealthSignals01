/**
 * Patient Profile Tiles Page
 * 
 * Tile-based drill-down UI for Patient Profile
 * United Airlines themed with mobile optimization
 * Located at /vital-signals/profile
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, UserCircle } from 'lucide-react';
import { ProfileTileNavigator, ProfileTileId } from '@/components/profile/ProfileTileNavigator';
import { useProfile } from '@/contexts/ProfileContext';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

// Import existing profile section components
import ProfilePersonalInfo from '@/components/profile/ProfilePersonalInfo';
import ProfileContactInfo from '@/components/profile/ProfileContactInfo';
import ProfileClinicalSnapshot from '@/components/profile/ProfileClinicalSnapshot';
import ProfileInsurance from '@/components/profile/ProfileInsurance';
import ProfileHealthPreferences from '@/components/profile/ProfileHealthPreferences';
import ProfileSystemMetadata from '@/components/profile/ProfileSystemMetadata';
import ProfileAccessConsent from '@/components/profile/ProfileAccessConsent';
import ProfileIntegrations from '@/components/profile/ProfileIntegrations';
import { ProfileRegionalSettings } from '@/components/regional-settings/ProfileRegionalSettings';
import { BiometricSettings } from '@/components/settings/BiometricSettings';
import ProfilePasswordChange from '@/components/settings/security/ProfilePasswordChange';
import { MFAManagement } from '@/components/settings/security/MFAManagement';

const ConsentDashboard = React.lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));

const tileTitles: Record<ProfileTileId, string> = {
  personal: 'Personal Information',
  contact: 'Contact Details',
  clinical: 'Clinical Snapshot',
  insurance: 'Insurance Coverage',
  preferences: 'Health Preferences',
  regional: 'Regional Settings',
  security: 'Security Settings',
  metadata: 'System Metadata',
  access: 'Access & Consent',
  integrations: 'External Integrations',
  consent: 'Consent Management',
};

export function PatientProfileTiles() {
  const [selectedTile, setSelectedTile] = useState<ProfileTileId | null>(null);
  const { profileData, isLoading, updateProfileData } = useProfile();
  const { settings, loading, updating, updateSettings, detectRegion, availableLanguages } = useRegionalSettings();

  const handleTileSelect = (tile: ProfileTileId) => {
    // Toggle: clicking same tile again closes it
    setSelectedTile(prev => prev === tile ? null : tile);
  };

  const handleClose = () => {
    setSelectedTile(null);
  };

  const renderTileContent = () => {
    if (!selectedTile) return null;

    switch (selectedTile) {
      case 'personal':
        return (
          <ProfilePersonalInfo 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('personal', data)} 
            isLoading={isLoading} 
          />
        );
      case 'contact':
        return (
          <ProfileContactInfo 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('contact', data)} 
            isLoading={isLoading} 
          />
        );
      case 'clinical':
        return (
          <ProfileClinicalSnapshot 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('clinical', data)} 
            isLoading={isLoading} 
          />
        );
      case 'insurance':
        return (
          <ProfileInsurance 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('insurance', data)}
            isLoading={isLoading} 
          />
        );
      case 'preferences':
        return (
          <ProfileHealthPreferences 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('preferences', data)} 
            isLoading={isLoading} 
          />
        );
      case 'regional':
        return (
          <ProfileRegionalSettings 
            settings={settings}
            updateSettings={updateSettings}
            isLoading={isLoading || loading}
            detectRegion={detectRegion}
            availableLanguages={availableLanguages}
          />
        );
      case 'security':
        return (
          <div className="space-y-4 sm:space-y-6">
            <MFAManagement />
            <ProfilePasswordChange />
            <BiometricSettings />
          </div>
        );
      case 'metadata':
        return (
          <ProfileSystemMetadata 
            profileData={profileData}
            isLoading={isLoading} 
          />
        );
      case 'access':
        return (
          <ProfileAccessConsent 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('access', data)} 
            isLoading={isLoading} 
          />
        );
      case 'integrations':
        return (
          <ProfileIntegrations 
            profileData={profileData} 
            updateProfile={(data) => updateProfileData('integrations', data)} 
            isLoading={isLoading} 
          />
        );
      case 'consent':
        return (
          <React.Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading...</div>}>
            <ConsentDashboard />
          </React.Suspense>
        );
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 max-w-7xl">
      {/* Header */}
      <Card className="mb-4 sm:mb-6 border-united-blue-light dark:border-united-navy">
        <CardHeader className="pb-3 sm:pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-3 rounded-lg bg-united-navy">
              <UserCircle className="h-6 w-6 sm:h-8 sm:w-8 text-united-gold" />
            </div>
            <div>
              <CardTitle className="text-lg sm:text-xl md:text-2xl text-united-navy dark:text-white">
                Patient Profile
              </CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground dark:text-white/70 mt-0.5">
                Manage your personal health profile
              </p>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tile Grid - always visible */}
      <ProfileTileNavigator 
        selectedTile={selectedTile}
        onTileSelect={handleTileSelect}
      />

      {/* Content Area - shown when a tile is selected */}
      {selectedTile && (
        <Card className="mt-4 sm:mt-6 border-united-blue-light dark:border-united-navy animate-fade-in">
          <CardHeader className="pb-3 sm:pb-4 border-b border-united-blue-light dark:border-united-navy/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base sm:text-lg md:text-xl text-united-navy dark:text-white">
                {tileTitles[selectedTile]}
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClose}
                className="border-united-gold text-united-gold hover:bg-united-gold hover:text-white 
                           dark:border-united-gold dark:text-united-gold dark:hover:bg-united-gold dark:hover:text-white
                           transition-colors duration-200 gap-1.5"
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Close</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 sm:pt-6">
            {renderTileContent()}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PatientProfileTiles;
