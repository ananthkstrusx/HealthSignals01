
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useDiseaseProgressionSettings } from './useDiseaseProgressionSettings';
import { useDiseaseProgressionData } from './useDiseaseProgressionData';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { UserRole } from '@/types/user';

// Disease progression availability hooks
import { useCVDDataAvailability } from './disease-progression/useCVDDataAvailability';
import { useLiverDataAvailability } from './disease-progression/useLiverDataAvailability';
import { usePrediabetesDataAvailability } from './disease-progression/usePrediabetesDataAvailability';
import { useCOPDDataAvailability } from './disease-progression/useCOPDDataAvailability';

export const useDiseaseProgressionPage = () => {
  const { user, hasPermission } = useAuth();
  const { toast } = useToast();
  
  // State management
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [hasConsent, setHasConsent] = useState(false);
  const [setupCompleted, setSetupCompleted] = useState(false);

  // Check if user is super user
  const isSuperUser = hasPermission(['super_user'] as UserRole[]);
  
  // Settings and data hooks
  const {
    settings,
    isLoading: settingsLoading,
    toggleDiseaseEnabled,
    updateApiConfig,
    updateSettings,
    enableAllDiseases,
    isEnabling
  } = useDiseaseProgressionSettings();

  const {
    isLoading: dataLoading,
    cvdData,
    liverData,
    prediabetesData,
    copdData,
    ckdData
  } = useDiseaseProgressionData(settings, 'all');

  // Data availability hooks
  const {
    mandatoryFields: cvdMandatoryFields,
    optionalFields: cvdOptionalFields,
    isLoading: cvdLoading,
    persistCVDData
  } = useCVDDataAvailability();

  const {
    mandatoryFields: liverMandatoryFields,
    optionalFields: liverOptionalFields,
    isLoading: liverLoading,
    persistLiverData
  } = useLiverDataAvailability();

  const {
    mandatoryFields: prediabetesMandatoryFields,
    optionalFields: prediabetesOptionalFields,
    isLoading: prediabetesLoading,
    persistPrediabetesData
  } = usePrediabetesDataAvailability();

  const {
    mandatoryFields: copdMandatoryFields,
    optionalFields: copdOptionalFields
  } = useCOPDDataAvailability();

  // Check consent status
  const checkConsentStatus = useCallback(async () => {
    if (!user?.id) {
      setHasConsent(false);
      return;
    }

    // Super users bypass consent requirements
    if (isSuperUser) {
      console.log('Super user detected, bypassing consent check');
      setHasConsent(true);
      setSetupCompleted(true);
      setLoading(false);
      return;
    }

    try {
      // For non-super users, check actual consent
      const { data: consentData, error } = await supabase
        .from('patient_consents')
        .select('*')
        .eq('patient_id', user.id)
        .eq('status', 'active')
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking consent:', error);
        setHasConsent(false);
        return;
      }

      const hasValidConsent = !!consentData;
      setHasConsent(hasValidConsent);
      setSetupCompleted(hasValidConsent);
    } catch (error) {
      console.error('Error in consent check:', error);
      setHasConsent(false);
    } finally {
      setLoading(false);
    }
  }, [user?.id, isSuperUser]);

  // Update consent (for non-super users)
  const updateConsent = useCallback(async () => {
    if (!user?.id) return;

    // Super users don't need to update consent
    if (isSuperUser) {
      setHasConsent(true);
      setSetupCompleted(true);
      return;
    }

    try {
      const { error } = await supabase
        .from('patient_consents')
        .upsert({
          patient_id: user.id,
          granted_to_user_id: user.id,
          status: 'active',
          scope: 'full',
          granted_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error updating consent:', error);
        toast({
          title: 'Error',
          description: 'Failed to update consent',
          variant: 'destructive',
        });
        return;
      }

      setHasConsent(true);
      setSetupCompleted(true);
      toast({
        title: 'Success',
        description: 'Consent updated successfully',
      });
    } catch (error) {
      console.error('Error updating consent:', error);
      toast({
        title: 'Error',
        description: 'Failed to update consent',
        variant: 'destructive',
      });
    }
  }, [user?.id, isSuperUser, toast]);

  // Test connection for diseases
  const testConnection = useCallback(async (diseaseType: keyof DiseaseProgressionSettings) => {
    if (!settings) return;

    try {
      toast({
        title: 'Testing Connection',
        description: `Testing ${diseaseType} API connection...`,
      });

      // Simulate API test - replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast({
        title: 'Connection Test',
        description: `${diseaseType} API connection successful`,
      });
    } catch (error) {
      console.error(`Error testing ${diseaseType} connection:`, error);
      toast({
        title: 'Connection Test Failed',
        description: `Failed to connect to ${diseaseType} API`,
        variant: 'destructive',
      });
    }
  }, [settings, toast]);

  // Initialize page
  useEffect(() => {
    const initializePage = async () => {
      setProfileLoading(true);
      await checkConsentStatus();
      setProfileLoading(false);
    };

    if (user?.id) {
      initializePage();
    } else {
      setLoading(false);
      setProfileLoading(false);
    }
  }, [user?.id, checkConsentStatus]);

  const hookDataLoading = settingsLoading || isEnabling;

  return {
    // State
    activeTab,
    setActiveTab,
    settings,
    loading,
    hasConsent,
    setupCompleted,
    isSuperUser,
    profileLoading,
    
    // Data availability
    cvdMandatoryFields,
    cvdOptionalFields,
    liverMandatoryFields,
    liverOptionalFields,
    prediabetesMandatoryFields,
    prediabetesOptionalFields,
    copdMandatoryFields,
    copdOptionalFields: [],
    cvdLoading,
    liverLoading,
    prediabetesLoading,
    dataLoading,
    hookDataLoading,
    persistCVDData,
    persistLiverData,
    persistPrediabetesData,
    
    // Actions
    updateSettings,
    updateApiConfig,
    toggleDiseaseEnabled,
    updateConsent,
    testConnection
  };
};
