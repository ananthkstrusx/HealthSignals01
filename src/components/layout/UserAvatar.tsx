
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';

export const UserAvatar = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profileData } = useProfile();
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Update avatar URL when profile data changes
    if (profileData?.avatar_url) {
      console.log("Setting avatar URL from profile data:", profileData.avatar_url);
      setAvatarUrl(profileData.avatar_url);
    } else {
      console.log("No avatar URL found in profile data");
      setAvatarUrl(undefined);
    }
  }, [profileData]);

  // Get initials from profile or user data
  const getInitials = () => {
    if (profileData?.first_name || profileData?.last_name) {
      return `${(profileData.first_name?.[0] || '')}${(profileData.last_name?.[0] || '')}`.toUpperCase();
    }
    return user?.email?.[0]?.toUpperCase() || '?';
  };

  const handleClick = () => {
    navigate('/settings/profile');
  };

  return (
    <div className="cursor-pointer" onClick={handleClick}>
      <Avatar className="h-10 w-10 border-2 border-primary-100 hover:border-primary-200 transition-colors">
        {avatarUrl ? (
          <AvatarImage 
            src={avatarUrl} 
            alt="Profile" 
            className="object-cover"
            onError={() => {
              console.log("Avatar image failed to load:", avatarUrl);
              setAvatarUrl(undefined);
            }}
          />
        ) : (
          <AvatarFallback className="bg-primary-50 text-primary-700 font-medium">
            {getInitials()}
          </AvatarFallback>
        )}
      </Avatar>
    </div>
  );
};
