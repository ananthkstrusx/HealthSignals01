/**
 * AcuVital One — Adaptive Anchor Aging Service
 * 
 * Replaces static anchor weights with exponential decay based on time since calibration.
 * anchor_weight = base_weight × exp(-days_since_anchor / τ)
 * 
 * τ = 7 days (configurable)
 * Anchors >30 days contribute <2% influence.
 */

export interface AnchorAgingConfig {
  /** Time constant in days — how quickly anchor influence decays */
  tau: number;
  /** Maximum age (days) beyond which anchor is effectively ignored */
  maxAnchorAgeDays: number;
  /** Minimum weight an anchor can have (prevents division issues) */
  minAnchorWeight: number;
}

const DEFAULT_CONFIG: AnchorAgingConfig = {
  tau: 7,
  maxAnchorAgeDays: 30,
  minAnchorWeight: 0.02,
};

export interface AnchorWeightResult {
  anchorWeight: number;
  signalWeight: number;
  daysSinceAnchor: number;
  isExpired: boolean;
  decayFactor: number;
}

/**
 * Compute time-decayed anchor weight.
 * 
 * @param baseAnchorWeight - The base anchor weight when anchor is fresh (e.g., 0.40)
 * @param anchorTimestamp - When the anchor measurement was taken
 * @param config - Optional aging configuration overrides
 * @returns Decayed anchor weight and complementary signal weight
 */
export function computeAnchorWeight(
  baseAnchorWeight: number,
  anchorTimestamp: Date | string | null | undefined,
  config: Partial<AnchorAgingConfig> = {}
): AnchorWeightResult {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  // No timestamp → treat as fresh (backward compat)
  if (!anchorTimestamp) {
    return {
      anchorWeight: baseAnchorWeight,
      signalWeight: 1 - baseAnchorWeight,
      daysSinceAnchor: 0,
      isExpired: false,
      decayFactor: 1.0,
    };
  }

  const anchorDate = typeof anchorTimestamp === 'string' ? new Date(anchorTimestamp) : anchorTimestamp;
  const now = new Date();
  const daysSinceAnchor = Math.max(0, (now.getTime() - anchorDate.getTime()) / (1000 * 60 * 60 * 24));

  // Expired anchor
  if (daysSinceAnchor > cfg.maxAnchorAgeDays) {
    return {
      anchorWeight: cfg.minAnchorWeight,
      signalWeight: 1 - cfg.minAnchorWeight,
      daysSinceAnchor,
      isExpired: true,
      decayFactor: 0,
    };
  }

  // Exponential decay: e^(-days / τ)
  const decayFactor = Math.exp(-daysSinceAnchor / cfg.tau);
  const anchorWeight = Math.max(cfg.minAnchorWeight, baseAnchorWeight * decayFactor);
  const signalWeight = 1 - anchorWeight;

  return {
    anchorWeight,
    signalWeight,
    daysSinceAnchor,
    isExpired: false,
    decayFactor,
  };
}

/**
 * Helper: Get anchor weight for a specific metric given its anchor timestamp.
 * Convenience wrapper for estimation engines.
 */
export function getMetricAnchorWeight(
  metricBaseWeight: number,
  anchorTimestamp: Date | string | null | undefined
): { anchorWeight: number; signalWeight: number } {
  const result = computeAnchorWeight(metricBaseWeight, anchorTimestamp);
  return { anchorWeight: result.anchorWeight, signalWeight: result.signalWeight };
}
