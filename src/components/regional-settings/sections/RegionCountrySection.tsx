
import React, { useState, useEffect } from 'react';
import { 
  RegionalSettings, 
  AppRegion, 
  CountryInfo,
  REGION_COUNTRIES,
  REGION_DEFAULT_COUNTRIES
} from '@/types/regional-settings';
import RegionSelector from '../RegionSelector';
import CountrySelector from '../CountrySelector';

interface RegionCountrySectionProps {
  settings: RegionalSettings | null;
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  isLoading: boolean;
  autoDetect: boolean;
  reloadSettings?: () => Promise<void>;
}

const RegionCountrySection: React.FC<RegionCountrySectionProps> = ({
  settings,
  updateSettings,
  isLoading,
  autoDetect,
  reloadSettings
}) => {
  const [selectedRegion, setSelectedRegion] = useState<AppRegion | undefined>(settings?.region);
  const [selectedCountry, setSelectedCountry] = useState<string | undefined>(settings?.country);
  const [availableRegions, setAvailableRegions] = useState<AppRegion[]>([
    'Asia', 'Middle East', 'North America', 'South America', 'Europe', 'Africa', 'Oceania'
  ]);
  const [availableCountries, setAvailableCountries] = useState<CountryInfo[]>([]);

  useEffect(() => {
    if (settings) {
      setSelectedRegion(settings.region);
      setSelectedCountry(settings.country);
    }
  }, [settings]);

  useEffect(() => {
    // Update available countries when region changes
    if (selectedRegion && REGION_COUNTRIES[selectedRegion]) {
      const countries = REGION_COUNTRIES[selectedRegion];
      setAvailableCountries(countries);
      
      // If no country is selected or current country is not in the new region,
      // set default country for the new region
      if (!selectedCountry || !countries.some(c => c.code === selectedCountry)) {
        const defaultCountry = REGION_DEFAULT_COUNTRIES[selectedRegion];
        if (defaultCountry && !autoDetect) {
          setSelectedCountry(defaultCountry);
          updateSettings({ country: defaultCountry });
        }
      }
    }
  }, [selectedRegion, selectedCountry, updateSettings, autoDetect]);

  const handleRegionChange = async (value: string) => {
    // Convert string value to AppRegion type
    const newRegion = value as AppRegion;
    console.log('Region changed to:', newRegion);
    setSelectedRegion(newRegion);
    
    // Reset country, state, city when region changes
    setSelectedCountry(undefined);
    
    try {
      await updateSettings({ 
        region: newRegion,
        country: undefined,
        state: undefined,
        city: undefined
      });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating region:', error);
    }
  };

  const handleCountryChange = async (value: string) => {
    console.log('Country changed to:', value);
    setSelectedCountry(value);
    
    try {
      // Reset state and city when country changes
      await updateSettings({ 
        country: value,
        state: undefined,
        city: undefined 
      });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating country:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium">Region & Country</h3>
      
      <RegionSelector
        selectedRegion={selectedRegion}
        onRegionChange={handleRegionChange}
        disabled={isLoading || autoDetect}
        regions={availableRegions}
      />
      
      <CountrySelector
        selectedCountry={selectedCountry}
        onCountryChange={handleCountryChange}
        disabled={isLoading || autoDetect}
        countries={availableCountries}
      />
    </div>
  );
};

export default RegionCountrySection;
