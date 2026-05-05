import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { usePaymentData } from '@/hooks/usePaymentData';
import { usePaymentOperations } from '@/hooks/usePaymentOperations';
import { 
  PaymentIntegration, 
  ServiceCatalog, 
  RegionalPricing, 
  CountryCurrencyDefault,
  ServiceWithPricing,
  PricingInfo,
  DatabaseServiceCatalog,
  DatabaseRegionalPricing,
  DatabasePaymentIntegration,
  BillingPeriod,
  PricingUpdateData
} from '@/types/payment';
import { SubscriptionPricing } from '@/types/subscription';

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

export const usePaymentIntegration = () => {
  const {
    services,
    pricing,
    countryCurrencies,
    paymentIntegrations,
    loading,
    refetch,
    setPricing
  } = usePaymentData();

  const {
    updateServicePricing,
    updateServiceAvailability,
    startTrial
  } = usePaymentOperations(setPricing, () => refetch());

  const getServiceAvailability = (serviceId: string): boolean => {
    const service = services.find(s => s.id === serviceId);
    return service?.is_active ?? true;
  };

  const getPricingForService = (serviceId: string, userRegion?: string, userCountry?: string): PricingInfo | null => {
    // Check database pricing first
    const servicePricing = pricing.filter(p => p.service_id === serviceId);
    const service = services.find(s => s.id === serviceId);
    
    if (servicePricing.length === 0) {
      return getMockPricing(serviceId, userRegion, userCountry);
    }

    // Try to find exact country match first
    if (userCountry) {
      const countryMatch = servicePricing.find(p => p.country === userCountry);
      if (countryMatch) {
        const currencyInfo = countryCurrencies.find(c => c.country_code === userCountry);
        return {
          price: countryMatch.price,
          currency: countryMatch.currency,
          currency_symbol: currencyInfo?.currency_symbol || '₹',
          billing_period: countryMatch.billing_period,
          region: countryMatch.region,
          country: countryMatch.country,
          trial_price: countryMatch.trial_price,
          trial_available: service?.trial_available,
          trial_duration_days: service?.trial_duration_days
        };
      }
    }

    // Fall back to region match
    if (userRegion) {
      const regionMatch = servicePricing.find(p => p.region === userRegion && !p.country);
      if (regionMatch) {
        const currencyInfo = countryCurrencies.find(c => c.region === userRegion);
        return {
          price: regionMatch.price,
          currency: regionMatch.currency,
          currency_symbol: currencyInfo?.currency_symbol || '₹',
          billing_period: regionMatch.billing_period,
          region: regionMatch.region,
          trial_price: regionMatch.trial_price,
          trial_available: service?.trial_available,
          trial_duration_days: service?.trial_duration_days
        };
      }
    }

    // Default to first available pricing
    const defaultPricing = servicePricing[0];
    const currencyInfo = countryCurrencies.find(c => c.currency_code === defaultPricing.currency);
    
    return {
      price: defaultPricing.price,
      currency: defaultPricing.currency,
      currency_symbol: currencyInfo?.currency_symbol || (defaultPricing.currency === 'INR' ? '₹' : '$'),
      billing_period: defaultPricing.billing_period,
      region: defaultPricing.region,
      country: defaultPricing.country,
      trial_price: defaultPricing.trial_price,
      trial_available: service?.trial_available,
      trial_duration_days: service?.trial_duration_days
    };
  };

  const getMockPricing = (serviceId: string, userRegion?: string, userCountry?: string): PricingInfo | null => {
    // Get currency info based on user's region/country
    let currency = 'INR'; // Default to INR for India
    let currencySymbol = '₹';
    
    if (userCountry) {
      const countryInfo = countryCurrencies.find(c => c.country_code === userCountry);
      if (countryInfo) {
        currency = countryInfo.currency_code;
        currencySymbol = countryInfo.currency_symbol;
      }
    } else if (userRegion === 'Asia') {
      currency = 'INR';
      currencySymbol = '₹';
    } else if (userRegion === 'North America') {
      currency = 'USD';
      currencySymbol = '$';
    } else if (userRegion === 'Europe') {
      currency = 'EUR';
      currencySymbol = '€';
    }

    // Ensure INR always uses ₹ symbol
    if (currency === 'INR') {
      currencySymbol = '₹';
    }

    // Get service for trial info
    const service = services.find(s => s.id === serviceId);

    // Country-specific absolute pricing (no conversion)
    const absolutePrices: Record<string, Record<string, { price: number; billing_period: BillingPeriod }>> = {
      'India': {
        'AI Biomarkers': { price: 8299, billing_period: 'monthly' },
        'AI Disease Progression': { price: 7499, billing_period: 'monthly' },
        'AI Well Being Score': { price: 6649, billing_period: 'monthly' },
        'AI Imaging': { price: 12499, billing_period: 'monthly' },
        'AI ECG': { price: 5799, billing_period: 'monthly' },
        'AI Cognitive': { price: 9999, billing_period: 'monthly' },
        'AI Dermatology': { price: 9149, billing_period: 'monthly' },
        'AI Symptoms': { price: 4999, billing_period: 'monthly' },
        'AI Lifestyle': { price: 4149, billing_period: 'monthly' },
        'AI Nudging & Rewards': { price: 3329, billing_period: 'monthly' },
        'AI Neuro Psychiatry': { price: 10799, billing_period: 'monthly' },
        'Video Teleconsultation': { price: 16649, billing_period: 'monthly' },
        'Diet & Nutrition': { price: 7499, billing_period: 'monthly' },
        'All AI Services Bundle': { price: 100000, billing_period: 'one_time' },
        'Premium Wellness Bundle': { price: 300000, billing_period: 'monthly' }
      },
      'United States': {
        'AI Biomarkers': { price: 99.99, billing_period: 'monthly' },
        'AI Disease Progression': { price: 89.99, billing_period: 'monthly' },
        'AI Well Being Score': { price: 79.99, billing_period: 'monthly' },
        'AI Imaging': { price: 149.99, billing_period: 'monthly' },
        'AI ECG': { price: 69.99, billing_period: 'monthly' },
        'AI Cognitive': { price: 119.99, billing_period: 'monthly' },
        'AI Dermatology': { price: 109.99, billing_period: 'monthly' },
        'AI Symptoms': { price: 59.99, billing_period: 'monthly' },
        'AI Lifestyle': { price: 49.99, billing_period: 'monthly' },
        'AI Nudging & Rewards': { price: 39.99, billing_period: 'monthly' },
        'AI Neuro Psychiatry': { price: 129.99, billing_period: 'monthly' },
        'Video Teleconsultation': { price: 199.99, billing_period: 'monthly' },
        'Diet & Nutrition': { price: 89.99, billing_period: 'monthly' },
        'All AI Services Bundle': { price: 1000.00, billing_period: 'one_time' },
        'Premium Wellness Bundle': { price: 3000.00, billing_period: 'monthly' }
      }
    };

    // Determine country name for pricing lookup
    let countryName = 'India'; // Default to India for Asia region
    if (userCountry === 'IN') countryName = 'India';
    else if (userCountry === 'US') countryName = 'United States';

    const countryPricing = absolutePrices[countryName];
    const mockData = countryPricing?.[service?.service_name || ''];
    
    if (!mockData) return null;

    return {
      price: mockData.price,
      currency,
      currency_symbol: currencySymbol,
      billing_period: mockData.billing_period,
      region: userRegion || 'Asia',
      country: userCountry,
      trial_available: service?.trial_available,
      trial_duration_days: service?.trial_duration_days
    };
  };

  const getSubscriptionPricing = (serviceId: string, userRegion?: string, userCountry?: string): SubscriptionPricing => {
    const service = services.find(s => s.id === serviceId);
    
    // Get actual pricing from the service pricing data
    const servicePricing = getPricingForService(serviceId, userRegion, userCountry);
    
    if (!servicePricing) {
      // Fallback to default if no pricing found
      return {
        monthly_price: 99,
        annual_price: 999,
        currency: 'USD',
        currency_symbol: '$',
        annual_discount_percentage: 17
      };
    }
    
    // Use actual service pricing for subscription
    let monthlyPrice = servicePricing.price;
    let currency = servicePricing.currency;
    let currencySymbol = servicePricing.currency_symbol;
    
    // If it's a one-time payment, convert to monthly equivalent
    if (servicePricing.billing_period === 'one_time') {
      // For one-time bundles, divide by 12 to get monthly equivalent
      monthlyPrice = servicePricing.price / 12;
    } else if (servicePricing.billing_period === 'yearly') {
      // If yearly, divide by 12 to get monthly
      monthlyPrice = servicePricing.price / 12;
    }
    
    // Calculate annual price with 17% discount
    const annualPrice = monthlyPrice * 12 * 0.83; // 17% discount
    
    return {
      monthly_price: Math.round(monthlyPrice * 100) / 100, // Round to 2 decimal places
      annual_price: Math.round(annualPrice * 100) / 100,
      currency: currency,
      currency_symbol: currencySymbol,
      annual_discount_percentage: 17
    };
  };

  return {
    services: services as ServiceWithPricing[],
    pricing,
    countryCurrencies,
    paymentIntegrations,
    loading,
    getPricingForService,
    getSubscriptionPricing,
    updateServicePricing,
    updateServiceAvailability,
    getServiceAvailability,
    startTrial,
    refetch
  };
};
