
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useProfile } from '@/contexts/ProfileContext';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import { UserCircle, User, Shield, Bell, Map } from 'lucide-react';
import ProfileHeader from '@/components/settings/profile/ProfileHeader';
import ProfileTabs from '@/components/settings/profile/ProfileTabs';
import ProfileLoading from '@/components/settings/profile/ProfileLoading';

const ProfileSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const { isLoading, profileData } = useProfile();

  if (isLoading && !profileData) {
    return <ProfileLoading />;
  }

  const badges = [
    { label: 'Personal Profile', variant: 'default' as const, icon: User },
    { label: 'Security Settings', variant: 'secondary' as const, icon: Shield },
    { label: 'Preferences', variant: 'outline' as const, icon: Bell }
  ];

  return (
    <SettingsMobileLayout
      title="Patient Profile"
      description="Manage your personal information, health data, security preferences, and account settings"
      icon={UserCircle}
      badges={badges}
    >
      <Card>
        <ProfileHeader />
        <CardContent>
          <ProfileTabs activeTab={activeTab} setActiveTab={setActiveTab} />
        </CardContent>
      </Card>
    </SettingsMobileLayout>
  );
};

export default ProfileSettings;
