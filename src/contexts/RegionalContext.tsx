import React, { createContext, useContext, ReactNode } from 'react';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';
import { AppRegion, REGION_CURRENCIES, TemperatureUnit } from '@/types/regional-settings';

interface RegionalContextType {
  region: AppRegion | undefined;
  country: string | undefined;
  state: string | undefined;
  city: string | undefined;
  currency: string | undefined;
  language: string | undefined;
  temperatureUnit: TemperatureUnit;
  currencySymbol: string | undefined;
  isLoading: boolean;
  updateRegion: (region: AppRegion) => Promise<void>;
  updateCountry: (country: string) => Promise<void>;
  updateState: (state: string) => Promise<void>;
  updateCity: (city: string) => Promise<void>;
  updateCurrency: (currency: string) => Promise<void>;
  updateLanguage: (language: string) => Promise<void>;
  updateTemperatureUnit: (unit: TemperatureUnit) => Promise<void>;
  toggleAutoDetect: (enabled: boolean) => Promise<void>;
}

const RegionalContext = createContext<RegionalContextType>({
  region: undefined,
  country: undefined,
  state: undefined,
  city: undefined,
  currency: undefined,
  language: undefined,
  temperatureUnit: 'celsius',
  currencySymbol: undefined,
  isLoading: true,
  updateRegion: async () => {},
  updateCountry: async () => {},
  updateState: async () => {},
  updateCity: async () => {},
  updateCurrency: async () => {},
  updateLanguage: async () => {},
  updateTemperatureUnit: async () => {},
  toggleAutoDetect: async () => {}
});

export const useRegional = () => useContext(RegionalContext);

export const RegionalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { settings, loading, updating, updateSettings } = useRegionalSettings();

  // Find the currency symbol for the current currency
  const getCurrencySymbol = (): string | undefined => {
    if (!settings?.region || !settings?.currency) return undefined;
    
    const currencyInfo = REGION_CURRENCIES[settings.region].find(
      c => c.code === settings.currency
    );
    
    return currencyInfo?.symbol;
  };

  const updateRegion = async (region: AppRegion) => {
    await updateSettings({ region });
  };
  
  const updateCountry = async (country: string) => {
    await updateSettings({ country });
  };
  
  const updateState = async (state: string) => {
    await updateSettings({ state });
  };
  
  const updateCity = async (city: string) => {
    await updateSettings({ city });
  };

  const updateCurrency = async (currency: string) => {
    await updateSettings({ currency });
  };

  const updateLanguage = async (language: string) => {
    await updateSettings({ language });
  };

  const updateTemperatureUnit = async (unit: TemperatureUnit) => {
    await updateSettings({ temperature_unit: unit });
  };

  const toggleAutoDetect = async (enabled: boolean) => {
    await updateSettings({ auto_detect_region: enabled });
  };

  const value: RegionalContextType = {
    region: settings?.region,
    country: settings?.country,
    state: settings?.state,
    city: settings?.city,
    currency: settings?.currency,
    language: settings?.language,
    temperatureUnit: settings?.temperature_unit || 'celsius',
    currencySymbol: getCurrencySymbol(),
    isLoading: loading || updating,
    updateRegion,
    updateCountry,
    updateState,
    updateCity,
    updateCurrency,
    updateLanguage,
    updateTemperatureUnit,
    toggleAutoDetect
  };

  return (
    <RegionalContext.Provider value={value}>
      {children}
    </RegionalContext.Provider>
  );
};

// Helper function to format a number according to regional settings
export const useRegionalFormatter = () => {
  const { region, country, state, city, currency, currencySymbol, language } = useRegional();
  
  const getLocale = (): string => {
    if (language) {
      // If we have a specific language set, use that as the primary locale code
      switch (region) {
        case 'North America': return `${language}-US`;
        case 'South America': return `${language}-MX`;
        case 'Europe': return `${language}-GB`;
        case 'Middle East': return `${language}-SA`;
        case 'Asia': return `${language}-CN`;
        case 'Africa': return `${language}-ZA`;
        case 'Oceania': return `${language}-AU`;
        default: return `${language}-US`;
      }
    }
    
    // Fall back to region-based locale if no language is set
    switch (region) {
      case 'North America': return 'en-US';
      case 'South America': return 'es-MX';
      case 'Europe': return 'en-GB';
      case 'Middle East': return 'ar-SA';
      case 'Asia': return 'zh-CN';
      case 'Africa': return 'en-ZA';
      case 'Oceania': return 'en-AU';
      default: return 'en-US';
    }
  };
  
  const formatCurrency = (amount: number): string => {
    if (!currency) return `$${amount.toFixed(2)}`;
    
    return new Intl.NumberFormat(getLocale(), {
      style: 'currency',
      currency
    }).format(amount);
  };
  
  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat(getLocale()).format(num);
  };
  
  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat(getLocale()).format(date);
  };
  
  // Translation placeholder - in production would integrate with a real translation service
  const translate = (key: string, defaultText: string): string => {
    // This would be replaced with a proper i18n solution
    return defaultText;
  };
  
  return {
    formatCurrency,
    formatNumber,
    formatDate,
    translate,
    currencySymbol,
    currentLanguage: language
  };
};
