
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@/types/user';
import { useToast } from '@/components/ui/use-toast';

export const useAvatarUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const uploadAvatar = async (user: User, file: File): Promise<string | undefined> => {
    if (!user.id) {
      console.error("No user ID available for upload");
      toast({
        title: "Error",
        description: "User identification not available. Please try again.",
        variant: "destructive"
      });
      return undefined;
    }
    
    try {
      setIsUploading(true);
      console.log("Starting avatar upload for user:", user.id);
      
      // Validate file type
      if (!file.type.match(/image\/(jpeg|png|jpg|gif|webp)/)) {
        toast({
          title: "Invalid file type",
          description: "Please upload a PNG, JPEG, GIF, or WebP image",
          variant: "destructive"
        });
        return undefined;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Maximum file size is 5MB",
          variant: "destructive"
        });
        return undefined;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar-${Date.now()}.${fileExt}`;

      console.log("Uploading file to path:", fileName);

      // Delete existing avatar if it exists
      try {
        const { data: existingFiles } = await supabase.storage
          .from('user-avatars')
          .list(`${user.id}`, {
            limit: 100,
            search: 'avatar-'
          });

        if (existingFiles && existingFiles.length > 0) {
          const filesToDelete = existingFiles.map(file => `${user.id}/${file.name}`);
          console.log("Deleting existing avatar files:", filesToDelete);
          const { error: deleteError } = await supabase.storage
            .from('user-avatars')
            .remove(filesToDelete);
          
          if (deleteError) {
            console.warn("Warning: Could not delete existing files:", deleteError);
          } else {
            console.log("Successfully deleted existing avatar files");
          }
        }
      } catch (deleteError) {
        console.warn("Warning: Error checking/deleting existing files:", deleteError);
        // Continue with upload even if delete fails
      }

      // Upload the new file
      console.log("Uploading new file...");
      const { error: uploadError, data } = await supabase.storage
        .from('user-avatars')
        .upload(fileName, file, {
          contentType: file.type,
          upsert: true
        });

      if (uploadError) {
        console.error("Error uploading avatar:", uploadError);
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      console.log("Upload successful, data:", data);

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(fileName);

      console.log("Generated public URL:", urlData.publicUrl);
      
      if (!urlData.publicUrl) {
        throw new Error("Failed to generate public URL for uploaded image");
      }

      // Verify the upload by checking if the file exists
      const { data: verifyData, error: verifyError } = await supabase.storage
        .from('user-avatars')
        .list(`${user.id}`, {
          search: fileName.split('/')[1]
        });

      if (verifyError || !verifyData || verifyData.length === 0) {
        console.error("Upload verification failed:", verifyError);
        throw new Error("Upload verification failed - file not found after upload");
      }

      console.log("Upload verified successfully");

      toast({
        title: "Success",
        description: "Avatar uploaded successfully",
      });

      return urlData.publicUrl;
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "Unknown error occurred during upload",
        variant: "destructive"
      });
      return undefined;
    } finally {
      setIsUploading(false);
    }
  };

  return { uploadAvatar, isUploading };
};
