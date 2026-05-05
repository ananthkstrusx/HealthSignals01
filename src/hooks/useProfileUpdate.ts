
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useProfileAvatarUpdate } from './profile/useProfileAvatarUpdate';
import { useSectionDataUpdate } from './profile/useSectionDataUpdate';
import { secureLog } from '@/utils/secureLogger';

export const useProfileUpdate = (profileData: any, setProfileData: (data: any) => void) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const { updateProfileAvatar, isUploading } = useProfileAvatarUpdate();
  const {
    preparePersonalData,
    prepareClinicalData,
    prepareContactData,
    prepareInsuranceData,
    preparePreferencesData,
    prepareAccessData,
    prepareIntegrationsData,
    submitProfileUpdate
  } = useSectionDataUpdate();

  const updateProfileData = async (sectionKey: string, newData: any) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to update your profile",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setIsUpdating(true);
      secureLog.log(`Updating profile section: ${sectionKey} (${Object.keys(newData).length} fields)`);
      
      // Handle avatar file upload if provided
      let avatarUrl = null;
      if (newData.avatarFile) {
        secureLog.log("Avatar file detected, starting upload...");
        avatarUrl = await updateProfileAvatar(user, newData.avatarFile);
        secureLog.log("Avatar upload completed:", avatarUrl ? 'success' : 'failed');
        
        if (!avatarUrl) {
          // Avatar upload failed, don't proceed with other updates
          return;
        }
        
        // Remove the file from the data we'll send to the database
        delete newData.avatarFile;
        
        // Update local state immediately with new avatar URL
        setProfileData((prev: any) => ({
          ...prev,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString()
        }));
        
        toast({
          title: "Success",
          description: "Avatar updated successfully",
        });
        return; // Exit early since avatar update is complete
      }
      
      // Create the update object based on the section being updated
      let updateData: any;
      
      // Structure the data according to which section is being updated
      switch (sectionKey) {
        case 'personal':
          updateData = preparePersonalData(profileData, newData, avatarUrl);
          break;
        
        case 'clinical':
          updateData = prepareClinicalData(profileData, newData);
          break;
        
        case 'contact':
          updateData = prepareContactData(newData);
          break;
        
        case 'insurance':
          updateData = prepareInsuranceData(profileData, newData);
          break;
        
        case 'preferences':
          updateData = preparePreferencesData(profileData, newData);
          break;
        
        case 'access':
          updateData = prepareAccessData(profileData, newData);
          break;
        
        case 'integrations':
          updateData = prepareIntegrationsData(profileData, newData);
          break;
        
        default:
          // For any other sections, just use the data as is
          updateData = { 
            ...newData, 
            updated_at: new Date().toISOString() 
          };
          
          // Make sure to preserve avatar URL for non-personal sections
          if (avatarUrl) {
            updateData.avatar_url = avatarUrl;
          }
      }
      
      secureLog.log(`Sending profile update for section: ${sectionKey} (${Object.keys(updateData).length} fields)`);
      
      // Update the profile data in Supabase
      await submitProfileUpdate(user.id, updateData);
      
      // Update the local state with the new data
      setProfileData((prev: any) => {
        const updated = {
          ...prev,
          ...updateData
        };
        secureLog.log("Local profile state updated successfully");
        return updated;
      });
      
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: `Failed to update profile: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return { updateProfileData, isUpdating, isUploading };
};
