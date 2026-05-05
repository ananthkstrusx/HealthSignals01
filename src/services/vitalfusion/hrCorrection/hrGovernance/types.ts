/**
 * HR Governance Layer - Type Definitions
 * Aligned with QA Twin types for deterministic validation
 */

export interface HRGovernanceConfig {
  baselineBandLock: {
    enabled: boolean;
    tolerancePercent: number; // 15%
  };
  rrHarmonicRejection: {
    enabled: boolean;
    toleranceHz: number; // 0.05 Hz
  };
  timeFrequencyEnforcement: {
    enabled: boolean;
    minPersistenceWindows: number; // 3
  };
  multiRoiAgreement: {
    enabled: boolean;
    maxDeviationBpm: number; // 10
  };
  temporalCoherence: {
    enabled: boolean;
    maxJumpBpmAtRest: number; // 10
    maxJumpBpmActive: number; // 25
  };
}

export interface HRCandidate {
  frequencyHz: number;
  hrBpm: number;
  power: number;
  persistenceScore: number; // 0-1: how many windows it appears in
  isRrHarmonic: boolean;
  withinBaselineBand: boolean;
  roiConsistent: boolean;
  temporallyCoherent: boolean;
  compositeScore: number;
}

export interface HRGovernanceResult {
  selectedHR: number | null;
  suppressed: boolean;
  suppressionReason: string | null;
  candidatesEvaluated: HRCandidate[];
  rrFrequencyHz: number | null;
  baselineHR: number | null;
  lastValidHR: number | null;
  governanceApplied: string[];
  // QA Twin integration fields
  qaTwinValidation: {
    passed: boolean;
    violations: string[];
    autoCorrections: string[];
  };
}

export interface BandLockResult {
  inBand: boolean;
  allowedMin: number;
  allowedMax: number;
  reason: string;
}

export interface RRHarmonicCheckResult {
  isRrHarmonic: boolean;
  harmonicType: '2x_rr' | '3x_rr' | null;
  rrFrequencyHz: number | null;
  hrFrequencyHz: number;
  reason: string;
}

export interface FrequencyPersistenceResult {
  persistentFrequencyHz: number | null;
  persistenceScore: number; // 0-1: proportion of windows where frequency appears
  windowResults: { windowIdx: number; peakHz: number; power: number }[];
  isPersistent: boolean;
}

export interface TemporalCoherenceResult {
  isCoherent: boolean;
  currentHR: number;
  lastValidHR: number | null;
  jumpBpm: number;
  maxAllowedJump: number;
  reason: string;
}

export interface MultiRoiAgreementResult {
  agree: boolean;
  roiHRValues: Record<string, number>;
  maxDeviation: number;
  threshold: number;
  reason: string;
}

export interface PreFormulaGuardResult {
  canProceed: boolean;
  governedHR: number | null;
  governanceResult: HRGovernanceResult;
  reason: string;
}

export const DEFAULT_HR_GOVERNANCE_CONFIG: HRGovernanceConfig = {
  baselineBandLock: { enabled: true, tolerancePercent: 15 },
  rrHarmonicRejection: { enabled: true, toleranceHz: 0.05 },
  timeFrequencyEnforcement: { enabled: true, minPersistenceWindows: 3 },
  multiRoiAgreement: { enabled: true, maxDeviationBpm: 10 },
  temporalCoherence: { enabled: true, maxJumpBpmAtRest: 10, maxJumpBpmActive: 25 }
};
