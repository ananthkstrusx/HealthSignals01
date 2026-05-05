/**
 * useScanBiometricVerification
 * 
 * Hook to manage biometric verification before SpectraSense scans.
 * Ensures user identity verification and stores preferences in database.
 */

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { DeviceFingerprint } from '@/services/deviceFingerprint';
import { useToast } from '@/hooks/use-toast';

export interface ScanBiometricPreferences {
  id: string;
  user_id: string;
  biometric_enabled: boolean;
  biometric_verified_at: string | null;
  device_fingerprint: string | null;
  verification_method: 'biometric' | 'sms_otp' | 'none';
  skip_count: number;
  last_skip_at: string | null;
  remember_choice: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScanBiometricState {
  isLoading: boolean;
  isVerifying: boolean;
  isVerified: boolean;
  verificationMethod: 'biometric' | 'sms_otp' | 'none';
  showDialog: boolean;
  biometricAvailable: boolean;
  preferences: ScanBiometricPreferences | null;
  shouldAskForVerification: boolean;
}

export interface UseScanBiometricVerificationReturn {
  state: ScanBiometricState;
  requestVerification: () => void;
  verifyBiometric: () => Promise<boolean>;
  skipVerification: (rememberChoice: boolean) => Promise<void>;
  resetVerification: () => void;
  closeDialog: () => void;
  refreshPreferences: () => Promise<void>;
}

export function useScanBiometricVerification(userId?: string): UseScanBiometricVerificationReturn {
  const { toast } = useToast();
  const { 
    capabilities, 
    authenticate, 
    isBiometricEnabled: hasBiometricEnrolled,
    getBiometricTypeName 
  } = useBiometricAuth();
  
  const [state, setState] = useState<ScanBiometricState>({
    isLoading: true,
    isVerifying: false,
    isVerified: false,
    verificationMethod: 'none',
    showDialog: false,
    biometricAvailable: false,
    preferences: null,
    shouldAskForVerification: true,
  });

  // Load user's scan biometric preferences
  const loadPreferences = useCallback(async () => {
    if (!userId) {
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      const deviceFingerprint = await DeviceFingerprint.getOrCreate();
      
      const { data, error } = await supabase
        .from('scan_biometric_preferences')
        .select('*')
        .eq('user_id', userId)
        .eq('device_fingerprint', deviceFingerprint)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('[ScanBiometric] Error loading preferences:', error);
      }

      const preferences = data as ScanBiometricPreferences | null;
      
      // Determine if we should ask for verification
      const shouldAsk = !preferences?.remember_choice || 
                        (preferences?.biometric_enabled && !state.isVerified);

      setState(prev => ({
        ...prev,
        isLoading: false,
        preferences,
        biometricAvailable: capabilities.isAvailable && hasBiometricEnrolled,
        shouldAskForVerification: shouldAsk,
        // If user previously chose to skip and remember, don't require verification
        isVerified: preferences?.remember_choice && !preferences?.biometric_enabled,
      }));
    } catch (error) {
      console.error('[ScanBiometric] Error loading preferences:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [userId, capabilities.isAvailable, hasBiometricEnrolled, state.isVerified]);

  // Refresh preferences
  const refreshPreferences = useCallback(async () => {
    await loadPreferences();
  }, [loadPreferences]);

  // Load preferences on mount
  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  // Update biometric availability when capabilities change
  useEffect(() => {
    setState(prev => ({
      ...prev,
      biometricAvailable: capabilities.isAvailable && hasBiometricEnrolled,
    }));
  }, [capabilities.isAvailable, hasBiometricEnrolled]);

  // Request verification (opens dialog)
  const requestVerification = useCallback(() => {
    setState(prev => ({ ...prev, showDialog: true }));
  }, []);

  // Close dialog
  const closeDialog = useCallback(() => {
    setState(prev => ({ ...prev, showDialog: false }));
  }, []);

  // Verify using biometric
  const verifyBiometric = useCallback(async (): Promise<boolean> => {
    if (!userId) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return false;
    }

    setState(prev => ({ ...prev, isVerifying: true }));

    try {
      const biometricName = getBiometricTypeName();
      const success = await authenticate(`Verify identity for SpectraSense scan using ${biometricName}`);

      if (success) {
        const deviceFingerprint = await DeviceFingerprint.getOrCreate();
        const now = new Date().toISOString();

        // Upsert preferences with verification status
        const { error } = await supabase
          .from('scan_biometric_preferences')
          .upsert({
            user_id: userId,
            device_fingerprint: deviceFingerprint,
            biometric_enabled: true,
            biometric_verified_at: now,
            verification_method: 'biometric',
            remember_choice: false,
            updated_at: now,
          }, {
            onConflict: 'user_id,device_fingerprint',
          });

        if (error) {
          console.error('[ScanBiometric] Error saving verification:', error);
        }

        setState(prev => ({
          ...prev,
          isVerifying: false,
          isVerified: true,
          verificationMethod: 'biometric',
          showDialog: false,
        }));

        toast({
          title: "Identity Verified",
          description: `Successfully verified using ${biometricName}`,
        });

        return true;
      } else {
        setState(prev => ({ ...prev, isVerifying: false }));
        toast({
          title: "Verification Failed",
          description: "Biometric verification was not successful. Please try again.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error('[ScanBiometric] Verification error:', error);
      setState(prev => ({ ...prev, isVerifying: false }));
      toast({
        title: "Verification Error",
        description: "An error occurred during verification. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [userId, authenticate, getBiometricTypeName, toast]);

  // Skip verification
  const skipVerification = useCallback(async (rememberChoice: boolean) => {
    if (!userId) return;

    try {
      const deviceFingerprint = await DeviceFingerprint.getOrCreate();
      const now = new Date().toISOString();
      const currentSkipCount = state.preferences?.skip_count || 0;

      // Upsert preferences with skip status
      const { error } = await supabase
        .from('scan_biometric_preferences')
        .upsert({
          user_id: userId,
          device_fingerprint: deviceFingerprint,
          biometric_enabled: false,
          verification_method: 'none',
          skip_count: currentSkipCount + 1,
          last_skip_at: now,
          remember_choice: rememberChoice,
          updated_at: now,
        }, {
          onConflict: 'user_id,device_fingerprint',
        });

      if (error) {
        console.error('[ScanBiometric] Error saving skip preference:', error);
      }

      setState(prev => ({
        ...prev,
        isVerified: true, // Allow scan to proceed
        verificationMethod: 'none',
        showDialog: false,
        shouldAskForVerification: !rememberChoice,
      }));

      if (rememberChoice) {
        toast({
          title: "Preference Saved",
          description: "You won't be asked for biometric verification on this device.",
        });
      }
    } catch (error) {
      console.error('[ScanBiometric] Error skipping verification:', error);
    }
  }, [userId, state.preferences?.skip_count, toast]);

  // Reset verification (for new scan session)
  const resetVerification = useCallback(() => {
    setState(prev => ({
      ...prev,
      isVerified: false,
      verificationMethod: 'none',
    }));
  }, []);

  return {
    state,
    requestVerification,
    verifyBiometric,
    skipVerification,
    resetVerification,
    closeDialog,
    refreshPreferences,
  };
}
