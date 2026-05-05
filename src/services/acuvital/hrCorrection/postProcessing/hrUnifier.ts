/**
 * Cross-Module HR Unification (MODULE 6) - EMERGENCY FIX
 * Ensures consistent HR values across VitalFusion + AI Biomarkers
 * VitalFusion HR → PRIMARY, AI Biomarkers HR → DERIVED
 */

import type { HRCorrectionLog } from './types';

export interface HRUnificationResult {
  hr_vitalfusion: number;
  hr_ai_biomarkers: number;
  hr_display: number;
  unified: boolean;
  unification_reason: string;
}

// Global state for cross-module HR unification
let lastUnifiedHR: number | null = null;
let unificationEnabled = true;

/**
 * Unify HR values across modules
 * VitalFusion HR is PRIMARY, AI Biomarkers HR is DERIVED
 * Never display divergent HR values
 */
export function unifyHR(
  hrVitalFusion: number,
  hrAIBiomarkers: number | null,
  logs: HRCorrectionLog[]
): HRUnificationResult {
  if (!unificationEnabled) {
    return {
      hr_vitalfusion: hrVitalFusion,
      hr_ai_biomarkers: hrAIBiomarkers || hrVitalFusion,
      hr_display: hrVitalFusion,
      unified: false,
      unification_reason: 'Unification disabled'
    };
  }

  // VitalFusion is always PRIMARY
  const hrDisplay = hrVitalFusion;
  lastUnifiedHR = hrDisplay;

  // Check for divergence
  const divergence = hrAIBiomarkers ? Math.abs(hrVitalFusion - hrAIBiomarkers) : 0;
  const isSignificantDivergence = divergence > 5;

  if (isSignificantDivergence && hrAIBiomarkers) {
    logs.push({
      timestamp: Date.now(),
      hr_before: hrAIBiomarkers,
      hr_after: hrVitalFusion,
      correction_module: 'hr_unifier',
      correction_reason: `AI Biomarkers HR (${hrAIBiomarkers}) overridden by VitalFusion PRIMARY (${hrVitalFusion}), divergence: ${divergence.toFixed(1)} BPM`,
      confidence_before: 1,
      confidence_after: 1,
      metadata: {
        divergence,
        primary_source: 'vitalfusion',
        derived_source: 'ai_biomarkers'
      }
    });
  }

  return {
    hr_vitalfusion: hrVitalFusion,
    hr_ai_biomarkers: hrAIBiomarkers || hrVitalFusion,
    hr_display: hrDisplay,
    unified: true,
    unification_reason: isSignificantDivergence 
      ? `Divergence corrected: VitalFusion (${hrVitalFusion}) vs AI Biomarkers (${hrAIBiomarkers})`
      : 'No significant divergence'
  };
}

/**
 * Get the last unified HR for derived modules
 */
export function getUnifiedHR(): number | null {
  return lastUnifiedHR;
}

/**
 * Set unified HR externally (for cross-module sync)
 */
export function setUnifiedHR(hr: number): void {
  lastUnifiedHR = hr;
}

/**
 * Enable/disable HR unification (for rollback switch)
 */
export function setUnificationEnabled(enabled: boolean): void {
  unificationEnabled = enabled;
}

/**
 * Check if unification is enabled
 */
export function isUnificationEnabled(): boolean {
  return unificationEnabled;
}

/**
 * Reset unification state
 */
export function resetUnificationState(): void {
  lastUnifiedHR = null;
}
