
import { useState } from 'react';
import { useProfileFetch } from './useProfileFetch';
import { useProfileUpdate } from './useProfileUpdate';

export const useProfileData = () => {
  // Use the extracted hooks for fetching profile data
  const { profileData, setProfileData, isLoading, user } = useProfileFetch();
  
  // Use the extracted hook for updating profile data
  const { updateProfileData, isUpdating, isUploading } = useProfileUpdate(profileData, setProfileData);

  return {
    profileData,
    isLoading: isLoading || isUpdating || isUploading,
    updateProfileData,
  };
};
