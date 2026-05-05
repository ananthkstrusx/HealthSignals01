
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { PaymentProvider, PaymentProviderType } from '@/types/payment';

interface CreateProviderData {
  provider: PaymentProviderType;
  region: string;
  is_active: boolean;
  credentials: Record<string, any>;
  api_settings: Record<string, any>;
}

interface UpdateProviderData {
  region?: string;
  is_active?: boolean;
  credentials?: Record<string, any>;
  api_settings?: Record<string, any>;
}

export const usePaymentProviders = () => {
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const convertDbProviderToPaymentProvider = (dbProvider: any): PaymentProvider => {
    return {
      id: dbProvider.id,
      provider: dbProvider.provider,
      region: dbProvider.region,
      is_active: dbProvider.is_active,
      credentials: typeof dbProvider.credentials === 'object' && dbProvider.credentials !== null 
        ? dbProvider.credentials as Record<string, any>
        : {},
      api_settings: typeof dbProvider.api_settings === 'object' && dbProvider.api_settings !== null 
        ? dbProvider.api_settings as Record<string, any>
        : {},
      created_at: dbProvider.created_at,
      updated_at: dbProvider.updated_at,
      created_by: dbProvider.created_by
    };
  };

  const fetchProviders = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_integrations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const convertedProviders = (data || []).map(convertDbProviderToPaymentProvider);
      setProviders(convertedProviders);
    } catch (error: any) {
      console.error('Error fetching payment providers:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch payment providers',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const createProvider = async (data: CreateProviderData) => {
    try {
      const { data: newProvider, error } = await supabase
        .from('payment_integrations')
        .insert({
          provider: data.provider,
          region: data.region,
          is_active: data.is_active,
          credentials: data.credentials,
          api_settings: data.api_settings,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      const convertedProvider = convertDbProviderToPaymentProvider(newProvider);
      setProviders(prev => [convertedProvider, ...prev]);
      
      toast({
        title: 'Success',
        description: 'Payment provider created successfully'
      });

      return convertedProvider;
    } catch (error: any) {
      console.error('Error creating payment provider:', error);
      toast({
        title: 'Error',
        description: 'Failed to create payment provider',
        variant: 'destructive'
      });
      throw error;
    }
  };

  const updateProvider = async (id: string, data: UpdateProviderData) => {
    try {
      const { data: updatedProvider, error } = await supabase
        .from('payment_integrations')
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      const convertedProvider = convertDbProviderToPaymentProvider(updatedProvider);
      setProviders(prev => 
        prev.map(provider => 
          provider.id === id ? convertedProvider : provider
        )
      );

      toast({
        title: 'Success',
        description: 'Payment provider updated successfully'
      });

      return convertedProvider;
    } catch (error: any) {
      console.error('Error updating payment provider:', error);
      toast({
        title: 'Error',
        description: 'Failed to update payment provider',
        variant: 'destructive'
      });
      throw error;
    }
  };

  const deleteProvider = async (id: string) => {
    try {
      const { error } = await supabase
        .from('payment_integrations')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setProviders(prev => prev.filter(provider => provider.id !== id));
      
      toast({
        title: 'Success',
        description: 'Payment provider deleted successfully'
      });
    } catch (error: any) {
      console.error('Error deleting payment provider:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete payment provider',
        variant: 'destructive'
      });
      throw error;
    }
  };

  const testProvider = async (id: string) => {
    try {
      // This would call an edge function to test the provider connection
      const { data, error } = await supabase.functions.invoke('test-payment-provider', {
        body: { provider_id: id }
      });

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Error testing payment provider:', error);
      return { success: false, error: error.message };
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  return {
    providers,
    loading,
    createProvider,
    updateProvider,
    deleteProvider,
    testProvider,
    refetch: fetchProviders
  };
};
