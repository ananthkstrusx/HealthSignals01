
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import ProfilePersonalForm from './personal/ProfilePersonalForm';
import { supabase } from '@/integrations/supabase/client';
import { filterProfilePII } from '@/utils/piiFilter';

interface ProfilePersonalInfoProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfilePersonalInfo: React.FC<ProfilePersonalInfoProps> = ({ 
  profileData, 
  updateProfile, 
  isLoading 
}) => {
  const [currentUser, setCurrentUser] = React.useState<any>(null);

  React.useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
    };
    fetchUser();
  }, []);
  
  // Apply PII filtering based on user role
  const filteredProfileData = React.useMemo(() => {
    if (!profileData || !currentUser) return profileData;
    
    const isSelfAccess = currentUser.id === profileData.id;
    // SECURITY: Use actual role from profileData, not user_metadata
    const userRole = profileData.role || null;
    
    return filterProfilePII(profileData, userRole, isSelfAccess);
  }, [profileData, currentUser]);

  return (
    <Card>
      <CardContent className="p-6">
        <ProfilePersonalForm
          profileData={filteredProfileData}
          updateProfile={updateProfile}
          isLoading={isLoading}
        />
      </CardContent>
    </Card>
  );
};

export default ProfilePersonalInfo;
