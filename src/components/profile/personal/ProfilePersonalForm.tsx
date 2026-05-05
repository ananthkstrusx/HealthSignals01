
import React, { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import ProfileAvatar from '../components/ProfileAvatar';
import PersonalInfoFields from '../components/PersonalInfoFields';
import FaithMultiSelect from '../components/FaithMultiSelect';
import SaveButton from '../components/SaveButton';
import { useNationalitiesData } from '@/hooks/personal/useNationalitiesData';

interface ProfilePersonalFormProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfilePersonalForm: React.FC<ProfilePersonalFormProps> = ({ 
  profileData, 
  updateProfile, 
  isLoading 
}) => {
  const { toast } = useToast();
  const { commonNationalities } = useNationalitiesData();
  const [submitting, setSubmitting] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [localAvatarPreview, setLocalAvatarPreview] = useState<string | undefined>(undefined);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    middle_name: '',
    date_of_birth: '',
    gender: '',
    nationality: '',
    blood_type: '',
    marital_status: '',
    custom_nationality: '',
    avatar_url: '',
    faith: [] as string[]
  });
  const [showCustomNationality, setShowCustomNationality] = useState(false);
  
  useEffect(() => {
    if (profileData) {
      // Check if nationality is in common nationalities list
      const nationalityInList = commonNationalities.includes(profileData.nationality);
      
      setFormData({
        first_name: profileData.first_name || '',
        last_name: profileData.last_name || '',
        middle_name: profileData.middle_name || '', 
        date_of_birth: profileData.date_of_birth || '',
        gender: profileData.gender || '',
        nationality: nationalityInList ? profileData.nationality : 'other',
        blood_type: profileData.blood_type || '',
        marital_status: profileData.preferences?.personal?.marital_status || '',
        custom_nationality: !nationalityInList && profileData.nationality ? profileData.nationality : '',
        avatar_url: profileData.avatar_url || '',
        faith: profileData.faith || []
      });
      
      // Clear local preview when profile data changes (avatar has been updated)
      setLocalAvatarPreview(undefined);
      setShowCustomNationality(!nationalityInList && profileData.nationality !== '');
    }
  }, [profileData, commonNationalities]);

  // Clear local preview when profileData.avatar_url changes (indicates successful upload)
  useEffect(() => {
    if (profileData?.avatar_url && localAvatarPreview) {
      console.log("Avatar URL updated in profile data, clearing local preview");
      setLocalAvatarPreview(undefined);
      setAvatarFile(null);
    }
  }, [profileData?.avatar_url]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // If selecting "Other" for nationality, show custom input field
    if (name === 'nationality' && value === 'other') {
      setShowCustomNationality(true);
    } else if (name === 'nationality') {
      setShowCustomNationality(false);
    }
  };

  const handleAvatarFileChange = (file: File | null) => {
    setAvatarFile(file);
    
    // Create local preview URL if a file was selected
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setLocalAvatarPreview(objectUrl);
    } else {
      setLocalAvatarPreview(undefined);
    }
  };

  // Calculate age based on DOB
  const calculateAge = (dob: string) => {
    if (!dob) return '';
    
    const birthDate = new Date(dob);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age.toString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      // Handle avatar upload separately first if there's a file
      if (avatarFile) {
        console.log("Submitting avatar file for upload");
        await updateProfile({ avatarFile });
        // Don't clear avatarFile here, let the useEffect handle it when profileData updates
        return; // Exit early for avatar uploads
      }

      // Prepare regular form data to update
      const updateData: any = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        middle_name: formData.middle_name,
        date_of_birth: formData.date_of_birth,
        gender: formData.gender,
        blood_type: formData.blood_type,
        nationality: formData.nationality === 'other' ? formData.custom_nationality : formData.nationality,
        marital_status: formData.marital_status,
        faith: formData.faith
      };
      
      // Update profile data (non-avatar)
      await updateProfile(updateData);
      
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Determine which avatar URL to use (local preview or from database)
  const displayAvatarUrl = localAvatarPreview || formData.avatar_url;

  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        <ProfileAvatar 
          firstName={formData.first_name}
          middleName={formData.middle_name}
          lastName={formData.last_name}
          avatarUrl={displayAvatarUrl}
          disabled={isLoading || submitting}
          onAvatarFileChange={handleAvatarFileChange}
        />
        
        <PersonalInfoFields 
          formData={formData}
          showCustomNationality={showCustomNationality}
          handleChange={handleChange}
          handleSelectChange={handleSelectChange}
          calculateAge={calculateAge}
          commonNationalities={commonNationalities}
          isLoading={isLoading}
          submitting={submitting}
        />
        
        <FaithMultiSelect
          selectedFaiths={formData.faith}
          onChange={(faiths) => setFormData(prev => ({ ...prev, faith: faiths }))}
          disabled={isLoading || submitting}
        />
        
        <SaveButton 
          isSubmitting={submitting}
          isUploading={false}
          disabled={isLoading}
        />
      </form>
    </div>
  );
};

export default ProfilePersonalForm;
