
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { NotificationPreferences } from '@/components/notifications/NotificationPreferences';
import ProfilePasswordChange from '@/components/settings/security/ProfilePasswordChange';
import { MFAManagement } from '@/components/settings/security/MFAManagement';
import { useProfile } from '@/contexts/ProfileContext';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

interface ProfileTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const ProfileTabs: React.FC<ProfileTabsProps> = ({ activeTab, setActiveTab }) => {
  const { profileData, isLoading, updateProfileData } = useProfile();
  const { settings, loading, updating, updateSettings, detectRegion, availableLanguages } = useRegionalSettings();

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      {/* Mobile: horizontal scroll, Desktop: wrap */}
      <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0 mb-4">
        <TabsList className="inline-flex sm:flex sm:flex-wrap h-auto gap-1.5 p-2 bg-muted rounded-lg min-w-max sm:min-w-0 w-max sm:w-full">
          <TabsTrigger value="personal" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Personal</TabsTrigger>
          <TabsTrigger value="contact" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Contact</TabsTrigger>
          <TabsTrigger value="clinical" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Clinical</TabsTrigger>
          <TabsTrigger value="insurance" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Insurance</TabsTrigger>
          <TabsTrigger value="preferences" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Preferences</TabsTrigger>
          <TabsTrigger value="regional" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Regional</TabsTrigger>
          <TabsTrigger value="security" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Security</TabsTrigger>
          <TabsTrigger value="metadata" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Metadata</TabsTrigger>
          <TabsTrigger value="access" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Access</TabsTrigger>
          <TabsTrigger value="integrations" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Integrations</TabsTrigger>
          <TabsTrigger value="notifications" className="whitespace-nowrap text-xs sm:text-sm px-3 py-2">Notifications</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="personal">
        <ProfilePersonalInfo 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('personal', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="contact">
        <ProfileContactInfo 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('contact', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="clinical">
        <ProfileClinicalSnapshot 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('clinical', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="insurance">
        <ProfileInsurance 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('insurance', data)}
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="preferences">
        <ProfileHealthPreferences 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('preferences', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="regional">
        <ProfileRegionalSettings 
          settings={settings}
          updateSettings={updateSettings}
          isLoading={isLoading || loading}
          detectRegion={detectRegion}
          availableLanguages={availableLanguages}
        />
      </TabsContent>
      
      <TabsContent value="security" className="space-y-6">
        <MFAManagement />
        <ProfilePasswordChange />
        <BiometricSettings />
      </TabsContent>
      
      <TabsContent value="metadata">
        <ProfileSystemMetadata 
          profileData={profileData}
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="access">
        <ProfileAccessConsent 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('access', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="integrations">
        <ProfileIntegrations 
          profileData={profileData} 
          updateProfile={(data) => updateProfileData('integrations', data)} 
          isLoading={isLoading} 
        />
      </TabsContent>
      
      <TabsContent value="notifications">
        <NotificationPreferences />
      </TabsContent>
    </Tabs>
  );
};

export default ProfileTabs;
