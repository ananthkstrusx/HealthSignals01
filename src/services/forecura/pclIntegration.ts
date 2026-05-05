/**
 * PCL Integration Layer
 * Bridges the Physiophotometric Correction Layer with existing systems
 */

import { 
  correctBiomarkers, 
  PCLContext, 
  BiomarkerType,
  EthnicityType,
  generateCorrectionMetadata,
  CorrectionMetadata
} from './physiophotometricCorrectionLayer';
import { BiomarkerReading } from '@/hooks/biomarkers/types';

/**
 * Build PCL context from biomarker reading and user profile
 */
export function buildPCLContext(
  reading: Partial<BiomarkerReading>,
  userProfile?: {
    fitzpatrick_type?: number;
    bmi?: number;
    ethnicity?: string;
    age?: number;
  }
): PCLContext {
  // Extract lighting conditions
  const lightingQuality = reading.confidence_score || 0.8;
  const colorTemp = 5000; // Default, could be extracted from od_values analysis
  
  // Extract physiological signals
  const hrvInstant = reading.vitals?.hrv || reading.biomarkers?.hrv;
  const temperature = reading.vitals?.temperature || reading.biomarkers?.temperature;
  
  // Motion is often encoded in confidence - inverse relationship
  const motionIndex = Math.max(0, 1 - (reading.confidence_score || 0.8));
  
  // Map ethnicity string to enum
  const ethnicityMap: Record<string, EthnicityType> = {
    'african': 'African',
    'asian': 'Asian',
    'caucasian': 'Caucasian',
    'hispanic': 'Hispanic',
    'latin': 'Latin',
    'middle_eastern': 'Middle Eastern',
  };
  
  const ethnicity = userProfile?.ethnicity 
    ? ethnicityMap[userProfile.ethnicity.toLowerCase()] || 'Other'
    : 'Other';

  return {
    fitzpatrickType: userProfile?.fitzpatrick_type || 3,
    bmi: userProfile?.bmi || 25,
    ethnicity,
    age: userProfile?.age,
    lightingQualityIndex: lightingQuality,
    colorTemperature: colorTemp,
    hrvInstant,
    hrvMean: 0.5, // Could be calculated from historical data
    temperature,
    motionIndex,
    hydration: 0.5, // Could be estimated from skin reflectance patterns
    vascularPulsatilityQuality: reading.confidence_score || 0.8,
    perfusionIndex: 0.7, // Could be derived from rPPG amplitude
  };
}

/**
 * Apply PCL corrections to a biomarker reading
 */
export function applyPCLCorrections(
  reading: BiomarkerReading,
  userProfile?: {
    fitzpatrick_type?: number;
    bmi?: number;
    ethnicity?: string;
    age?: number;
  }
): { 
  correctedReading: BiomarkerReading; 
  metadata: CorrectionMetadata;
} {
  const context = buildPCLContext(reading, userProfile);

  // Extract raw biomarker values
  const rawBiomarkers: Partial<Record<BiomarkerType, number>> = {
    HR: reading.vitals?.heart_rate || reading.biomarkers?.heart_rate,
    HbA1c: reading.biomarkers?.hbA1c,
    Bilirubin: reading.biomarkers?.bilirubin,
  };

  // Apply corrections
  const correctedBiomarkers = correctBiomarkers(rawBiomarkers, context);

  // Build corrected reading
  const correctedReading: BiomarkerReading = {
    ...reading,
    vitals: {
      ...reading.vitals,
      heart_rate: correctedBiomarkers.HR || reading.vitals?.heart_rate,
    },
    biomarkers: {
      ...reading.biomarkers,
      heart_rate: correctedBiomarkers.HR || reading.biomarkers?.heart_rate,
      hbA1c: correctedBiomarkers.HbA1c || reading.biomarkers?.hbA1c,
      bilirubin: correctedBiomarkers.Bilirubin || reading.biomarkers?.bilirubin,
    },
  };

  // Generate metadata for transparency
  const metadata = generateCorrectionMetadata(rawBiomarkers, correctedBiomarkers, context);

  return { correctedReading, metadata };
}

/**
 * Apply PCL corrections to VitalFusion data structure
 */
export function applyPCLToVitalFusion(
  vitalData: any,
  userProfile?: {
    fitzpatrick_type?: number;
    bmi?: number;
    ethnicity?: string;
    age?: number;
  }
): any {
  // Build context from VitalFusion data
  const context: PCLContext = {
    fitzpatrickType: userProfile?.fitzpatrick_type || 3,
    bmi: userProfile?.bmi || 25,
    ethnicity: (userProfile?.ethnicity as EthnicityType) || 'Other',
    age: userProfile?.age,
    lightingQualityIndex: vitalData.metadata?.signal_quality || 0.8,
    colorTemperature: 5000,
    hrvInstant: vitalData.vital_biomarkers?.hrv,
    hrvMean: 0.5,
    temperature: vitalData.vital_biomarkers?.temperature,
    motionIndex: vitalData.metadata?.motion_detected ? 0.7 : 0.2,
    hydration: vitalData.metabolic_biomarkers?.hydration_status,
    vascularPulsatilityQuality: vitalData.metadata?.signal_quality || 0.8,
  };

  // Extract and correct biomarkers
  const rawBiomarkers: Partial<Record<BiomarkerType, number>> = {
    HR: vitalData.vital_biomarkers?.heart_rate,
    HbA1c: vitalData.metabolic_biomarkers?.hba1c,
    Bilirubin: vitalData.metabolic_biomarkers?.bilirubin,
  };

  const correctedBiomarkers = correctBiomarkers(rawBiomarkers, context);

  // Return corrected VitalFusion data
  return {
    ...vitalData,
    vital_biomarkers: {
      ...vitalData.vital_biomarkers,
      heart_rate: correctedBiomarkers.HR || vitalData.vital_biomarkers?.heart_rate,
    },
    metabolic_biomarkers: {
      ...vitalData.metabolic_biomarkers,
      hba1c: correctedBiomarkers.HbA1c || vitalData.metabolic_biomarkers?.hba1c,
      bilirubin: correctedBiomarkers.Bilirubin || vitalData.metabolic_biomarkers?.bilirubin,
    },
    pcl_metadata: generateCorrectionMetadata(rawBiomarkers, correctedBiomarkers, context),
  };
}
