
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useHealthDataHistory } from '@/hooks/health-data/useHealthDataHistory';

export const useAIDiseaseProgression = () => {
  const { user } = useAuth();
  const { 
    availableBloodWorkFields, 
    availableVitalSignsFields, 
    availableMeasurementFields,
    loading: dataLoading 
  } = useHealthDataHistory();
  
  const [loading, setLoading] = useState<boolean>(true);
  const [availableBloodWork, setAvailableBloodWork] = useState<string[]>([]);
  const [availableVitalSigns, setAvailableVitalSigns] = useState<string[]>([]);
  const [availableBiometrics, setAvailableBiometrics] = useState<string[]>([]);

  // Process available fields and categorize them
  useEffect(() => {
    if (dataLoading) return;

    setAvailableBloodWork(availableBloodWorkFields);
    setAvailableVitalSigns(availableVitalSignsFields);
    setAvailableBiometrics(availableMeasurementFields);
    setLoading(false);
  }, [availableBloodWorkFields, availableVitalSignsFields, availableMeasurementFields, dataLoading]);

  // Check for critical missing data
  const hasMinimumDataForProgression = (): boolean => {
    // For cvd: need at least blood pressure and cholesterol
    const hasBP = availableVitalSigns.includes('blood_pressure_systolic') && 
                 availableVitalSigns.includes('blood_pressure_diastolic');
    const hasLipids = availableBloodWork.includes('hdl') || 
                     availableBloodWork.includes('ldl') || 
                     availableBloodWork.includes('total_cholesterol');
                     
    // For diabetes: need at least glucose or a1c
    const hasGlucoseMarkers = availableBloodWork.includes('glucose_level') || 
                             availableBloodWork.includes('a1c');
                             
    // Need at least some basic biometrics
    const hasBiometrics = availableBiometrics.includes('weight') || 
                         availableBiometrics.includes('height') || 
                         availableBiometrics.includes('bmi');
                         
    return (hasBP || hasLipids || hasGlucoseMarkers) && hasBiometrics;
  };

  return {
    availableBloodWork,
    availableVitalSigns,
    availableBiometrics,
    hasMinimumDataForProgression: hasMinimumDataForProgression(),
    loading: loading || dataLoading,
  };
};
