export type PaymentProviderType = 'stripe' | 'paypal' | 'razorpay';
export type ServiceType = 'ai_service' | 'teleconsult' | 'bundle';
export type BillingPeriod = 'one_time' | 'monthly' | 'yearly';

export interface PaymentProvider {
  id: string;
  provider: PaymentProviderType;
  region: string;
  is_active: boolean;
  credentials: Record<string, any>;
  api_settings: Record<string, any>;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

// Keep PaymentIntegration as an alias for backward compatibility
export interface PaymentIntegration extends PaymentProvider {}

export interface ServiceCatalog {
  id: string;
  service_name: string;
  service_type: ServiceType;
  description?: string;
  category: string;
  is_active: boolean;
  features: string[];
  bundle_services: string[];
  created_at: string;
  updated_at: string;
  created_by?: string;
  trial_available?: boolean;
  trial_duration_days?: number;
}

export interface RegionalPricing {
  id: string;
  service_id: string;
  region: string;
  country?: string;
  currency: string;
  price: number;
  billing_period: BillingPeriod;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  trial_price?: number;
}

export interface CountryCurrencyDefault {
  id: string;
  country_code: string;
  country_name: string;
  region: string;
  currency_code: string;
  currency_symbol: string;
  created_at: string;
}

export interface ServiceWithPricing extends ServiceCatalog {
  pricing?: RegionalPricing[];
}

export interface PricingInfo {
  price: number;
  currency: string;
  currency_symbol: string;
  billing_period: BillingPeriod;
  region: string;
  country?: string;
  trial_price?: number;
  trial_available?: boolean;
  trial_duration_days?: number;
}

export interface CartItem {
  serviceId: string;
  serviceName: string;
  price: number;
  currency: string;
  currency_symbol: string;
  billing_period: BillingPeriod;
  quantity: number;
  is_trial?: boolean;
  trial_duration_days?: number;
}

export interface UserTrial {
  id: string;
  user_id: string;
  service_id: string;
  started_at: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

// Updated interface to include region and country
export interface PricingUpdateData {
  price: number;
  currency: string;
  billing_period: BillingPeriod;
  region?: string;
  country?: string;
}

// Helper type to convert Supabase Json to our expected types
export interface DatabaseServiceCatalog {
  id: string;
  service_name: string;
  service_type: ServiceType;
  description?: string;
  category: string;
  is_active: boolean;
  features: any; // Json type from Supabase
  bundle_services: string[];
  created_at: string;
  updated_at: string;
  created_by?: string;
  trial_available?: boolean;
  trial_duration_days?: number;
}

export interface DatabaseRegionalPricing {
  id: string;
  service_id: string;
  region: string;
  country?: string;
  currency: string;
  price: number;
  billing_period: string; // string from database
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  trial_price?: number;
}

export interface DatabasePaymentIntegration {
  id: string;
  provider: PaymentProviderType;
  region: string;
  is_active: boolean;
  credentials: any; // Json type from Supabase
  api_settings: any; // Json type from Supabase
  created_at: string;
  updated_at: string;
  created_by?: string;
}

// Mock pricing storage interface for services not in database
export interface MockPricingEntry {
  service_id: string;
  price: number;
  currency: string;
  billing_period: BillingPeriod;
  region: string;
  country?: string;
  is_mock: true;
}
