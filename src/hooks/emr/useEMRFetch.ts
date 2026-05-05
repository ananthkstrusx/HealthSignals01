
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserEMRIntegration, EMRProviderType } from '@/types/emr';
import { toast } from '@/components/ui/use-toast';

export const useEMRFetch = (
  setEMRIntegrations: React.Dispatch<React.SetStateAction<UserEMRIntegration[]>>
) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Fetch user EMR integrations
  const fetchEMRIntegrations = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('emr_integrations')
        .select('*')
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      // Cast the data to ensure provider_type is treated as EMRProviderType
      const typedData = data?.map(item => ({
        ...item,
        provider_type: item.provider_type as EMRProviderType
      })) as UserEMRIntegration[] || [];
      
      setEMRIntegrations(typedData);
    } catch (error) {
      console.error('Error fetching EMR integrations:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch EMR integrations.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return { loading, fetchEMRIntegrations };
};
