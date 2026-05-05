/**
 * EBRA v3.0 - Deep Risk Banding Engine
 * 
 * Emergency Biomarker Risk Assessment
 * Computes dimensionless instability score E ∈ [0,1]
 * 
 * EBRA = σ(w_M·M + w_P·P + w_C·C + w_R·R)
 * 
 * With Neuro-weighted amplification and Electrolyte stress modifiers
 * Non-diagnostic, AI-estimated risk banding only
 * 
 * v3.0: Domain-specific minimum evidence, multi-system convergence,
 *       recovery suppression
 */

import { checkEBRAConvergence } from './ebraConvergenceGate';
import { applyRecoverySuppression } from './ebraRecoverySuppression';

// ============= Types =============

export type EBRABand = 'Stable' | 'Shallow Drift' | 'Moderate' | 'Deep' | 'Critical' | 'Indeterminate';
export type EBRATrend = 'improving' | 'stable' | 'worsening' | null;
export type EBRAConfidence = 'High' | 'Medium' | 'Low' | 'Insufficient';

export interface EBRAInput {
  // Magnitude axis inputs
  hr_current: number;
  hr_baseline: number;
  map_current: number;  // Mean Arterial Pressure
  map_baseline: number;
  
  // Persistence axis
  instability_duration_minutes: number;
  
  // Coupling axis - deviation flags
  hr_deviated: boolean;
  bp_deviated: boolean;
  hrv_deviated: boolean;
  resp_deviated: boolean;
  
  // Recovery axis
  minutes_since_onset: number;
  has_normalized: boolean;
  
  // Neuro instability (amplifier only)
  neuro_instability_index: number; // 0-1
  
  // Electrolyte stress (amplifier only)
  electrolyte_values: {
    sodium: number | null;
    potassium: number | null;
    calcium: number | null;
    magnesium: number | null;
  };
}

export interface EBRAComponents {
  magnitude: number;
  persistence: number;
  coupling: number;
  recovery: number;
}

export interface EBRAAmplifiers {
  neuroApplied: boolean;
  electrolyteApplied: boolean;
  neuroFactor: number;
  electrolyteFactor: number;
  essScore: number;
}

export interface EBRAResult {
  band: EBRABand;
  trend: EBRATrend;
  confidence: EBRAConfidence;
  components: EBRAComponents;
  amplifiers: EBRAAmplifiers;
  gatingReason: string | null;
}

export interface EBRAGatingContext {
  consecutiveScans: number;
  confidenceLevel: EBRAConfidence;
  isPopulationBaseline: boolean;
  totalScans: number;
  hasMotionArtifacts: boolean;
  /** PSNR confidence level — LOW/INSUFFICIENT blocks EBRA escalation */
  psnrLevel?: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
  /** Domain classification for domain-specific minimum evidence */
  domain?: 'acute' | 'metabolic' | 'chronic' | 'system';
  /** Previous EBRA band for recovery suppression */
  previousBand?: EBRABand;
  /** Consecutive recovery scans for recovery suppression */
  consecutiveRecoveryScans?: number;
  /** Convergence input for multi-system gate */
  convergenceInput?: {
    cardiovascularDeviation: boolean;
    autonomicDeviation: boolean;
    respiratoryDeviation: boolean;
    recoveryFailure: boolean;
  };
}

/**
 * Context for the Artifact-Coherence Discriminator.
 * All three band-worsening flags must be true simultaneously
 * with poor PSNR for the discriminator to block EBRA.
 */
export interface EBRAArtifactContext {
  hrBandWorsening: boolean;
  bpBandWorsening: boolean;
  hrvBandWorsening: boolean;
  psnrLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
  tpgViolated: boolean;
}

/**
 * Artifact-Coherence Discriminator.
 *
 * Returns true (= is artifact, block EBRA) when ALL of:
 *   - HR band worsening
 *   - BP band worsening
 *   - HRV band worsening
 *   - PSNR < 0.60 OR TPG violated
 *
 * When all vitals degrade together under poor signal, this is noise — not physiology.
 */
