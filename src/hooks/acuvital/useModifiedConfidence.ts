/**
 * AcuVital One - Modified Confidence Hook
 * 
 * Applies advanced technique modifiers to base confidence scores.
 * 
 * SAFETY:
 * - Confidence is capped at 98%
 * - Modifiers are bounded by validation rules
 * - Provides breakdown for audit/debugging
 */

import { useMemo } from 'react';
import type { AggregatedModifiers } from '@/services/acuvital/advancedTechniques/types';
import { applyConfidenceModifiers } from '@/services/acuvital/advancedTechniques/modifiersRegistry';

export interface ConfidenceBreakdown {
  base: number;
  techniqueAdjustment: number;
  final: number;
  techniquesApplied: string[];
}

export interface UseModifiedConfidenceReturn {
  /** Final adjusted confidence (0-0.98) */
  adjustedConfidence: number;
  
  /** Detailed breakdown */
  breakdown: ConfidenceBreakdown;
  
  /** Whether confidence was reduced */
  wasReduced: boolean;
  
  /** Whether confidence was boosted */
  wasBoosted: boolean;
}

/**
 * Hook to apply advanced technique modifiers to confidence scores
 * 
 * Usage:
 * ```tsx
 * const { adjustedConfidence, breakdown } = useModifiedConfidence(
 *   baseConfidence,
 *   advancedModifiers
 * );
 * ```
 */
export function useModifiedConfidence(
  baseConfidence: number,
  modifiers: AggregatedModifiers | null
): UseModifiedConfidenceReturn {
  return useMemo(() => {
    if (!modifiers) {
      return {
        adjustedConfidence: baseConfidence,
        breakdown: {
          base: baseConfidence,
          techniqueAdjustment: 0,
          final: baseConfidence,
          techniquesApplied: [],
        },
        wasReduced: false,
        wasBoosted: false,
      };
    }

    const adjusted = applyConfidenceModifiers(baseConfidence, modifiers);
    const adjustment = modifiers.confidenceAdjustment;

    return {
      adjustedConfidence: adjusted,
      breakdown: {
        base: baseConfidence,
        techniqueAdjustment: adjustment,
        final: adjusted,
        techniquesApplied: modifiers.techniquesComputed,
      },
      wasReduced: adjustment < 0,
      wasBoosted: adjustment > 0,
    };
  }, [baseConfidence, modifiers]);
}

export default useModifiedConfidence;
