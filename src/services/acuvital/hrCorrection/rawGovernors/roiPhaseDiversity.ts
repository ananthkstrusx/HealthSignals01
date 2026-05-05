/**
 * ROI Phase Diversity Gate
 * id: spectrasense.pulse.roi_phase_diversity
 * role: system
 * stage: raw_signal_processing
 * applies_to: [HR]
 * 
 * Problem fixed: Global lighting/exposure oscillations (perfectly in-phase ROIs)
 * 
 * Rule:
 *   require:
 *     - roi_phase_std_radians >= 0.15
 * 
 * constraints:
 *   - compute_across_independent_facial_rois
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: global_oscillation_detected
 */

export interface RoiPhaseDiversityResult {
  passed: boolean;
  phaseStdRadians: number;
  minRequiredPhaseStd: number;
  roiPhases: Record<string, number>;
  roiCount: number;
  reason: string;
  logReason: string;
}

export const MIN_PHASE_STD_RADIANS = 0.15;

/**
 * Check if ROI signals have sufficient phase diversity
 * Global illumination oscillations affect all ROIs simultaneously (in-phase)
 * Real cardiac pulse has phase differences due to blood flow propagation
 */
export function checkRoiPhaseDiversity(
  roiSignals: Record<string, number[]>,
  fps: number,
  targetFrequencyHz: number
): RoiPhaseDiversityResult {
  const roiNames = Object.keys(roiSignals);
  
  // Need at least 2 ROIs to check phase diversity
  if (roiNames.length < 2) {
    return {
      passed: true, // Skip check if insufficient ROIs
      phaseStdRadians: 0,
      minRequiredPhaseStd: MIN_PHASE_STD_RADIANS,
      roiPhases: {},
      roiCount: roiNames.length,
      reason: 'insufficient_rois_skipping_phase_check',
      logReason: 'phase_diversity_skipped'
    };
  }
  
  // Calculate phase at target frequency for each ROI
  const roiPhases: Record<string, number> = {};
  
  for (const roiName of roiNames) {
    const signal = roiSignals[roiName];
    if (signal && signal.length > 0) {
      const phase = calculatePhaseAtFrequency(signal, fps, targetFrequencyHz);
      roiPhases[roiName] = phase;
    }
  }
  
  const phases = Object.values(roiPhases);
  
  if (phases.length < 2) {
    return {
      passed: true, // Skip if couldn't calculate enough phases
      phaseStdRadians: 0,
      minRequiredPhaseStd: MIN_PHASE_STD_RADIANS,
      roiPhases,
      roiCount: phases.length,
      reason: 'insufficient_valid_phases',
      logReason: 'phase_diversity_skipped'
    };
  }
  
  // Calculate circular standard deviation of phases
  // Use circular statistics since phases wrap around at 2π
  const phaseStdRadians = calculateCircularStd(phases);
  
  const passed = phaseStdRadians >= MIN_PHASE_STD_RADIANS;
  
  let reason: string;
  if (passed) {
    reason = `phase_diversity_valid_std_${phaseStdRadians.toFixed(3)}_>=_${MIN_PHASE_STD_RADIANS}`;
  } else {
    reason = `global_oscillation_detected_phase_std_${phaseStdRadians.toFixed(3)}_<_${MIN_PHASE_STD_RADIANS}`;
  }
  
  if (!passed) {
    console.log(`🚫 [ROI_PHASE_DIVERSITY] Phase std=${phaseStdRadians.toFixed(3)} rad < ${MIN_PHASE_STD_RADIANS} - global oscillation detected`);
  } else {
    console.log(`✅ [ROI_PHASE_DIVERSITY] Phase std=${phaseStdRadians.toFixed(3)} rad - sufficient diversity`);
  }
  
  return {
    passed,
    phaseStdRadians,
    minRequiredPhaseStd: MIN_PHASE_STD_RADIANS,
    roiPhases,
    roiCount: roiNames.length,
    reason,
    logReason: passed ? 'phase_diversity_valid' : 'global_oscillation_detected'
  };
}

/**
 * Calculate phase at a specific frequency using DFT
 */
function calculatePhaseAtFrequency(signal: number[], fps: number, frequencyHz: number): number {
  const n = signal.length;
  const omega = (2 * Math.PI * frequencyHz) / fps;
  
  // Calculate DFT at target frequency
  let realPart = 0;
  let imagPart = 0;
  
  for (let i = 0; i < n; i++) {
    realPart += signal[i] * Math.cos(omega * i);
    imagPart += signal[i] * Math.sin(omega * i);
  }
  
  // Return phase in radians [-π, π]
  return Math.atan2(imagPart, realPart);
}

/**
 * Calculate circular standard deviation for phase values
 * Handles wraparound at 2π correctly
 */
function calculateCircularStd(phases: number[]): number {
  if (phases.length < 2) return 0;
  
  // Calculate mean resultant length (R)
  let sumCos = 0;
  let sumSin = 0;
  
  for (const phase of phases) {
    sumCos += Math.cos(phase);
    sumSin += Math.sin(phase);
  }
  
  const meanCos = sumCos / phases.length;
  const meanSin = sumSin / phases.length;
  const R = Math.sqrt(meanCos * meanCos + meanSin * meanSin);
  
  // Circular standard deviation: sqrt(-2 * ln(R))
  // Clamp R to avoid numerical issues
  const Rclamped = Math.min(1, Math.max(0.001, R));
  const circularStd = Math.sqrt(-2 * Math.log(Rclamped));
  
  return circularStd;
}
