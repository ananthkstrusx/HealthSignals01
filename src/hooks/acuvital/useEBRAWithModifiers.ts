/**
 * AcuVital One - EBRA with Modifiers Hook
 * 
 * Applies advanced technique amplifiers to EBRA computation.
 * 
 * SAFETY:
 * - EBRA is AMPLIFIED, never directly triggered
 * - Total amplification capped at 30%
 * - EPD can suppress false EBRA signals
 * - All amplifiers are multiplicative on base score
 */

import { useMemo } from 'react';
import type { AggregatedModifiers } from '@/services/acuvital/advancedTechniques/types';
import { applyEBRAModifiers } from '@/services/acuvital/advancedTechniques/modifiersRegistry';

export interface EBRAAmplificationBreakdown {
  baseScore: number;
  amplifiedScore: number;
  totalAmplification: number;
  techniqueBreakdown: {
    ptv: number;
    mra: number;
    crpc: number;
    rcpl: number;
    obvv: number;
    epd: number;
    issi: number;
    lsli: number;
  };
  wasAmplified: boolean;
  wasSuppressed: boolean;
}

export interface UseEBRAWithModifiersReturn {
  /** Final amplified EBRA score */
  amplifiedScore: number;
  
  /** Detailed breakdown */
  breakdown: EBRAAmplificationBreakdown;
  
  /** Risk band based on amplified score */
  riskBand: 'Stable' | 'Shallow Drift' | 'Moderate' | 'Deep' | 'Critical';
}

/**
 * Hook to apply advanced technique modifiers to EBRA score
 * 
 * Usage:
 * ```tsx
 * const { amplifiedScore, riskBand, breakdown } = useEBRAWithModifiers(
 *   baseEbraScore,
 *   advancedModifiers
 * );
 * ```
 */
export function useEBRAWithModifiers(
  baseEbraScore: number,
  modifiers: AggregatedModifiers | null
): UseEBRAWithModifiersReturn {
  return useMemo(() => {
    if (!modifiers) {
      return {
        amplifiedScore: baseEbraScore,
        breakdown: {
          baseScore: baseEbraScore,
          amplifiedScore: baseEbraScore,
          totalAmplification: 0,
          techniqueBreakdown: {
            ptv: 0, mra: 0, crpc: 0, rcpl: 0, 
            obvv: 0, epd: 0, issi: 0, lsli: 0,
          },
          wasAmplified: false,
          wasSuppressed: false,
        },
        riskBand: scoreToRiskBand(baseEbraScore),
      };
    }

    const amplified = applyEBRAModifiers(baseEbraScore, modifiers);
    const { breakdown } = modifiers.ebraAmplification;
    
    // EPD suppression detection
    const wasSuppressed = breakdown.epd < 0;
    const wasAmplified = modifiers.ebraAmplification.total > 0 && !wasSuppressed;

    return {
      amplifiedScore: amplified,
      breakdown: {
        baseScore: baseEbraScore,
        amplifiedScore: amplified,
        totalAmplification: modifiers.ebraAmplification.total,
        techniqueBreakdown: breakdown,
        wasAmplified,
        wasSuppressed,
      },
      riskBand: scoreToRiskBand(amplified),
    };
  }, [baseEbraScore, modifiers]);
}

/**
 * Convert EBRA score to risk band
 */
function scoreToRiskBand(score: number): 'Stable' | 'Shallow Drift' | 'Moderate' | 'Deep' | 'Critical' {
  if (score < 0.2) return 'Stable';
  if (score < 0.4) return 'Shallow Drift';
  if (score < 0.6) return 'Moderate';
  if (score < 0.8) return 'Deep';
  return 'Critical';
}

export default useEBRAWithModifiers;
