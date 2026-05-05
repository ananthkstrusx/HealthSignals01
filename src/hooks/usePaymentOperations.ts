
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { PricingUpdateData } from '@/types/payment';

export const usePaymentOperations = (setPricing: any, setServices: any) => {
  const { toast } = useToast();

  const updateServicePricing = async (serviceId: string, pricingData: PricingUpdateData) => {
    try {
      console.log('Updating pricing for service:', serviceId, 'with data:', pricingData);
      
      const { data: existingPricing, error: fetchError } = await supabase
        .from('regional_pricing')
        .select('*')
        .eq('service_id', serviceId)
        .eq('region', pricingData.region || 'Asia')
        .eq('country', pricingData.country || 'India')
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Fetch error:', fetchError);
        throw fetchError;
      }

      const pricingPayload = {
        service_id: serviceId,
        price: pricingData.price,
        currency: pricingData.currency,
        billing_period: pricingData.billing_period,
        region: pricingData.region || 'Asia',
        country: pricingData.country || 'India',
        is_active: true,
        updated_at: new Date().toISOString()
      };

      let result;
      if (existingPricing) {
        result = await supabase
          .from('regional_pricing')
          .update(pricingPayload)
          .eq('id', existingPricing.id)
          .select();
      } else {
        result = await supabase
          .from('regional_pricing')
          .insert({
            ...pricingPayload,
            created_at: new Date().toISOString()
          })
          .select();
      }

      if (result.error) {
        console.error('Database error:', result.error);
        throw result.error;
      }

      console.log('Pricing update successful:', result.data);

      toast({
        title: 'Success',
        description: 'Pricing updated successfully',
      });

      // Refresh pricing data
      const { data: updatedPricingData } = await supabase
        .from('regional_pricing')
        .select('*')
        .eq('is_active', true);
      
      if (updatedPricingData) {
        setPricing(updatedPricingData.map((dbPricing: any) => ({
          ...dbPricing,
          billing_period: dbPricing.billing_period
        })));
      }
      
      return true;
    } catch (error: any) {
      console.error('Error updating pricing:', error);
      toast({
        title: 'Error',
        description: `Failed to update pricing: ${error.message}`,
        variant: 'destructive'
      });
      return false;
    }
  };

  const updateServiceAvailability = async (serviceId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('service_catalog')
        .update({ 
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', serviceId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Service ${isActive ? 'activated' : 'deactivated'} successfully`,
      });

      // Refresh services data
      const { data: updatedServicesData } = await supabase
        .from('service_catalog')
        .select('*')
        .order('created_at', { ascending: false });

      if (updatedServicesData) {
        const convertedServices = updatedServicesData.map((dbService: any) => ({
          ...dbService,
          features: Array.isArray(dbService.features) ? dbService.features : 
                    typeof dbService.features === 'string' ? JSON.parse(dbService.features) : []
        }));
        setServices(convertedServices);
      }
      
      return true;
    } catch (error: any) {
      console.error('Error updating service availability:', error);
      toast({
        title: 'Error',
        description: 'Failed to update service availability',
        variant: 'destructive'
      });
      return false;
    }
  };

  const startTrial = async (serviceId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // For now, just show success toast since we don't have trial table yet
      toast({
        title: 'Trial Started',
        description: 'Your 7-day trial has begun!',
      });

      return true;
    } catch (error: any) {
      console.error('Error starting trial:', error);
      toast({
        title: 'Error',
        description: 'Failed to start trial',
        variant: 'destructive'
      });
      return false;
    }
  };

  return {
    updateServicePricing,
    updateServiceAvailability,
    startTrial
  };
};
