
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface ProviderInformation {
  id?: string;
  user_id: string;
  provider_name: string;
  physician_name?: string;
  contact_details?: any;
  screening_center_id?: string;
  created_at?: string;
  updated_at?: string;
}

export const useProviderInformation = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [providers, setProviders] = useState<ProviderInformation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProviderInfo = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching provider information for user:', user.id);
      
      const { data, error } = await supabase
        .from('provider_information')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching provider information:', error);
        throw error;
      }

      console.log('Provider information retrieved:', data);
      setProviders(data || []);
    } catch (error: any) {
      console.error('Error in fetchProviderInfo:', error);
      toast({
        title: 'Error',
        description: `Failed to load provider information: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const saveProviderInfo = async (providerData: Omit<ProviderInformation, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to save provider information',
        variant: 'destructive'
      });
      return null;
    }

    try {
      console.log('Saving provider information:', providerData);
      
      const { data, error } = await supabase
        .from('provider_information')
        .insert([{
          ...providerData,
          user_id: user.id
        }])
        .select()
        .single();

      if (error) {
        console.error('Error saving provider information:', error);
        throw error;
      }

      console.log('Successfully saved provider information:', data);

      toast({
        title: 'Success',
        description: 'Provider information saved successfully'
      });

      await fetchProviderInfo();
      return data;
    } catch (error: any) {
      console.error('Error in saveProviderInfo:', error);
      toast({
        title: 'Error',
        description: `Failed to save provider information: ${error.message}`,
        variant: 'destructive'
      });
      return null;
    }
  };

  const updateProviderInfo = async (id: string, providerData: Partial<ProviderInformation>) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to update provider information',
        variant: 'destructive'
      });
      return null;
    }

    try {
      console.log('Updating provider information:', id, providerData);
      
      const { data, error } = await supabase
        .from('provider_information')
        .update(providerData)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating provider information:', error);
        throw error;
      }

      console.log('Successfully updated provider information:', data);

      toast({
        title: 'Success',
        description: 'Provider information updated successfully'
      });

      await fetchProviderInfo();
      return data;
    } catch (error: any) {
      console.error('Error in updateProviderInfo:', error);
      toast({
        title: 'Error',
        description: `Failed to update provider information: ${error.message}`,
        variant: 'destructive'
      });
      return null;
    }
  };

  const deleteProviderInfo = async (id: string) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to delete provider information',
        variant: 'destructive'
      });
      return false;
    }

    try {
      console.log('Deleting provider information:', id);
      
      const { error } = await supabase
        .from('provider_information')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error deleting provider information:', error);
        throw error;
      }

      console.log('Successfully deleted provider information');

      toast({
        title: 'Success',
        description: 'Provider information deleted successfully'
      });

      await fetchProviderInfo();
      return true;
    } catch (error: any) {
      console.error('Error in deleteProviderInfo:', error);
      toast({
        title: 'Error',
        description: `Failed to delete provider information: ${error.message}`,
        variant: 'destructive'
      });
      return false;
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchProviderInfo();
    }
  }, [user?.id]);

  return {
    providers,
    loading,
    saveProviderInfo,
    updateProviderInfo,
    deleteProviderInfo,
    refreshProviders: fetchProviderInfo
  };
};
