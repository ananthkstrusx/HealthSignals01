/**
 * useCaregiverOnboarding — DB interaction hook for caregiver onboarding status and persistence.
 */

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { CaregiverOnboardingData } from './useOrchestrationAgent';

export interface CaregiverOnboardingStatus {
  isOnboarded: boolean;
  data: CaregiverOnboardingData | null;
  loading: boolean;
  error: string | null;
}

export function useCaregiverOnboarding() {
  const [status, setStatus] = useState<CaregiverOnboardingStatus>({
    isOnboarded: false,
    data: null,
    loading: false,
    error: null,
  });

  const checkOnboardingStatus = useCallback(async (userId: string) => {
    setStatus(s => ({ ...s, loading: true, error: null }));
    try {
      const { data, error } = await supabase
        .from('caregiver_onboarding')
        .select('*')
        .eq('user_id', userId)
        .eq('onboarding_status', 'complete')
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setStatus({
          isOnboarded: true,
          data: {
            fullName: data.full_name,
            country: data.country ?? undefined,
            region: data.region ?? undefined,
            relationshipToPatient: data.relationship_to_patient,
            facilityId: data.facility_id ?? undefined,
            caregiverFrequency: data.caregiver_frequency ?? undefined,
            careSetting: data.care_setting ?? undefined,
            involvementLevel: data.involvement_level ?? undefined,
            comfortableInstructions: data.comfortable_instructions ?? false,
            comfortablePositioning: data.comfortable_positioning ?? false,
            comfortableStopping: data.comfortable_stopping ?? false,
            safetyAcknowledged: data.safety_acknowledged ?? false,
            consentBoundaryAcknowledged: data.consent_boundary_acknowledged ?? false,
          },
          loading: false,
          error: null,
        });
        return true;
      }

      setStatus({ isOnboarded: false, data: null, loading: false, error: null });
      return false;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to check onboarding status';
      setStatus(s => ({ ...s, loading: false, error: message }));
      return false;
    }
  }, []);

  const saveOnboarding = useCallback(async (userId: string, data: CaregiverOnboardingData) => {
    setStatus(s => ({ ...s, loading: true, error: null }));
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('caregiver_onboarding')
        .upsert({
          user_id: userId,
          full_name: data.fullName,
          country: data.country ?? null,
          region: data.region ?? null,
          relationship_to_patient: data.relationshipToPatient,
          facility_id: data.facilityId ?? null,
          caregiver_frequency: data.caregiverFrequency ?? null,
          care_setting: data.careSetting ?? null,
          involvement_level: data.involvementLevel ?? null,
          comfortable_instructions: data.comfortableInstructions,
          comfortable_positioning: data.comfortablePositioning,
          comfortable_stopping: data.comfortableStopping,
          safety_acknowledged: data.safetyAcknowledged,
          safety_acknowledged_at: data.safetyAcknowledged ? now : null,
          consent_boundary_acknowledged: data.consentBoundaryAcknowledged,
          consent_boundary_acknowledged_at: data.consentBoundaryAcknowledged ? now : null,
          onboarding_status: 'complete',
          onboarding_completed_at: now,
          updated_at: now,
        }, { onConflict: 'user_id' });

      if (error) throw error;

      setStatus({
        isOnboarded: true,
        data,
        loading: false,
        error: null,
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save onboarding';
      setStatus(s => ({ ...s, loading: false, error: message }));
      return false;
    }
  }, []);

  return {
    ...status,
    checkOnboardingStatus,
    saveOnboarding,
  };
}