export function checkArtifactCoherence(context: EBRAArtifactContext): boolean {
  const poorSignal = context.psnrLevel === 'LOW' || context.psnrLevel === 'INSUFFICIENT';
  const allBandsWorsening =
    context.hrBandWorsening && context.bpBandWorsening && context.hrvBandWorsening;

  const isArtifact = allBandsWorsening && (poorSignal || context.tpgViolated);

  if (isArtifact) {
    console.warn('🛡️ EBRA Artifact-Coherence Discriminator: all bands worsening under poor signal — blocking EBRA escalation');
  }

  return isArtifact;
}

/**
 * Create an Indeterminate EBRA result (exported for use in pipeline).
 */
export function createEBRAIndeterminateResult(reason: string): EBRAResult {
  return createIndeterminateResult(reason);
}

// ============= Constants =============

// Thresholds for magnitude calculation
const THETA_HR = 0.20; // 20% deviation threshold for HR
const THETA_BP = 0.15; // 15% deviation threshold for BP

// Time constants
const T_CRIT = 60; // Critical persistence threshold (minutes)
const TAU = 30; // Recovery time constant (minutes)

// Weights (must sum to 1.0)
const W_M = 0.35; // Magnitude weight
const W_P = 0.25; // Persistence weight
const W_C = 0.25; // Coupling weight
const W_R = 0.15; // Recovery weight

// Amplifier coefficients
const ALPHA = 0.30; // Neuro amplification max (30%)
const BETA = 0.25;  // Electrolyte amplification max (25%)
const ESS_THRESHOLD = 0.40; // ESS must exceed this for amplification

// Electrolyte reference ranges (for ESS calculation)
const ELECTROLYTE_RANGES = {
  sodium: { mid: 140.5, range: 9 },      // 136-145 mEq/L
  potassium: { mid: 4.25, range: 1.5 },  // 3.5-5.0 mEq/L
  calcium: { mid: 9.5, range: 2 },       // 8.5-10.5 mg/dL
  magnesium: { mid: 2.0, range: 1 },     // 1.5-2.5 mEq/L
};

// EBRA band thresholds
const BAND_THRESHOLDS = {
  stable: 0.20,
  shallowDrift: 0.35,
  moderate: 0.55,
  deep: 0.75,
};

// ============= Helper Functions =============

/**
 * Bounded sigmoid squashing function
 * Clips output to [0, 1]
 */
function boundedSigmoid(x: number): number {
  // Simple clipped linear for EBRA (could use sigmoid if needed)
  return Math.max(0, Math.min(1, x));
}

/**
 * Calculate Magnitude Axis (M)
 * M = 0.5 * (|ΔHR|/θ_HR + |ΔBP|/θ_BP)
 */
function calculateMagnitude(input: EBRAInput): number {
  const deltaHR = Math.abs((input.hr_current - input.hr_baseline) / input.hr_baseline);
  const deltaBP = Math.abs((input.map_current - input.map_baseline) / input.map_baseline);
  
  const m = 0.5 * ((deltaHR / THETA_HR) + (deltaBP / THETA_BP));
  return boundedSigmoid(m);
}

/**
 * Calculate Persistence Axis (P)
 * P = min(1, T_persist / T_crit)
 */
function calculatePersistence(input: EBRAInput): number {
  return Math.min(1, input.instability_duration_minutes / T_CRIT);
}

/**
 * Calculate Coupling Axis (C)
 * C = (𝟙_HR + 𝟙_BP + 𝟙_HRV + 𝟙_Resp) / 4
 */
function calculateCoupling(input: EBRAInput): number {
  const indicators = [
    input.hr_deviated ? 1 : 0,
    input.bp_deviated ? 1 : 0,
    input.hrv_deviated ? 1 : 0,
    input.resp_deviated ? 1 : 0,
  ];
  return indicators.reduce((sum, v) => sum + v, 0) / 4;
}

/**
 * Calculate Recovery Axis (R)
 * R = 1 - exp(-T_recover / τ)
 */
function calculateRecovery(input: EBRAInput): number {
  if (input.has_normalized) {
    return 0; // Full recovery
  }
  return 1 - Math.exp(-input.minutes_since_onset / TAU);
}

/**
 * Calculate Electrolyte Stress Score (ESS)
 * ESS = mean(S_Na, S_K, S_Ca, S_Mg)
 * where S_x = |x - x_mid| / (x_range/2)
 */
