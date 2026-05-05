
import { FieldAvailability } from './types';

export const buildMandatoryFields = (
  smokingStatus: string | null,
  o2SaturationValue: number | null,
  o2SaturationSource: string,
  heartRateValue: number | null,
  heartRateSource: string,
  aqiValue: number | null,
  aqiDescription: string,
  hasAllergies: boolean,
  allergiesData: any[],
  encountersData: any[],
  respiratorySymptoms: boolean,
  sputumSymptoms: boolean,
  wheezesSymptoms: boolean
): FieldAvailability[] => {
  return [
    {
      id: 'smoking_status',
      name: 'Smoking Status',
      required: true,
      available: !!smokingStatus,
      value: smokingStatus || 'Not specified',
      source: 'social_history'
    },
    {
      id: 'spo2',
      name: 'SpO2 (Oxygen Saturation)',
      required: true,
      available: !!o2SaturationValue,
      value: o2SaturationValue?.toString() || 'Not available',
      unit: o2SaturationValue ? '%' : undefined,
      source: o2SaturationSource
    },
    {
      id: 'pulse_rate',
      name: 'Pulse Rate',
      required: true,
      available: !!heartRateValue,
      value: heartRateValue?.toString() || 'Not available',
      unit: heartRateValue ? 'bpm' : undefined,
      source: heartRateSource
    },
    {
      id: 'aqi',
      name: 'Air Quality Index (AQI)',
      required: true,
      available: !!aqiValue,
      value: aqiDescription,
      source: 'occupation_environment'
    },
    {
      id: 'allergies',
      name: 'Allergies',
      required: true,
      available: !!hasAllergies,
      value: hasAllergies ? `${allergiesData?.length} allergies` : 'No allergies',
      source: 'allergies'
    },
    {
      id: 'past_history',
      name: 'Past Medical History',
      required: true,
      available: !!encountersData && encountersData.length > 0,
      value: encountersData?.length ? `${encountersData.length} encounters` : 'No encounters',
      source: 'encounters'
    },
    {
      id: 'breathlessness',
      name: 'Breathlessness',
      required: true,
      available: !!respiratorySymptoms,
      value: respiratorySymptoms ? 'Present in records' : 'Not documented',
      source: 'encounters'
    },
    {
      id: 'sputum',
      name: 'Sputum/Cough',
      required: true,
      available: !!sputumSymptoms,
      value: sputumSymptoms ? 'Present in records' : 'Not documented',
      source: 'clinical_notes'
    },
    {
      id: 'chest_auscultation',
      name: 'Chest Auscultation Wheezes',
      required: true,
      available: !!wheezesSymptoms,
      value: wheezesSymptoms ? 'Present in records' : 'Not documented',
      source: 'clinical_notes'
    }
  ];
};

export const buildOptionalFields = (
  tobaccoChewingData: any,
  lungDiseases: any[],
  respiratoryMeds: any[],
  covidVaccines: any[]
): FieldAvailability[] => {
  return [
    {
      id: 'tobacco_chewing',
      name: 'Tobacco Use (Chewing)',
      required: false,
      available: !!tobaccoChewingData,
      value: tobaccoChewingData?.status || tobaccoChewingData?.details || 'Not specified',
      source: 'social_history'
    },
    {
      id: 'lung_disease_history',
      name: 'Current Lung Disease History',
      required: false,
      available: !!lungDiseases && lungDiseases.length > 0,
      value: lungDiseases?.length ? `${lungDiseases.length} conditions` : 'No lung diseases',
      source: 'diagnoses'
    },
    {
      id: 'respiratory_medications',
      name: 'Respiratory Medication',
      required: false,
      available: !!respiratoryMeds && respiratoryMeds.length > 0,
      value: respiratoryMeds?.length ? `${respiratoryMeds.length} medications: ${respiratoryMeds.map(m => m.name).join(', ')}` : 'No respiratory medications',
      source: 'medications'
    },
    {
      id: 'covid_vaccine',
      name: 'COVID-19 Vaccine Brand',
      required: false,
      available: !!covidVaccines && covidVaccines.length > 0,
      value: covidVaccines?.[0]?.name || 'Not specified',
      source: 'immunizations'
    }
  ];
};
