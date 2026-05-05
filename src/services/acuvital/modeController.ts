/**
 * AcuVital One — Dual Mode Controller
 * 
 * Centralizes mode determination (calibrated vs uncalibrated) and weight configuration.
 * - Calibrated: anchor exists AND anchor age < 30 days
 * - Uncalibrated: no anchor OR anchor age > 30 days
 */

import { computeAnchorWeight, type AnchorWeightResult } from './anchorAgingService';

export type EstimationMode = 'calibrated' | 'uncalibrated';

export interface ModeWeights {
  signalWeight: number;
  anchorWeight: number;
  demographicPriorWeight: number;
  confidenceCap: number;
}

export interface ModeConfig {
  mode: EstimationMode;
  weights: ModeWeights;
  anchorAging: AnchorWeightResult | null;
  sbpCeiling: number;
  dbpCeiling: number;
  hrMin: number;
  hrMax: number;
}

/**
 * Age-aware SBP/DBP ceilings for uncalibrated mode.
 */
function getAgeSBPCeiling(age?: number): number {
  if (!age) return 150;
  if (age < 40) return 150;
  if (age <= 60) return 170;
  return 190;
}

function getAgeDBPCeiling(age?: number): number {
  if (!age) return 90;
  if (age < 40) return 90;
  if (age <= 60) return 100;
  return 105;
}

/**
 * Determine estimation mode and weight configuration.
 */
export function resolveMode(params: {
  hasAnchor: boolean;
  anchorTimestamp?: Date | string | null;
  demographicAge?: number;
  baseAnchorWeight?: number;
}): ModeConfig {
  const { hasAnchor, anchorTimestamp, demographicAge, baseAnchorWeight = 0.40 } = params;

  // Check anchor aging
  let anchorAging: AnchorWeightResult | null = null;
  let isCalibrated = false;

  if (hasAnchor) {
    anchorAging = computeAnchorWeight(baseAnchorWeight, anchorTimestamp);
    isCalibrated = !anchorAging.isExpired;
  }

  if (isCalibrated && anchorAging) {
    return {
      mode: 'calibrated',
      weights: {
        signalWeight: anchorAging.signalWeight,
        anchorWeight: anchorAging.anchorWeight,
        demographicPriorWeight: 0,
        confidenceCap: 0.95,
      },
      anchorAging,
      sbpCeiling: 180,
      dbpCeiling: 110,
      hrMin: 40,
      hrMax: 180,
    };
  }

  // Uncalibrated mode
  return {
    mode: 'uncalibrated',
    weights: {
      signalWeight: 0.85,
      anchorWeight: 0,
      demographicPriorWeight: 0.15,
      confidenceCap: 0.70,
    },
    anchorAging: null,
    sbpCeiling: getAgeSBPCeiling(demographicAge),
    dbpCeiling: getAgeDBPCeiling(demographicAge),
    hrMin: 40,
    hrMax: 180,
  };
}