function calculateESS(electrolytes: EBRAInput['electrolyte_values']): number {
  const scores: number[] = [];
  
  if (electrolytes.sodium !== null) {
    const s = Math.abs(electrolytes.sodium - ELECTROLYTE_RANGES.sodium.mid) / 
              (ELECTROLYTE_RANGES.sodium.range / 2);
    scores.push(boundedSigmoid(s));
  }
  
  if (electrolytes.potassium !== null) {
    const s = Math.abs(electrolytes.potassium - ELECTROLYTE_RANGES.potassium.mid) / 
              (ELECTROLYTE_RANGES.potassium.range / 2);
    scores.push(boundedSigmoid(s));
  }
  
  if (electrolytes.calcium !== null) {
    const s = Math.abs(electrolytes.calcium - ELECTROLYTE_RANGES.calcium.mid) / 
              (ELECTROLYTE_RANGES.calcium.range / 2);
    scores.push(boundedSigmoid(s));
  }
  
  if (electrolytes.magnesium !== null) {
    const s = Math.abs(electrolytes.magnesium - ELECTROLYTE_RANGES.magnesium.mid) / 
              (ELECTROLYTE_RANGES.magnesium.range / 2);
    scores.push(boundedSigmoid(s));
  }
  
  if (scores.length === 0) return 0;
  return scores.reduce((sum, s) => sum + s, 0) / scores.length;
}

/**
 * Map EBRA score to band
 */
function mapScoreToBand(score: number): EBRABand {
  if (score < BAND_THRESHOLDS.stable) return 'Stable';
  if (score < BAND_THRESHOLDS.shallowDrift) return 'Shallow Drift';
  if (score < BAND_THRESHOLDS.moderate) return 'Moderate';
  if (score < BAND_THRESHOLDS.deep) return 'Deep';
  return 'Critical';
}

// ============= Main EBRA Computation =============

/**
 * Compute EBRA Score with Neuro and Electrolyte Amplification
 * 
 * 1. Base EBRA: E = σ(w_M·M + w_P·P + w_C·C + w_R·R)
 * 2. Neuro Amplification: E_neuro = E × (1 + α·N)
 * 3. Electrolyte Amplification: E_final = E_neuro × (1 + β·ESS) if ESS ≥ 0.4
 */
export function computeEBRA(
  input: EBRAInput,
  gatingContext: EBRAGatingContext
): EBRAResult {
  // Check gating rules first
  const gatingCheck = checkGatingRules(gatingContext);
  if (gatingCheck) {
    return createIndeterminateResult(gatingCheck);
  }
  
  // Calculate components
  const magnitude = calculateMagnitude(input);
  const persistence = calculatePersistence(input);
  const coupling = calculateCoupling(input);
  const recovery = calculateRecovery(input);
  
  // Base EBRA score
  const baseE = boundedSigmoid(
    W_M * magnitude + 
    W_P * persistence + 
    W_C * coupling + 
    W_R * recovery
  );
  
  // Neuro amplification (amplifies, never triggers)
  const neuroN = boundedSigmoid(input.neuro_instability_index);
  const neuroFactor = 1 + (ALPHA * neuroN);
  const E_neuro = boundedSigmoid(baseE * neuroFactor);
  
  // Electrolyte stress amplification (only if ESS ≥ threshold)
  const essScore = calculateESS(input.electrolyte_values);
  const electrolyteApplied = essScore >= ESS_THRESHOLD;
  const electrolyteFactor = electrolyteApplied ? (1 + BETA * essScore) : 1;
  const E_final = boundedSigmoid(E_neuro * electrolyteFactor);
  
  // Map to band
  const band = mapScoreToBand(E_final);
  
  // Apply recovery suppression if previous band context is available
  let effectiveBand = band;
  let effectiveConfidence = gatingContext.confidenceLevel;
  let updatedRecoveryCount = 0;

  if (gatingContext.previousBand && gatingContext.previousBand !== 'Indeterminate') {
    const suppression = applyRecoverySuppression({
      newBand: band,
      previousBand: gatingContext.previousBand,
      consecutiveRecoveryScans: gatingContext.consecutiveRecoveryScans || 0,
      confidence: gatingContext.confidenceLevel,
    });
    effectiveBand = suppression.effectiveBand;
    effectiveConfidence = suppression.effectiveConfidence;
    updatedRecoveryCount = suppression.updatedRecoveryCount;
    
    if (suppression.suppressionApplied) {
      console.log(`🛡️ EBRA Recovery Suppression: ${band} → ${effectiveBand} (${suppression.reason})`);
    }
  }

  return {
    band: effectiveBand,
    trend: null, // Trend requires historical comparison
    confidence: effectiveConfidence,
    components: {
      magnitude,
      persistence,
      coupling,
      recovery,
    },
    amplifiers: {
      neuroApplied: neuroN > 0,
      electrolyteApplied,
      neuroFactor,
      electrolyteFactor,
      essScore,
    },
    gatingReason: null,
  };
}

