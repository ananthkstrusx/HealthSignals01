/**
 * useCISMetrics — React hook wiring cross-system data into CIS/RAI/Drift engines
 * 
 * Consumes:
 * - HRV data from circadian sessions
 * - Hb Intelligence FatigueIndex
 * - PhysioTrace PTIState
 * - AcuRhythm rhythm metrics
 * 
 * AI Estimate – Not for Diagnostics
 */

import { useMemo } from 'react';
import { computeNHV } from '@/services/acuvital/circadian/hrvNormalizationEngine';
import { computeCIS } from '@/services/acuvital/circadian/circadianIntegrityEngine';
import { computeAmplifiedRAI } from '@/services/acuvital/circadian/raiCircadianAmplification';
import { detectDrift } from '@/services/acuvital/circadian/driftWarningEngine';
import type {
  NHVResult,
  CISResult,
  RAIAmplificationResult,
  DriftAlert,
  WarningCue,
  CrossSystemInput,
  CrossSystemModifiers,
} from '@/services/acuvital/circadian/types/cisTypes';
import type { FatigueLevel } from '@/services/acuvital/hb/hbTypes';
import type { PTIReserveState } from '@/services/pti/ptiReasoningEngine';
import type { RhythmState } from '@/components/acurhythm/types';

export interface CISMetricsInput {
  /** Current RMSSD value in ms */
  currentRMSSD?: number;
  /** Recent RMSSD history (14-21 days) for personal baseline */
  rmssdHistory?: number[];
  /** User age for population fallback */
  age?: number;
  /** Day HR values */
  dayHRValues?: number[];
  /** Night HR values */
  nightHRValues?: number[];
  /** Day HRV values */
  dayHRVValues?: number[];
  /** Night HRV values */
  nightHRVValues?: number[];
  /** HR history for stability (7-14 days) */
  hrHistory?: number[];
  /** HRV history for stability */
  hrvHistory?: number[];
  /** Base risk from existing trend data (0-1) */
  baseRisk?: number;
  /** NHV history for drift detection */
  nhvHistory?: number[];
  /** CIS history for drift detection */
  cisHistory?: number[];
  /** Night HR for recovery failure */
  nightHR?: number;
  /** Resting HR baseline */
  restingHRBaseline?: number;
  // Cross-system inputs
  fatigueClassification?: FatigueLevel;
  reserveState?: PTIReserveState;
  adaptationEffort?: 'low' | 'moderate' | 'high';
  rhythmVariability?: number;
  rhythmTrendStability?: number;
  rhythmState?: RhythmState;
}

export interface CISMetricsOutput {
  nhv: NHVResult | null;
  cis: CISResult | null;
  amplifiedRAI: RAIAmplificationResult | null;
  driftAlerts: DriftAlert[];
  warningCues: WarningCue[];
  crossSystemModifiers: CrossSystemModifiers;
  hasData: boolean;
}

export function useCISMetrics(input: CISMetricsInput): CISMetricsOutput {
  return useMemo(() => {
    const crossSystem: CrossSystemInput = {
      fatigueClassification: input.fatigueClassification,
      reserveState: input.reserveState,
      adaptationEffort: input.adaptationEffort,
      rhythmVariability: input.rhythmVariability,
      rhythmTrendStability: input.rhythmTrendStability,
      rhythmState: input.rhythmState,
    };

    // NHV
    let nhv: NHVResult | null = null;
    if (input.currentRMSSD !== undefined && input.currentRMSSD > 0) {
      nhv = computeNHV(input.currentRMSSD, input.rmssdHistory, input.age);
    }

    // CIS
    let cis: CISResult | null = null;
    const hasCISData = (input.dayHRValues?.length ?? 0) > 0 && (input.nightHRValues?.length ?? 0) > 0;
    if (hasCISData) {
      cis = computeCIS({
        dayHRValues: input.dayHRValues!,
        nightHRValues: input.nightHRValues!,
        dayHRVValues: input.dayHRVValues ?? [],
        nightHRVValues: input.nightHRVValues ?? [],
        hrvHistory: input.hrvHistory ?? [],
        hrHistory: input.hrHistory ?? [],
        crossSystem,
      });
    }

    // RAI Amplification
    let amplifiedRAI: RAIAmplificationResult | null = null;
    if (input.baseRisk !== undefined && cis) {
      amplifiedRAI = computeAmplifiedRAI(input.baseRisk, cis.score, crossSystem);
    }

    // Drift Detection
    const driftResult = detectDrift({
      nhvHistory: input.nhvHistory ?? [],
      cisHistory: input.cisHistory ?? [],
      currentNHV: nhv?.score ?? 75,
      currentCIS: cis?.score ?? 75,
      nightHR: input.nightHR,
      restingHRBaseline: input.restingHRBaseline,
      crossSystem,
    });

    // Default modifiers
    const crossSystemModifiers: CrossSystemModifiers = cis?.crossSystemModifiers ?? {
      fatigueImpact: 'None',
      rhythmQuality: 'Stable',
      reserveStatus: 'Adequate',
    };

    return {
      nhv,
      cis,
      amplifiedRAI,
      driftAlerts: driftResult.alerts,
      warningCues: driftResult.warningCues,
      crossSystemModifiers,
      hasData: nhv !== null || cis !== null,
    };
  }, [
    input.currentRMSSD, input.rmssdHistory, input.age,
    input.dayHRValues, input.nightHRValues, input.dayHRVValues, input.nightHRVValues,
    input.hrvHistory, input.hrHistory, input.baseRisk,
    input.nhvHistory, input.cisHistory, input.nightHR, input.restingHRBaseline,
    input.fatigueClassification, input.reserveState, input.adaptationEffort,
    input.rhythmVariability, input.rhythmTrendStability, input.rhythmState,
  ]);
}
