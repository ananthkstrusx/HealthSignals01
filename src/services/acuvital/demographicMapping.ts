/**
 * AcuVital One - Demographic Mapping Service
 * 
 * Maps user-provided nationality to ethnicity baselines for physiological weighting.
 * NOTE: Ethnicity is NEVER inferred from video - only from user-provided profile data.
 * This maintains fairness and avoids demographic inference from facial features.
 */

import type { Ethnicity } from '@/types/governedSyntheticData';

/**
 * Maps nationality to ethnicity baseline category for physiological weighting
 * Uses user-provided nationality from profile (explicit consent)
 */
export function mapNationalityToEthnicity(nationality: string | null | undefined): Ethnicity | null {
  if (!nationality) return null;
  
  const normalizedNationality = nationality.toLowerCase().trim();
  
  const NATIONALITY_TO_ETHNICITY: Record<string, Ethnicity> = {
    // South Asian
    'indian': 'indian_south_asian',
    'pakistani': 'indian_south_asian',
    'bangladeshi': 'indian_south_asian',
    'sri lankan': 'indian_south_asian',
    'nepalese': 'indian_south_asian',
    'bhutanese': 'indian_south_asian',
    'maldivian': 'indian_south_asian',
    'afghan': 'indian_south_asian',
    
    // East Asian
    'chinese': 'asian_east_asian',
    'japanese': 'asian_east_asian',
    'korean': 'asian_east_asian',
    'taiwanese': 'asian_east_asian',
    'mongolian': 'asian_east_asian',
    
    // Southeast Asian (mapped to East Asian for now)
    'vietnamese': 'asian_east_asian',
    'thai': 'asian_east_asian',
    'malaysian': 'asian_east_asian',
    'singaporean': 'asian_east_asian',
    'indonesian': 'asian_east_asian',
    'filipino': 'asian_east_asian',
    'burmese': 'asian_east_asian',
    'cambodian': 'asian_east_asian',
    
    // Middle Eastern / MENA
    'saudi': 'middle_eastern_mena',
    'saudi arabian': 'middle_eastern_mena',
    'emirati': 'middle_eastern_mena',
    'uae': 'middle_eastern_mena',
    'qatari': 'middle_eastern_mena',
    'kuwaiti': 'middle_eastern_mena',
    'bahraini': 'middle_eastern_mena',
    'omani': 'middle_eastern_mena',
    'yemeni': 'middle_eastern_mena',
    'iraqi': 'middle_eastern_mena',
    'iranian': 'middle_eastern_mena',
    'persian': 'middle_eastern_mena',
    'lebanese': 'middle_eastern_mena',
    'syrian': 'middle_eastern_mena',
    'jordanian': 'middle_eastern_mena',
    'palestinian': 'middle_eastern_mena',
    'israeli': 'middle_eastern_mena',
    'egyptian': 'middle_eastern_mena',
    'libyan': 'middle_eastern_mena',
    'tunisian': 'middle_eastern_mena',
    'algerian': 'middle_eastern_mena',
    'moroccan': 'middle_eastern_mena',
    'turkish': 'middle_eastern_mena',
    
    // Caucasian / Western
    'american': 'american_caucasian',
    'us': 'american_caucasian',
    'usa': 'american_caucasian',
    'canadian': 'american_caucasian',
    'british': 'american_caucasian',
    'english': 'american_caucasian',
    'scottish': 'american_caucasian',
    'welsh': 'american_caucasian',
    'irish': 'american_caucasian',
    'german': 'american_caucasian',
    'french': 'american_caucasian',
    'italian': 'american_caucasian',
    'spanish': 'american_caucasian',
    'portuguese': 'american_caucasian',
    'dutch': 'american_caucasian',
    'belgian': 'american_caucasian',
    'swiss': 'american_caucasian',
    'austrian': 'american_caucasian',
    'polish': 'american_caucasian',
    'russian': 'american_caucasian',
    'ukrainian': 'american_caucasian',
    'swedish': 'american_caucasian',
    'norwegian': 'american_caucasian',
    'danish': 'american_caucasian',
    'finnish': 'american_caucasian',
    'greek': 'american_caucasian',
    'australian': 'american_caucasian',
    'new zealander': 'american_caucasian',
    
    // Note: African and Latin American would need their own baseline categories
    // For now, using american_caucasian as a fallback (to be expanded)
  };
  
  return NATIONALITY_TO_ETHNICITY[normalizedNationality] || null;
}

/**
 * Profile completeness check for demographic weighting
 */
export interface ProfileCompletenessResult {
  hasAge: boolean;
  hasGender: boolean;
  hasBmi: boolean;
  hasNationality: boolean;
  hasFitzpatrick: boolean;
  completenessScore: number; // 0-1
  demographicConfidenceBoost: number; // 0-0.20
  missingFields: string[];
}

