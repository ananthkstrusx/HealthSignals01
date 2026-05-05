/**
 * AcuVital One - Scan Acceptance Gate Hook
 * 
 * Uses ISSI (Intra-Scan Stability Index) to determine scan acceptance.
 * ISSI is the ONLY technique that can gate scan acceptance.
 * 
 * SAFETY:
 * - Only ISSI affects scan gating
 * - Unstable scans are rejected with clear reason
 * - Provides stability classification for UI feedback
 */

import { useMemo } from 'react';
import type { AggregatedModifiers } from '@/services/acuvital/advancedTechniques/types';

export interface ScanAcceptanceState {
  /** Whether scan is accepted */
  accepted: boolean;
  
  /** Rejection reason (if rejected) */
  rejectionReason: string | null;
  
  /** ISSI stability score (0-1) */
  stabilityScore: number;
  
  /** Stability classification */
  stabilityClass: 'Stable' | 'Variable' | 'Unstable';
  
  /** Recommendation for user */
  userMessage: string;
  
  /** Whether rescan is recommended */
  rescanRecommended: boolean;
}

/**
 * Hook to determine scan acceptance based on ISSI
 * 
 * Usage:
 * ```tsx
 * const { accepted, userMessage, stabilityClass } = useScanAcceptanceGate(modifiers);
 * 
 * if (!accepted) {
 *   return <RescanPrompt message={userMessage} />;
 * }
 * ```
 */
export function useScanAcceptanceGate(
  modifiers: AggregatedModifiers | null
): ScanAcceptanceState {
  return useMemo(() => {
    if (!modifiers) {
      // No modifiers = accept scan (techniques not run)
      return {
        accepted: true,
        rejectionReason: null,
        stabilityScore: 1.0,
        stabilityClass: 'Stable' as const,
        userMessage: 'Scan ready for processing.',
        rescanRecommended: false,
      };
    }

    const { scanAcceptance } = modifiers;
    const { pass, reason, issiScore, issiClass } = scanAcceptance;

    let userMessage: string;
    let rescanRecommended = false;

    switch (issiClass) {
      case 'Stable':
        userMessage = 'Scan conditions are excellent.';
        break;
      case 'Variable':
        userMessage = 'Some movement detected during scan. Results may have reduced precision.';
        rescanRecommended = false;
        break;
      case 'Unstable':
        userMessage = 'Too much movement detected. Please remain still and try again.';
        rescanRecommended = true;
        break;
      default:
        userMessage = 'Scan processing...';
    }

    return {
      accepted: pass,
      rejectionReason: reason,
      stabilityScore: issiScore,
      stabilityClass: issiClass,
      userMessage,
      rescanRecommended,
    };
  }, [modifiers]);
}

export default useScanAcceptanceGate;
