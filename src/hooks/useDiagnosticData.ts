
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useLaboratory } from './useLaboratory';
import { useRadiology } from './useRadiology';
import { useCancerMarkers } from './useCancerMarkers';
import { useComorbidities } from './useComorbidities';
import { useMedications } from './useMedications';

export * from '@/models/diagnosticTypes';

// Combined hook for all diagnostic data types
export const useDiagnosticData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Use the individual hooks
  const laboratory = useLaboratory();
  const radiology = useRadiology();
  const cancerMarkers = useCancerMarkers();
  const comorbidities = useComorbidities();
  const medications = useMedications();
  
  // Determine overall loading state
  useEffect(() => {
    const allLoaded = 
      !laboratory.isLoading && 
      !radiology.isLoading && 
      !cancerMarkers.isLoading && 
      !comorbidities.isLoading && 
      !medications.isLoading;
      
    setIsLoading(!allLoaded);
  }, [
    laboratory.isLoading, 
    radiology.isLoading, 
    cancerMarkers.isLoading, 
    comorbidities.isLoading, 
    medications.isLoading
  ]);
  
  return {
    isLoading,
    // Laboratory
    laboratoryCategories: laboratory.laboratoryCategories,
    laboratoryGroups: laboratory.laboratoryGroups,
    laboratoryTests: laboratory.laboratoryTests,
    laboratoryResults: laboratory.laboratoryResults,
    addLaboratoryResult: laboratory.addLaboratoryResult,
    // Radiology
    radiologyTests: radiology.radiologyTests,
    addRadiologyTest: radiology.addRadiologyTest,
    // Cancer markers
    cancerMarkers: cancerMarkers.cancerMarkers,
    addCancerMarker: cancerMarkers.addCancerMarker,
    // Comorbidities
    comorbidities: comorbidities.comorbidities,
    addComorbidity: comorbidities.addComorbidity,
    // Medications
    medications: medications.medications,
    addMedication: medications.addMedication,
    // Refresh functions
    refreshLaboratoryResults: laboratory.refreshLaboratoryResults,
    refreshRadiologyTests: radiology.refreshRadiologyTests,
    refreshCancerMarkers: cancerMarkers.refreshCancerMarkers,
    refreshComorbidities: comorbidities.refreshComorbidities,
    refreshMedications: medications.refreshMedications
  };
};
