import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface AvatarProfile {
  avatar_id: string;
  user_type: 'physician' | 'patient';
  display_name: string;
  canonical_portrait_url: string;
  face_profile_id: string;
  voice_profile_id: string;
  status: string;
  enrollment_date: string;
}

export interface BiomarkerSession {
  session_id: string;
  summary_text: string;
  display_text: string;
  action_items: string[];
  urgency_flag: 'low' | 'medium' | 'high' | 'critical';
  speech_style: {
    tone: string;
    speed: string;
    pitch: string;
  };
  avatar_expression: string;
  audio_url?: string;
  video_url?: string;
}

export const useForecuraAvatar = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [avatarProfile, setAvatarProfile] = useState<AvatarProfile | null>(null);
  const [currentSession, setCurrentSession] = useState<BiomarkerSession | null>(null);

  // Enroll new avatar
  const enrollAvatar = useCallback(async (
    videoFile: File,
    userType: 'physician' | 'patient',
    displayName: string,
    consentSigned: boolean
  ): Promise<AvatarProfile | null> => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('video_file', videoFile);
      formData.append('user_type', userType);
      formData.append('display_name', displayName);
      formData.append('consent_signed', String(consentSigned));

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/avatar-enroll`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Enrollment failed');
      }

      const result = await response.json();
      
      // Fetch full profile
      const { data: profile } = await supabase
        .from('avatar_profiles')
        .select('*')
        .eq('avatar_id', result.avatar_id)
        .single();

      if (profile) {
        setAvatarProfile(profile as AvatarProfile);
        toast.success('Avatar enrolled successfully!');
        return profile as AvatarProfile;
      }

      return null;
    } catch (error) {
      console.error('Enrollment error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to enroll avatar');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load user's avatar profile
  const loadAvatarProfile = useCallback(async () => {
    try {
      const { data: profiles } = await supabase
        .from('avatar_profiles')
        .select('*')
        .eq('status', 'enrolled')
        .order('created_at', { ascending: false })
        .limit(1);

      if (profiles && profiles.length > 0) {
        setAvatarProfile(profiles[0] as AvatarProfile);
        return profiles[0] as AvatarProfile;
      }
      return null;
    } catch (error) {
      console.error('Error loading avatar profile:', error);
      return null;
    }
  }, []);

  // Generate biomarker summary
  const generateBiomarkerSummary = useCallback(async (
    biomarkerReadingId: string,
    avatarId: string
  ): Promise<BiomarkerSession | null> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('avatar-biomarker-summary', {
        body: {
          biomarker_reading_id: biomarkerReadingId,
          avatar_id: avatarId,
          language: 'en-US',
        },
      });

      if (error) throw error;

      setCurrentSession(data as BiomarkerSession);
      return data as BiomarkerSession;
    } catch (error) {
      console.error('Summary generation error:', error);
      toast.error('Failed to generate biomarker summary');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Generate TTS for session
  const generateSpeech = useCallback(async (
    text: string,
    voiceTone: string = 'warm'
  ): Promise<string | null> => {
    try {
      const { data, error } = await supabase.functions.invoke('generate-avatar-speech', {
        body: { text, voiceTone },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return data?.audioUrl || null;
    } catch (error) {
      console.error('TTS error:', error);
      return null;
    }
  }, []);

  // Update avatar profile
  const updateAvatarProfile = useCallback(async (
    avatarId: string,
    updates: Partial<AvatarProfile>
  ) => {
    try {
      const { error } = await supabase
        .from('avatar_profiles')
        .update(updates)
        .eq('avatar_id', avatarId);

      if (error) throw error;

      await loadAvatarProfile();
      toast.success('Avatar updated successfully');
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Failed to update avatar');
    }
  }, [loadAvatarProfile]);

  return {
    isLoading,
    avatarProfile,
    currentSession,
    enrollAvatar,
    loadAvatarProfile,
    generateBiomarkerSummary,
    generateSpeech,
    updateAvatarProfile,
  };
};
