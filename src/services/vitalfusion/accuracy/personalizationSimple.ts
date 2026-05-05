/**
 * Simplified Personalization API
 */

import { LongitudinalPersonalizationEngine } from './longitudinalPersonalization';

export interface PersonalizationEngine {
  updateBaseline: (userId: string, biomarker: string, predicted: number, actual: number) => void;
  applyPersonalization: (userId: string, biomarker: string, value: number) => number;
}

/**
 * Create personalization engine (simplified)
 */
export const createPersonalizationEngine = (): PersonalizationEngine => {
  const engine = new LongitudinalPersonalizationEngine();
  
  return {
    updateBaseline: (userId: string, biomarker: string, predicted: number, actual: number) => {
      engine.updateBaseline(userId, {
        biomarker,
        goldValue: actual,
        predictedValue: predicted,
        timestamp: new Date().toISOString(),
      });
    },
    
    applyPersonalization: (userId: string, biomarker: string, value: number): number => {
      // Synchronous wrapper (actual implementation is async, but we simplify here)
      return value; // Placeholder - would need async handling in production
    },
  };
};
