
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  ServiceCatalog, 
  RegionalPricing, 
  CountryCurrencyDefault,
  PaymentIntegration,
  DatabaseServiceCatalog,
  DatabaseRegionalPricing,
  DatabasePaymentIntegration,
  BillingPeriod
} from '@/types/payment';

// Helper functions to convert database types to our expected types
const convertDatabaseServiceToServiceCatalog = (dbService: DatabaseServiceCatalog): ServiceCatalog => {
  return {
    ...dbService,
    features: Array.isArray(dbService.features) ? dbService.features : 
              typeof dbService.features === 'string' ? JSON.parse(dbService.features) : []
  };
};

const convertDatabasePricingToRegionalPricing = (dbPricing: DatabaseRegionalPricing): RegionalPricing => {
  return {
    ...dbPricing,
    billing_period: dbPricing.billing_period as BillingPeriod
  };
};

const convertDatabasePaymentToPaymentIntegration = (dbPayment: DatabasePaymentIntegration): PaymentIntegration => {
  return {
    ...dbPayment,
    credentials: typeof dbPayment.credentials === 'object' ? dbPayment.credentials : {},
    api_settings: typeof dbPayment.api_settings === 'object' ? dbPayment.api_settings : {}
  };
};

export const usePaymentData = () => {
  const [services, setServices] = useState<ServiceCatalog[]>([]);
  const [pricing, setPricing] = useState<RegionalPricing[]>([]);
  const [countryCurrencies, setCountryCurrencies] = useState<CountryCurrencyDefault[]>([]);
  const [paymentIntegrations, setPaymentIntegrations] = useState<PaymentIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('service_catalog')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const convertedServices = (data || []).map(convertDatabaseServiceToServiceCatalog);
      return convertedServices;
    } catch (error: any) {
      console.error('Error fetching services:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch services',
        variant: 'destructive'
      });
      return [];
    }
  };

  const fetchPricing = async () => {
    try {
      const { data, error } = await supabase
        .from('regional_pricing')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;
      
      const convertedPricing = (data || []).map(convertDatabasePricingToRegionalPricing);
      return convertedPricing;
    } catch (error: any) {
      console.error('Error fetching pricing:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch pricing',
        variant: 'destructive'
      });
      return [];
    }
  };

  const fetchCountryCurrencies = async () => {
    try {
      const { data, error } = await supabase
        .from('country_currency_defaults')
        .select('*')
        .order('country_name', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error fetching country currencies:', error);
      return [];
    }
  };

  const fetchPaymentIntegrations = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_integrations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const convertedIntegrations = (data || []).map(convertDatabasePaymentToPaymentIntegration);
      return convertedIntegrations;
    } catch (error: any) {
      console.error('Error fetching payment integrations:', error);
      return [];
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [servicesData, pricingData, currenciesData, integrationsData] = await Promise.all([
        fetchServices(),
        fetchPricing(),
        fetchCountryCurrencies(),
        fetchPaymentIntegrations()
      ]);

      setServices(servicesData);
      setPricing(pricingData);
      setCountryCurrencies(currenciesData);
      setPaymentIntegrations(integrationsData);
    } catch (error) {
      console.error('Error loading payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return {
    services,
    pricing,
    countryCurrencies,
    paymentIntegrations,
    loading,
    refetch: loadData,
    setPricing
  };
};
