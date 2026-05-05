import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';

interface OnboardingData {
  terms_accepted?: boolean;
  terms_accepted_at?: string;
  privacy_consent_accepted?: boolean;
  privacy_consent_accepted_at?: string;
  medical_disclaimer_acknowledged?: boolean;
  medical_disclaimer_acknowledged_at?: string;
  onboarding_completed?: boolean;
  onboarding_completed_at?: string;
  onboarding_version?: string;
}

export const useOnboardingStatus = (userId?: string) => {
  const [isOnboardingComplete, setIsOnboardingComplete] = useState<boolean>(false);
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [loading, setLoading] = useState(true);

  const checkOnboardingComplete = async (uid: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('consent, first_name, last_name, date_of_birth, gender')
        .eq('id', uid)
        .single();

      if (error) throw error;

      const consent = data?.consent as any;
      const onboarding = consent?.onboarding as OnboardingData | undefined;
      const onboardingComplete = onboarding?.onboarding_completed === true;
      
      // Check if required profile fields are filled
      const profileComplete = Boolean(
        data?.first_name?.trim() && 
        data?.last_name?.trim() && 
        data?.date_of_birth && 
        data?.gender
      );
      
      // User must complete both onboarding AND profile
      const isComplete = onboardingComplete && profileComplete;
      
      setOnboardingData(onboarding || null);
      setIsOnboardingComplete(isComplete);
      
      return isComplete;
    } catch (error) {
      secureLog.error('Error checking onboarding status:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const saveOnboardingAcceptance = async (
    uid: string,
    step: 'terms' | 'privacy' | 'medical'
  ): Promise<void> => {
    try {
      // Fetch current consent data
      const { data: currentData, error: fetchError } = await supabase
        .from('profiles')
        .select('consent')
        .eq('id', uid)
        .single();

      if (fetchError) throw fetchError;

      const currentConsent = (currentData?.consent as any) || {};
      const currentOnboarding = (currentConsent.onboarding as OnboardingData) || {};

      // Update onboarding data based on step
      const updates: Partial<OnboardingData> = {};
      const timestamp = new Date().toISOString();

      if (step === 'terms') {
        updates.terms_accepted = true;
        updates.terms_accepted_at = timestamp;
      } else if (step === 'privacy') {
        updates.privacy_consent_accepted = true;
        updates.privacy_consent_accepted_at = timestamp;
      } else if (step === 'medical') {
        updates.medical_disclaimer_acknowledged = true;
        updates.medical_disclaimer_acknowledged_at = timestamp;
        updates.onboarding_completed = true;
        updates.onboarding_completed_at = timestamp;
        updates.onboarding_version = '1.0';
      }

      const updatedConsent = {
        ...currentConsent,
        onboarding: {
          ...(currentOnboarding as any),
          ...updates,
        },
      };

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ consent: updatedConsent as any })
        .eq('id', uid);

      if (updateError) throw updateError;

      // Update local state
      setOnboardingData(updatedConsent.onboarding);
      if (step === 'medical') {
        setIsOnboardingComplete(true);
      }

      secureLog.log(`Onboarding step '${step}' saved successfully`);
    } catch (error) {
      secureLog.error('Error saving onboarding acceptance:', error);
      throw error;
    }
  };

  const getOnboardingHistory = async (uid: string): Promise<OnboardingData | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('consent')
        .eq('id', uid)
        .single();

      if (error) throw error;

      const consent = data?.consent as any;
      return (consent?.onboarding as OnboardingData) || null;
    } catch (error) {
      secureLog.error('Error fetching onboarding history:', error);
      return null;
    }
  };

  useEffect(() => {
    if (userId) {
      checkOnboardingComplete(userId);
    }
  }, [userId]);

  return {
    isOnboardingComplete,
    onboardingData,
    loading,
    checkOnboardingComplete,
    saveOnboardingAcceptance,
    getOnboardingHistory,
  };
};
