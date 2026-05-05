/**
 * HR Governance Layer - Main Export
 * 
 * SpectraSense HR Governance for VitalFusion AI
 * Ensures clinically honest HR estimation by:
 * 1. Rejecting RR harmonics (2x/3x respiration frequency)
 * 2. Enforcing baseline band lock (±15%)
 * 3. Requiring time-frequency persistence (STFT multi-window)
 * 4. Checking multi-ROI agreement
 * 5. Enforcing temporal coherence
 * 6. Applying physiologically valid peak selection
 * 7. Blocking invalid HR before formula execution
 */

// Types
export type {
  HRGovernanceConfig,
  HRCandidate,
  HRGovernanceResult,
  BandLockResult,
  RRHarmonicCheckResult,
  FrequencyPersistenceResult,
  TemporalCoherenceResult,
  MultiRoiAgreementResult,
  PreFormulaGuardResult
} from './types';

export { DEFAULT_HR_GOVERNANCE_CONFIG } from './types';

// RR Harmonic Rejection (CRITICAL)
export {
  checkRRHarmonicRejection,
  filterRRHarmonics,
  updateRRFrequency,
  getCurrentRRFrequency,
  resetRRHarmonicState
} from './rrHarmonicRejection';

// Baseline Band Lock
export {
  checkBaselineBandLock,
  filterPeaksToBaselineBand,
  getBaselineBand
} from './baselineBandLock';

// Time-Frequency Persistence
export {
  computeSTFTPersistence,
  getPersistentCandidates
} from './timeFrequencyPersistence';

// Temporal Coherence
export {
  checkTemporalCoherence,
  updateLastValidHR,
  getLastValidHR,
  resetTemporalCoherenceState,
  getTimeSinceLastValidHR
} from './temporalCoherence';

// Multi-ROI Agreement
export {
  checkMultiRoiHRAgreement,
  getConsensusHR,
  getWeightedROIConsensus
} from './multiRoiAgreement';

// Peak Selection Policy
export {
  selectBestHRCandidate
} from './peakSelectionPolicy';

// Pre-Formula Guard (Main Entry Point)
export {
  applyPreFormulaGuard,
  quickValidateHR,
  resetHRGovernanceState
} from './preFormulaGuard';

// ════════════════════════════════════════════════════════════════════════
// NOTE: Dual-Candidate Arbitration (v5.4.0) is in rawGovernors module
// Import from '../rawGovernors/dualCandidateArbitration' for:
//   - runDualCandidateArbitration()
//   - arbitrateByBaseline()
//   - checkSympatheticDominance()
// ════════════════════════════════════════════════════════════════════════
