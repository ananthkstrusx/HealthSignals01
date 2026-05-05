import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PHIStorageConsent {
  hasConsent: boolean;
  isLoading: boolean;
  showConsentDialog: boolean;
  grantConsent: () => Promise<void>;
  revokeConsent: () => Promise<void>;
  checkConsent: () => Promise<boolean>;
}

export const usePHIStorageConsent = (userId?: string): PHIStorageConsent => {
  const [hasConsent, setHasConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showConsentDialog, setShowConsentDialog] = useState(false);
  const { toast } = useToast();

  // Check if user has granted PHI storage consent
  const checkConsent = async (): Promise<boolean> => {
    if (!userId) {
      setIsLoading(false);
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('phi_local_storage_consent, phi_storage_consent_date')
        .eq('id', userId)
        .single();

      if (error) throw error;

      const consent = data?.phi_local_storage_consent || false;
      setHasConsent(consent);
      setIsLoading(false);
      return consent;
    } catch (error) {
      console.error('Error checking PHI storage consent:', error);
      setIsLoading(false);
      return false;
    }
  };

  // Grant PHI storage consent
  const grantConsent = async () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'User not authenticated',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          phi_local_storage_consent: true,
          phi_storage_consent_date: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) throw error;

      setHasConsent(true);
      setShowConsentDialog(false);

      // Log consent grant in audit log
      await supabase.from('security_audit_log').insert({
        user_id: userId,
        action: 'phi_storage_consent_granted',
        resource_type: 'local_storage',
        details: {
          timestamp: new Date().toISOString(),
          consent_type: 'phi_local_storage',
        },
      });

      toast({
        title: 'Consent Granted',
        description: 'Local caching enabled. Your health data will be encrypted and stored for offline access.',
      });
    } catch (error) {
      console.error('Error granting PHI storage consent:', error);
      toast({
        title: 'Error',
        description: 'Failed to save consent preference',
        variant: 'destructive',
      });
    }
  };

  // Revoke PHI storage consent
  const revokeConsent = async () => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          phi_local_storage_consent: false,
        })
        .eq('id', userId);

      if (error) throw error;

      setHasConsent(false);

      // Clear all encrypted local storage
      const { offlineStorage } = await import('@/services/offlineStorageService');
      offlineStorage.clearEncryptedData();

      // Log consent revocation
      await supabase.from('security_audit_log').insert({
        user_id: userId,
        action: 'phi_storage_consent_revoked',
        resource_type: 'local_storage',
        details: {
          timestamp: new Date().toISOString(),
          consent_type: 'phi_local_storage',
        },
      });

      toast({
        title: 'Consent Revoked',
        description: 'Local caching disabled. All cached data has been cleared.',
      });
    } catch (error) {
      console.error('Error revoking PHI storage consent:', error);
      toast({
        title: 'Error',
        description: 'Failed to revoke consent',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    checkConsent();
  }, [userId]);

  return {
    hasConsent,
    isLoading,
    showConsentDialog,
    grantConsent,
    revokeConsent,
    checkConsent,
  };
};
