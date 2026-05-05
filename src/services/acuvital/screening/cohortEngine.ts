/**
 * PSL: Cohort Engine
 * 
 * Builds cohort key from user demographics for distribution lookup.
 */

import type { CohortDemographics, CohortKey } from './types';

/**
 * Derive BMI band from numeric BMI value.
 */
export function deriveBmiBand(bmi?: number): string {
  if (!bmi) return 'unknown';
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

/**
 * Derive age band from numeric age.
 */
export function deriveAgeBand(age?: number): string {
  if (!age) return 'unknown';
  if (age < 18) return 'pediatric';
  if (age < 30) return '18-29';
  if (age < 45) return '30-44';
  if (age < 60) return '45-59';
  return '60+';
}

/**
 * Build a composite cohort key from demographics.
 * Falls back to "default" if no dimensions available.
 */
export function buildCohortKey(demographics: CohortDemographics): CohortKey {
  const parts: string[] = [];
  
  if (demographics.region) parts.push(demographics.region.toLowerCase());
  if (demographics.gender) parts.push(demographics.gender.toLowerCase());
  if (demographics.ageBand) parts.push(demographics.ageBand);
  if (demographics.bmiBand) parts.push(demographics.bmiBand);
  if (demographics.fitzpatrick) parts.push(`fitz_${demographics.fitzpatrick}`);
  if (demographics.ethnicity) parts.push(demographics.ethnicity.toLowerCase());

  const key = parts.length > 0 ? parts.join('_') : 'default';

  return { key, dimensions: demographics };
}
