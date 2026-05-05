
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

interface ConsentStatus {
  hasConsent: boolean;
  scope: string | null;
  loading: boolean;
}

export const useRBAC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [userOrganization, setUserOrganization] = useState<string | null>(null);
  const [organizationLoading, setOrganizationLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUserOrganization();
    }
  }, [user]);

  const fetchUserOrganization = async () => {
    try {
      setOrganizationLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      
      setUserOrganization(data?.organization_id || null);
    } catch (error) {
      console.error('Error fetching user organization:', error);
    } finally {
      setOrganizationLoading(false);
    }
  };

  const joinOrganization = async (accessCode: string) => {
    try {
      // Using a direct query instead of RPC function since the RPC function doesn't exist in schema
      const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .select('id')
        .eq('access_code', accessCode)
        .single();

      if (orgError || !orgData) {
        toast({
          title: 'Error',
          description: 'Invalid access code.',
          variant: 'destructive'
        });
        return false;
      }

      // Update the user's organization
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ organization_id: orgData.id })
        .eq('id', user?.id);

      if (updateError) throw updateError;
      
      setUserOrganization(orgData.id);
      toast({
        title: 'Organization joined',
        description: 'You have successfully joined the organization.'
      });
      return true;
      
    } catch (error: any) {
      toast({
        title: 'Error joining organization',
        description: error.message,
        variant: 'destructive'
      });
      return false;
    }
  };

  const checkConsent = async (patientId: string, dataType: string): Promise<ConsentStatus> => {
    if (!user) {
      return { hasConsent: false, scope: null, loading: false };
    }
    
    try {
      const { data, error } = await supabase.rpc('is_consent_valid', {
        p_patient_id: patientId,
        p_user_id: user.id,
        p_data_type: dataType
      });

      if (error) throw error;
      
      // Log access if consent is valid
      if (data) {
        await logDataAccess(patientId, dataType);
      }
      
      return { 
        hasConsent: !!data, 
        scope: data ? dataType : null,
        loading: false 
      };
    } catch (error) {
      console.error('Error checking consent:', error);
      return { hasConsent: false, scope: null, loading: false };
    }
  };

  const logDataAccess = async (patientId: string, dataType: string, details: any = {}) => {
    if (!user) return;
    
    try {
      await supabase.rpc('log_data_access', {
        p_patient_id: patientId,
        p_user_id: user.id,
        p_data_type: dataType,
        p_details: details
      });
    } catch (error) {
      console.error('Error logging data access:', error);
    }
  };

  return {
    userOrganization,
    organizationLoading,
    joinOrganization,
    checkConsent,
    logDataAccess
  };
};
