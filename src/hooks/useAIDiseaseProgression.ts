
import { useState } from 'react';
import { useDiseaseProgressionSettings } from './useDiseaseProgressionSettings';
import { useDiseaseProgressionData } from './useDiseaseProgressionData';
import { FieldAvailability } from '@/types/diseaseProgression';

// Define TimeframeOption as a type to be used throughout the module
export type TimeframeOption = 'all' | 'year' | 'month' | 'week';

/**
 * Master hook that combines settings and data for AI Disease Progression
 */
export function useAIDiseaseProgression() {
  const [timeframe, setTimeframe] = useState<TimeframeOption>('all');
  const [availableBloodWork, setAvailableBloodWork] = useState<string[]>([]);
  const [availableVitalSigns, setAvailableVitalSigns] = useState<string[]>([]);
  const [availableBiometrics, setAvailableBiometrics] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Use the refactored hooks
  const {
    settings,
    isLoading: settingsLoading,
    toggleDiseaseEnabled,
    updateApiConfig,
    updateSettings,
    enableAllDiseases
  } = useDiseaseProgressionSettings();
  
  const {
    isLoading: dataLoading,
    cvdData,
    liverData,
    prediabetesData,
    copdData,
    ckdData
  } = useDiseaseProgressionData(settings, timeframe);
  
  // Determine overall loading state
  const isLoading = settingsLoading || dataLoading;
  
  // Create a type-safe setter function to handle string inputs
  const handleSetTimeframe = (value: string) => {
    // Validate that the input is a valid TimeframeOption before setting it
    if (value === 'all' || value === 'year' || value === 'month' || value === 'week') {
      setTimeframe(value as TimeframeOption);
    }
  };
  
  // Return the combined API
  return {
    settings,
    isLoading,
    cvdData,
    liverData,
    prediabetesData,
    copdData,
    ckdData,
    timeframe,
    setTimeframe: handleSetTimeframe,
    toggleDiseaseEnabled,
    updateApiConfig,
    updateSettings,
    enableAllDiseases,
    // Make sure these are always arrays
    availableBloodWork: availableBloodWork || [],
    availableVitalSigns: availableVitalSigns || [],
    availableBiometrics: availableBiometrics || [],
    loading
  };
}
