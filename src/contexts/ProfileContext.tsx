
import React, { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { useProfileFetch } from '@/hooks/useProfileFetch';
import { useProfileUpdate } from '@/hooks/useProfileUpdate';
import { secureLog } from '@/utils/secureLogger';

// Define a more specific type for profile data
interface ProfileData {
  id?: string;
  first_name?: string;
  middle_name?: string; // String field, not JSON
  last_name?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  blood_type?: string;
  avatar_url?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  permanent_address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  clinical?: any;
  insurance?: any;
  preferences?: {
    personal?: {
      marital_status?: string; // This is correctly in preferences.personal
    };
    // Other preference fields
  };
  consent?: any;
  integrations?: any;
  [key: string]: any; // Allow for additional fields
}

interface ProfileContextType {
  profileData: ProfileData | null;
  isLoading: boolean;
  updateProfileData: (sectionKey: string, newData: any) => Promise<void>;
  refreshProfile: () => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};

interface ProfileProviderProps {
  children: ReactNode;
}

export const ProfileProvider: React.FC<ProfileProviderProps> = ({ children }) => {
  const [forceRefresh, setForceRefresh] = useState(0);
  const { profileData, setProfileData, isLoading, user, fetchProfileData } = useProfileFetch(forceRefresh);
  const { updateProfileData: update, isUpdating, isUploading } = useProfileUpdate(profileData, setProfileData);

  const refreshProfile = () => {
    secureLog.log("Refreshing profile data");
    setForceRefresh(prev => prev + 1);
  };

  // This is the function that will be passed down through the context
  const updateProfileData = async (sectionKey: string, newData: any) => {
    secureLog.log(`ProfileContext: Updating section`, { sectionKey });
    await update(sectionKey, newData);
    
    // For avatar updates, refresh the profile to get the latest data
    if (newData.avatarFile || sectionKey === 'personal') {
      secureLog.log("Refreshing profile after avatar/personal update");
      setTimeout(() => {
        refreshProfile();
      }, 1000); // Small delay to ensure database has been updated
    }
  };

  return (
    <ProfileContext.Provider 
      value={{ 
        profileData, 
        isLoading: isLoading || isUpdating || isUploading, 
        updateProfileData,
        refreshProfile
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};