export function calculateProfileCompleteness(profile: {
  age?: number;
  gender?: string;
  bmi?: number;
  nationality?: string;
  fitzpatrickType?: string;
}): ProfileCompletenessResult {
  const hasAge = !!profile.age && profile.age > 0;
  const hasGender = !!profile.gender;
  const hasBmi = !!profile.bmi && profile.bmi > 10;
  const hasNationality = !!profile.nationality;
  const hasFitzpatrick = !!profile.fitzpatrickType;
  
  const fields = [hasAge, hasGender, hasBmi, hasNationality, hasFitzpatrick];
  const completedCount = fields.filter(Boolean).length;
  const completenessScore = completedCount / fields.length;
  
  // Calculate confidence boost based on which fields are available
  const demographicConfidenceBoost = 
    (hasAge ? 0.05 : 0) +
    (hasGender ? 0.02 : 0) +
    (hasBmi ? 0.03 : 0) +
    (hasNationality ? 0.05 : 0) +
    (hasFitzpatrick ? 0.05 : 0);
  
  const missingFields: string[] = [];
  if (!hasAge) missingFields.push('Age');
  if (!hasGender) missingFields.push('Gender');
  if (!hasBmi) missingFields.push('BMI (Height/Weight)');
  if (!hasNationality) missingFields.push('Nationality');
  if (!hasFitzpatrick) missingFields.push('Skin Type');
  
  return {
    hasAge,
    hasGender,
    hasBmi,
    hasNationality,
    hasFitzpatrick,
    completenessScore,
    demographicConfidenceBoost,
    missingFields,
  };
}

/**
 * Calculate BMI from height and weight
 */
export function calculateBMI(heightCm: number | null, weightKg: number | null): number | null {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

// ============================================================================
// DEMOGRAPHIC RESOLVER HELPERS
// ============================================================================

import type { GovernedAgeBand, BiologicalSex } from '@/types/governedSyntheticData';

/**
 * Compute age band from date of birth string
 */
export function computeAgeBand(dateOfBirth: string | null | undefined): GovernedAgeBand | null {
  if (!dateOfBirth) return null;
  
  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime())) return null;
  
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  
  return ageToAgeBand(age);
}

/**
 * Convert numeric age to governed age band
 */
export function ageToAgeBand(age: number): GovernedAgeBand | null {
  if (age < 16) return null; // Under-16 excluded
  if (age <= 25) return '16-25';
  if (age <= 40) return '26-40';
  if (age <= 55) return '41-55';
  if (age <= 70) return '56-70';
  if (age <= 79) return '71-79';
  return '80-95+';
}

/**
 * Compute numeric age from date of birth
 */
export function computeAge(dateOfBirth: string | null | undefined): number | null {
  if (!dateOfBirth) return null;
  
  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime())) return null;
  
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  
  return age;
}

/**
 * Map profile gender to BiologicalSex for baseline purposes
 * Returns null if gender doesn't map to a biological sex baseline
 */
export function mapGenderToBiologicalSex(gender: string | null | undefined): BiologicalSex | null {
  if (!gender) return null;
  
  const normalized = gender.toLowerCase().trim();
  
  if (normalized === 'male' || normalized === 'm') return 'male';
  if (normalized === 'female' || normalized === 'f') return 'female';
  
  // Non-binary / other / prefer_not_to_say: no biological sex baseline applied
  return null;
}

/**
 * Clinical conditions that affect population baselines
 */
export type ClinicalCondition = 
  | 'hypertension'
  | 'type_2_diabetes'
  | 'prediabetes'
  | 'metabolic_syndrome'
  | 'copd'
  | 'asthma'
  | 'ckd'
  | 'anemia';

/**
 * Map comorbidity database records to clinical conditions for baseline adjustment
 */
export function mapComorbiditesToConditions(comorbidities: any[]): ClinicalCondition[] {
  if (!comorbidities || comorbidities.length === 0) return [];
  
  const conditions: ClinicalCondition[] = [];
  
  for (const c of comorbidities) {
    const name = (c.name || c.condition || '').toLowerCase().trim();
    
    if (name.includes('hypertension') || name.includes('high blood pressure')) {
      conditions.push('hypertension');
    }
    if (name.includes('type 2 diabetes') || name.includes('t2dm') || name.includes('diabetes mellitus type 2')) {
      conditions.push('type_2_diabetes');
    }
    if (name.includes('prediabetes') || name.includes('pre-diabetes') || name.includes('impaired glucose')) {
      conditions.push('prediabetes');
    }
    if (name.includes('metabolic syndrome')) {
      conditions.push('metabolic_syndrome');
    }
    if (name.includes('copd') || name.includes('chronic obstructive')) {
      conditions.push('copd');
    }
    if (name.includes('asthma')) {
      conditions.push('asthma');
    }
    if (name.includes('ckd') || name.includes('chronic kidney') || name.includes('renal disease')) {
      conditions.push('ckd');
    }
    if (name.includes('anemia') || name.includes('anaemia')) {
      conditions.push('anemia');
    }
  }
  
  // Deduplicate
  return [...new Set(conditions)];
}
