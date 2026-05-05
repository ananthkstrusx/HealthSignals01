
import { useToast } from '@/components/ui/use-toast';
import { useAvatarUpload } from '../useAvatarUpload';
import { useState } from 'react';
import { adaptSupabaseUser } from '@/types/user';
import { supabase } from '@/integrations/supabase/client';

export function useProfileAvatarUpdate() {
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const { uploadAvatar } = useAvatarUpload();

  const updateProfileAvatar = async (user: any, avatarFile: File | null) => {
    if (!user || !avatarFile) {
      console.log("No user or avatar file provided");
      return null;
    }
    
    try {
      setIsUploading(true);
      console.log("Starting avatar upload for user:", user.id);
      
      // Use the adapter function to convert Supabase User to our custom User type
      const adaptedUser = adaptSupabaseUser(user);
      
      // Upload avatar and wait for completion
      console.log("Starting avatar upload...");
      const avatarUrl = await uploadAvatar(adaptedUser, avatarFile);
      
      if (!avatarUrl) {
        console.error("Avatar upload failed - no URL returned");
        toast({
          title: "Upload Error",
          description: "Failed to upload avatar - no URL returned",
          variant: "destructive"
        });
        return null;
      }

      console.log("Avatar uploaded successfully, URL:", avatarUrl);
      
      // Update the profiles table with the new avatar URL
      console.log("Updating profiles table with avatar URL...");
      const { data: updatedProfile, error: updateError } = await supabase
        .from('profiles')
        .update({ 
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id)
        .select('avatar_url, first_name, last_name')
        .single();

      if (updateError) {
        console.error("Error updating profile with avatar URL:", updateError);
        throw updateError;
      }

      console.log("Profile successfully updated. Updated profile:", updatedProfile);
      
      toast({
        title: "Success", 
        description: "Avatar uploaded and saved successfully"
      });
      
      return avatarUrl;
    } catch (error: any) {
      console.error("Error in updateProfileAvatar:", error);
      toast({
        title: "Upload Error",
        description: `Failed to upload avatar: ${error.message}`,
        variant: "destructive"
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  return {
    updateProfileAvatar,
    isUploading
  };
}
