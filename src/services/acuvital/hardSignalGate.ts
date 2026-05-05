/**
 * Hard Signal Gate Service
 * 
 * Non-negotiable scan rejection at pipeline entry.
 * Checks four conditions simultaneously — ALL must pass.
 * If any fail, the scan is rejected before estimation engines run.
 * 
 * This is the single biggest lever for sensitivity and specificity.
 */

export interface HardSignalGateInput {
  /** PSNR ratio (0-1) from psnrService */
  psnr: number;
  /** Motion score (0-1) from signal conditioning */
  motionScore: number;
  /** Illumination stability score (0-1) from lighting estimation */
  illuminationStability: number;
  /** Skin ROI confidence (0-1) */
  roiConfidence: number;
}

export interface HardSignalGateResult {
  /** Whether the scan passes the hard gate */
  passed: boolean;
  /** Reasons for rejection (empty if passed) */
  rejectionReasons: string[];
  /** Per-check results for audit */
  checks: {
    psnr: { passed: boolean; value: number; threshold: number };
    motion: { passed: boolean; value: number; threshold: number };
    illumination: { passed: boolean; value: number; threshold: number };
    roi: { passed: boolean; value: number; threshold: number };
  };
}

// Non-negotiable thresholds
const THRESHOLDS = {
  PSNR_MIN: 0.40,              // Below this = INSUFFICIENT signal purity
  MOTION_MAX: 0.30,            // Above this = too much movement
  ILLUMINATION_MIN: 0.40,     // Below this = unstable lighting
  ROI_CONFIDENCE_MIN: 0.50,   // Below this = unreliable skin ROI
} as const;

/**
 * Run the hard signal gate.
 * Returns passed=false if ANY condition fails.
 */
export function runHardSignalGate(input: HardSignalGateInput): HardSignalGateResult {
  const rejectionReasons: string[] = [];

  const psnrPassed = input.psnr >= THRESHOLDS.PSNR_MIN;
  if (!psnrPassed) {
    rejectionReasons.push(`PSNR ${input.psnr.toFixed(2)} < ${THRESHOLDS.PSNR_MIN} (insufficient signal purity)`);
  }

  const motionPassed = input.motionScore <= THRESHOLDS.MOTION_MAX;
  if (!motionPassed) {
    rejectionReasons.push(`Motion ${input.motionScore.toFixed(2)} > ${THRESHOLDS.MOTION_MAX} (excessive movement)`);
  }

  const illuminationPassed = input.illuminationStability >= THRESHOLDS.ILLUMINATION_MIN;
  if (!illuminationPassed) {
    rejectionReasons.push(`Illumination stability ${input.illuminationStability.toFixed(2)} < ${THRESHOLDS.ILLUMINATION_MIN} (unstable lighting)`);
  }

  const roiPassed = input.roiConfidence >= THRESHOLDS.ROI_CONFIDENCE_MIN;
  if (!roiPassed) {
    rejectionReasons.push(`ROI confidence ${input.roiConfidence.toFixed(2)} < ${THRESHOLDS.ROI_CONFIDENCE_MIN} (unreliable skin region)`);
  }

  const passed = psnrPassed && motionPassed && illuminationPassed && roiPassed;

  if (!passed) {
    console.warn('🚫 Hard Signal Gate REJECTED:', rejectionReasons.join('; '));
  }

  return {
    passed,
    rejectionReasons,
    checks: {
      psnr: { passed: psnrPassed, value: input.psnr, threshold: THRESHOLDS.PSNR_MIN },
      motion: { passed: motionPassed, value: input.motionScore, threshold: THRESHOLDS.MOTION_MAX },
      illumination: { passed: illuminationPassed, value: input.illuminationStability, threshold: THRESHOLDS.ILLUMINATION_MIN },
      roi: { passed: roiPassed, value: input.roiConfidence, threshold: THRESHOLDS.ROI_CONFIDENCE_MIN },
    },
  };
}

export { THRESHOLDS as HARD_SIGNAL_GATE_THRESHOLDS };
