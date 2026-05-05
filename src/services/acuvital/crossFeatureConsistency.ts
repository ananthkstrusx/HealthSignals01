/**
 * Cross-Feature Consistency Check
 * 
 * Validates physiological coherence before PhysioTrace accepts scan data.
 * Incoherent single-metric shifts are down-weighted to improve specificity.
 * 
 * Coherent patterns (full weight):
 *   HR↑ + RR↑ + HRV↓ = stress response
 *   HR↓ + RR↓ + HRV↑ = recovery
 * 
 * Incoherent patterns (down-weighted):
 *   Only one metric shifts while others stable
 *   HR↓ + BP↑ + HRV unchanged = sensor noise likely
 */

export interface CrossFeatureInput {
  /** Change in HR from baseline (positive = increase) */
  hrDelta: number;
  /** Change in RR from baseline */
  rrDelta: number;
  /** Change in HRV from baseline (positive = increase) */
  hrvDelta: number;
  /** Change in BP from baseline */
  bpDelta: number;
  /** Significance thresholds */
  thresholds?: {
    hrSignificant: number;    // Default 5 bpm
    rrSignificant: number;    // Default 2 br/min
    hrvSignificant: number;   // Default 10 ms
    bpSignificant: number;    // Default 8 mmHg
  };
}

export interface CrossFeatureResult {
  /** Per-metric weight multiplier (0.5 to 1.0) */
  weights: {
    hr: number;
    rr: number;
    hrv: number;
    bp: number;
  };
  /** Whether the pattern is physiologically coherent */
  isCoherent: boolean;
  /** Detected pattern name */
  pattern: string;
  /** Number of metrics showing significant change */
  deviatingMetrics: number;
}

const DEFAULT_THRESHOLDS = {
  hrSignificant: 5,
  rrSignificant: 2,
  hrvSignificant: 10,
  bpSignificant: 8,
};

/**
 * Check cross-feature consistency and return per-metric weight multipliers.
 */
export function checkCrossFeatureConsistency(input: CrossFeatureInput): CrossFeatureResult {
  const t = input.thresholds || DEFAULT_THRESHOLDS;

  // Classify each metric's direction
  const hrUp = input.hrDelta > t.hrSignificant;
  const hrDown = input.hrDelta < -t.hrSignificant;
  const hrStable = !hrUp && !hrDown;

  const rrUp = input.rrDelta > t.rrSignificant;
  const rrDown = input.rrDelta < -t.rrSignificant;
  const rrStable = !rrUp && !rrDown;

  const hrvUp = input.hrvDelta > t.hrvSignificant;
  const hrvDown = input.hrvDelta < -t.hrvSignificant;
  const hrvStable = !hrvUp && !hrvDown;

  const bpUp = input.bpDelta > t.bpSignificant;
  const bpDown = input.bpDelta < -t.bpSignificant;
  const bpStable = !bpUp && !bpDown;

  // Count deviating metrics
  const deviating = [!hrStable, !rrStable, !hrvStable, !bpStable].filter(Boolean).length;

  // Default: full weight
  const weights = { hr: 1.0, rr: 1.0, hrv: 1.0, bp: 1.0 };
  let isCoherent = true;
  let pattern = 'stable';

  // Check coherent stress response: HR↑ + RR↑ + HRV↓
  if (hrUp && rrUp && hrvDown) {
    pattern = 'coherent_stress';
    // Full weight — physiologically valid
  }
  // Check coherent recovery: HR↓ + RR↓ + HRV↑
  else if (hrDown && rrDown && hrvUp) {
    pattern = 'coherent_recovery';
    // Full weight
  }
  // Check coherent BP-driven: BP↑ + HR stable/down (baroreflex)
  else if (bpUp && (hrDown || hrStable)) {
    pattern = 'coherent_baroreflex';
    // Full weight
  }
  // Single metric deviation — likely noise
  else if (deviating === 1) {
    pattern = 'single_metric_shift';
    isCoherent = false;
    // Down-weight the single shifting metric by 50%
    if (!hrStable) weights.hr = 0.5;
    if (!rrStable) weights.rr = 0.5;
    if (!hrvStable) weights.hrv = 0.5;
    if (!bpStable) weights.bp = 0.5;
  }
  // Incoherent: HR↓ + BP↑ + HRV unchanged
  else if (hrDown && bpUp && hrvStable) {
    pattern = 'incoherent_hr_bp';
    isCoherent = false;
    weights.hr = 0.5;
    weights.bp = 0.5;
  }
  // Multiple deviations but not matching known patterns
  else if (deviating >= 2) {
    pattern = 'multi_shift_unclassified';
    // Partial weight reduction for unrecognized patterns
    isCoherent = deviating >= 3; // 3+ deviations likely real physiological event
    if (!isCoherent) {
      if (!hrStable) weights.hr = 0.7;
      if (!rrStable) weights.rr = 0.7;
      if (!hrvStable) weights.hrv = 0.7;
      if (!bpStable) weights.bp = 0.7;
    }
  }

  return {
    weights,
    isCoherent,
    pattern,
    deviatingMetrics: deviating,
  };
}
