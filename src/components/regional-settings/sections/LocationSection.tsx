
import React, { useState, useEffect } from 'react';
import { 
  RegionalSettings,
  StateInfo,
  CityInfo,
  COUNTRY_STATES,
  COUNTRY_DEFAULT_STATES,
  STATE_CITIES
} from '@/types/regional-settings';
import StateSelector from '../StateSelector';
import CitySelector from '../CitySelector';

interface LocationSectionProps {
  settings: RegionalSettings | null;
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  isLoading: boolean;
  autoDetect: boolean;
  reloadSettings?: () => Promise<void>;
}

const LocationSection: React.FC<LocationSectionProps> = ({
  settings,
  updateSettings,
  isLoading,
  autoDetect,
  reloadSettings
}) => {
  const [selectedState, setSelectedState] = useState<string | undefined>(settings?.state);
  const [selectedCity, setSelectedCity] = useState<string | undefined>(settings?.city);
  const [availableStates, setAvailableStates] = useState<StateInfo[]>([]);
  const [availableCities, setAvailableCities] = useState<CityInfo[]>([]);

  useEffect(() => {
    if (settings) {
      setSelectedState(settings.state);
      setSelectedCity(settings.city);
    }
  }, [settings]);

  useEffect(() => {
    // Update available states when country changes
    if (settings?.country) {
      console.log('Updating available states for country:', settings.country);
      const states = COUNTRY_STATES[settings.country];
      if (states) {
        setAvailableStates(states);
        
        // Set default state if no state is selected
        if (!selectedState && COUNTRY_DEFAULT_STATES[settings.country]) {
          setSelectedState(COUNTRY_DEFAULT_STATES[settings.country]);
        } else if (!states.some(s => s.code === selectedState)) {
          // Reset state if current state is not valid for this country
          setSelectedState(undefined);
        }
      } else {
        setAvailableStates([]);
        setSelectedState(undefined);
      }
      
      setSelectedCity(undefined);
      setAvailableCities([]);
    }
  }, [settings?.country, selectedState]);
  
  useEffect(() => {
    // Update available cities when state changes
    if (selectedState) {
      console.log('Updating available cities for state:', selectedState);
      const cities = STATE_CITIES[selectedState];
      if (cities) {
        setAvailableCities(cities);
        
        // Reset city if current city is not valid for this state
        if (selectedCity && !cities.some(c => c.code === selectedCity)) {
          setSelectedCity(undefined);
        }
      } else {
        setAvailableCities([]);
        setSelectedCity(undefined);
      }
    }
  }, [selectedState, selectedCity]);

  const handleStateChange = async (value: string) => {
    console.log('State changed to:', value);
    setSelectedState(value);
    setSelectedCity(undefined);
    
    try {
      await updateSettings({ 
        state: value,
        city: undefined
      });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating state:', error);
    }
  };
  
  const handleCityChange = async (value: string) => {
    console.log('City changed to:', value);
    setSelectedCity(value);
    
    try {
      await updateSettings({ city: value });
      
      if (reloadSettings) {
        await reloadSettings();
      }
    } catch (error) {
      console.error('Error updating city:', error);
    }
  };

  // Only render if there are states available
  if (availableStates.length === 0) {
    return null;
  }

  return (
    <>
      <StateSelector
        selectedState={selectedState}
        onStateChange={handleStateChange}
        disabled={isLoading || autoDetect}
        states={availableStates}
      />
      
      {availableCities.length > 0 && (
        <CitySelector
          selectedCity={selectedCity}
          onCityChange={handleCityChange}
          disabled={isLoading || autoDetect}
          cities={availableCities}
        />
      )}
    </>
  );
};

export default LocationSection;
