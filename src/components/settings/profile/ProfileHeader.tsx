
import React from 'react';
import { CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const ProfileHeader: React.FC = () => {
  return (
    <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
      <CardTitle className="text-base sm:text-lg">Patient Profile</CardTitle>
      <CardDescription className="text-xs sm:text-sm">
        Manage your personal health profile information. This data helps personalize your healthcare experience.
      </CardDescription>
    </CardHeader>
  );
};

export default ProfileHeader;