/**
 * Domain-specific minimum scan requirements
 */
const DOMAIN_MIN_SCANS: Record<string, { consecutive: number; total: number }> = {
  acute: { consecutive: 3, total: 3 },
  metabolic: { consecutive: 3, total: 7 },
  chronic: { consecutive: 3, total: 14 },
  system: { consecutive: 3, total: 10 },
};

/**
 * Check hard gating rules with domain-specific minimums
 * Returns reason string if gating fails, null if all rules pass
 */
function checkGatingRules(context: EBRAGatingContext): string | null {
  // Domain-specific minimum evidence
  const domain = context.domain || 'system';
  const minReqs = DOMAIN_MIN_SCANS[domain] || DOMAIN_MIN_SCANS.system;

  if (context.consecutiveScans < minReqs.consecutive) {
    return `Requires ${minReqs.consecutive}+ consecutive scans for ${domain} domain`;
  }
  if (context.totalScans < minReqs.total) {
    return `Requires ${minReqs.total}+ total scans for ${domain} domain (currently ${context.totalScans})`;
  }
  if (context.confidenceLevel === 'Low' || context.confidenceLevel === 'Insufficient') {
    return 'Confidence below threshold';
  }
  // PSNR gate: LOW or INSUFFICIENT PSNR blocks EBRA escalation
  if (context.psnrLevel === 'LOW' || context.psnrLevel === 'INSUFFICIENT') {
    return 'PSNR insufficient for EBRA escalation';
  }
  if (context.isPopulationBaseline) {
    return 'Population baseline mode active';
  }
  if (context.hasMotionArtifacts) {
    return 'Motion artifacts detected';
  }

  // Multi-system convergence gate
  if (context.convergenceInput) {
    const convergence = checkEBRAConvergence(context.convergenceInput);
    if (!convergence.converged) {
      return convergence.reason || 'Single-domain deviation insufficient';
    }
  }

  return null;
}

/**
 * Create an Indeterminate result with reason
 */
function createIndeterminateResult(reason: string): EBRAResult {
  return {
    band: 'Indeterminate',
    trend: null,
    confidence: 'Insufficient',
    components: {
      magnitude: 0,
      persistence: 0,
      coupling: 0,
      recovery: 0,
    },
    amplifiers: {
      neuroApplied: false,
      electrolyteApplied: false,
      neuroFactor: 1,
      electrolyteFactor: 1,
      essScore: 0,
    },
    gatingReason: reason,
  };
}

/**
 * Calculate trend from historical EBRA scores
 */
export function calculateEBRATrend(
  currentBand: EBRABand,
  previousBands: EBRABand[]
): EBRATrend {
  if (previousBands.length < 2 || currentBand === 'Indeterminate') {
    return null;
  }
  
  const bandOrder: Record<EBRABand, number> = {
    'Stable': 0,
    'Shallow Drift': 1,
    'Moderate': 2,
    'Deep': 3,
    'Critical': 4,
    'Indeterminate': -1,
  };
  
  const currentLevel = bandOrder[currentBand];
  const previousLevel = bandOrder[previousBands[0]];
  
  if (previousLevel === -1) return null;
  
  if (currentLevel < previousLevel) return 'improving';
  if (currentLevel > previousLevel) return 'worsening';
  return 'stable';
}

export default {
  computeEBRA,
  calculateEBRATrend,
};
