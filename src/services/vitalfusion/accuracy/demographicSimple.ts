/**
 * Simplified Demographic Corrections API
 */

import { DemographicModelingEngine, type DemographicProfile } from './demographicModeling';

const engine = new DemographicModelingEngine();

export type { DemographicProfile };

/**
 * Apply demographic corrections (simplified function)
 */
export const applyDemographicCorrections = (
  biomarker: string,
  value: number,
  demographics: DemographicProfile
): number => {
  const result = engine.applyDemographicCorrections(biomarker, value, demographics);
  return result.correctedValue;
};
