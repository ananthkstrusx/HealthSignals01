
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { COPDDataAvailabilityResult } from './copd/types';
import { fetchCOPDData } from './copd/dataFetchers';
import { analyzeSmoking } from './copd/smokingAnalyzer';
import { analyzeVitalSigns } from './copd/vitalSignsAnalyzer';
import { analyzeAQI } from './copd/aqiAnalyzer';
import { analyzeMedications } from './copd/medicationAnalyzer';
import { analyzeSymptoms } from './copd/symptomsAnalyzer';
import { buildMandatoryFields, buildOptionalFields } from './copd/fieldBuilder';

export function useCOPDDataAvailability(): COPDDataAvailabilityResult {
  const { user } = useAuth();
  const [mandatoryFields, setMandatoryFields] = useState<any[]>([]);
  const [optionalFields, setOptionalFields] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    const checkDataAvailability = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch all data
        const data = await fetchCOPDData(user.id);

        // Analyze different aspects of the data
        const { smokingStatus, tobaccoChewingData } = analyzeSmoking(data.socialHistoryData);
        
        const { o2SaturationValue, o2SaturationSource, heartRateValue, heartRateSource } = 
          analyzeVitalSigns(data.healthPrescreeningData, data.vitalSignsData);
        
        const { aqiValue, aqiDescription } = analyzeAQI(data.occupationEnvironmentData);
        
        const { respiratoryMeds, covidVaccines } = 
          analyzeMedications(data.medicationsData, data.immunizationsData);
        
        const { respiratorySymptoms, sputumSymptoms, wheezesSymptoms, lungDiseases, hasAllergies } = 
          analyzeSymptoms(data.encountersData, data.clinicalNotesData, data.diagnosesData, data.allergiesData);

        // Build field arrays
        const mandatory = buildMandatoryFields(
          smokingStatus,
          o2SaturationValue,
          o2SaturationSource,
          heartRateValue,
          heartRateSource,
          aqiValue,
          aqiDescription,
          hasAllergies,
          data.allergiesData,
          data.encountersData,
          respiratorySymptoms,
          sputumSymptoms,
          wheezesSymptoms
        );

        const optional = buildOptionalFields(
          tobaccoChewingData,
          lungDiseases,
          respiratoryMeds,
          covidVaccines
        );

        console.log('Final COPD fields:', {
          mandatory: mandatory.map(f => ({ name: f.name, available: f.available, value: f.value })),
          optional: optional.map(f => ({ name: f.name, available: f.available, value: f.value }))
        });

        setMandatoryFields(mandatory);
        setOptionalFields(optional);

      } catch (err) {
        console.error('Error checking COPD data availability:', err);
        setError(err instanceof Error ? err.message : 'Failed to check data availability');
      } finally {
        setIsLoading(false);
      }
    };

    checkDataAvailability();
  }, [user?.id]);

  return {
    mandatoryFields,
    optionalFields,
    isLoading,
    error
  };
}
