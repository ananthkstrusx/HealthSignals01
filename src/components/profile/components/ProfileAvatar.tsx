
import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Camera, Upload } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';

interface ProfileAvatarProps {
  firstName: string;
  middleName?: string;
  lastName: string;
  avatarUrl?: string;
  disabled?: boolean;
  onAvatarFileChange: (file: File | null) => void;
}

const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  firstName,
  middleName,
  lastName,
  avatarUrl,
  disabled,
  onAvatarFileChange
}) => {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);

  const getInitials = () => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'U';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Check file type
      if (!file.type.match(/image\/(jpeg|png|jpg|gif|webp)/)) {
        toast({
          title: "Invalid file type",
          description: "Please upload a PNG, JPEG, GIF, or WebP image",
          variant: "destructive"
        });
        return;
      }
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Maximum file size is 5MB",
          variant: "destructive"
        });
        return;
      }

      setSelectedFile(file);
      onAvatarFileChange(file);
      
      // Create preview URL
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      
      console.log("File selected:", file.name);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(undefined);
    onAvatarFileChange(null);
    
    // Clear the input
    const input = document.getElementById('avatar-upload') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  };

  const displayUrl = previewUrl || avatarUrl;

  return (
    <div className="flex flex-col items-center space-y-4 mb-6">
      <div className="relative">
        <Avatar className="h-24 w-24 border-2 border-united-navy">
          {displayUrl ? (
            <AvatarImage src={displayUrl} alt="Profile Photo" />
          ) : (
            <AvatarFallback className="text-xl font-semibold bg-united-navy/10">
              {getInitials()}
            </AvatarFallback>
          )}
        </Avatar>
        
        <Label 
          htmlFor="avatar-upload" 
          className="absolute bottom-0 right-0 bg-united-navy text-white p-2 rounded-full cursor-pointer hover:bg-united-navy/90 transition-colors"
        >
          <Camera size={16} />
        </Label>
        
        <Input 
          id="avatar-upload" 
          type="file" 
          accept="image/png, image/jpeg, image/jpg, image/gif, image/webp" 
          className="hidden" 
          onChange={handleFileChange}
          disabled={disabled}
        />
      </div>
      
      {selectedFile && (
        <div className="text-center space-y-2">
          <div className="text-sm text-muted-foreground">
            New photo selected: {selectedFile.name}
          </div>
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            onClick={clearSelection}
            disabled={disabled}
          >
            Clear Selection
          </Button>
        </div>
      )}
      
      <div className="text-center">
        <h3 className="font-medium text-lg">
          {firstName} {middleName ? `${middleName} ` : ''}{lastName}
        </h3>
        <div className="flex items-center justify-center gap-2 mt-2">
          <Upload size={14} />
          <span className="text-sm text-muted-foreground">
            Click camera icon to upload avatar
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProfileAvatar;
