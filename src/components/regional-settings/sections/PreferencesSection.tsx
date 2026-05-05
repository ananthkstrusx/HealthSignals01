
import React, { useEffect, useState } from 'react';
import { 
  RegionalSettings, 
  AppRegion, 
  LanguageInfo,
  CurrencyInfo,
  REGION_CURRENCIES,
  COUNTRY_LANGUAGES
} from '@/types/regional-settings';
import CurrencySelector from '../CurrencySelector';
import LanguageSelector from '../LanguageSelector';

interface PreferencesSectionProps {
  settings: RegionalSettings | null;
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  isLoading: boolean;
  availableLanguages: LanguageInfo[];
  reloadSettings?: () => Promise<void>;
}

const PreferencesSection: React.FC<PreferencesSectionProps> = ({
  settings,
  updateSettings,
  isLoading,
  availableLanguages,
  reloadSettings
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<string | undefined>(settings?.language);
  const [selectedCurrency, setSelectedCurrency] = useState<string | undefined>(settings?.currency);
  const [availableCurrencies, setAvailableCurrencies] = useState<CurrencyInfo[]>([]);
  const [countryLanguages, setCountryLanguages] = useState<LanguageInfo[]>([]);
  const [displayLanguages, setDisplayLanguages] = useState<LanguageInfo[]>(availableLanguages);
  
  useEffect(() => {
    if (settings) {
      setSelectedLanguage(settings.language);
      setSelectedCurrency(settings.currency);
      
      // Update available currencies based on region
      if (settings.region && REGION_CURRENCIES[settings.region]) {
        setAvailableCurrencies(REGION_CURRENCIES[settings.region]);
      }
      
      // Update available languages based on country
      if (settings.country && COUNTRY_LANGUAGES[settings.country]) {
        setCountryLanguages(COUNTRY_LANGUAGES[settings.country]);
      } else {
        setCountryLanguages([]);
      }
    }
  }, [settings]);
  
  // Determine which languages to display
  useEffect(() => {
    if (countryLanguages.length > 0) {
      setDisplayLanguages(countryLanguages);
    } else {
      setDisplayLanguages(availableLanguages);
    }
  }, [countryLanguages, availableLanguages]);

  const handleLanguageChange = async (value: string) => {
    console.log('Language changed to:', value);
    setSelectedLanguage(value);
    
    try {
      await updateSettings({ language: value });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating language:', error);
    }
  };
  
  const handleCurrencyChange = async (value: string) => {
    console.log('Currency changed to:', value);
    setSelectedCurrency(value);
    
    try {
      await updateSettings({ currency: value });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating currency:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium">Preferences</h3>
      
      <LanguageSelector
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        disabled={isLoading}
        availableLanguages={displayLanguages}
      />
      
      <CurrencySelector
        selectedCurrency={selectedCurrency}
        onCurrencyChange={handleCurrencyChange}
        disabled={isLoading}
        availableCurrencies={availableCurrencies}
      />
    </div>
  );
};

export default PreferencesSection;
