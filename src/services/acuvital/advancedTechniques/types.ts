/**
 * AcuVital One - Advanced Techniques Types
 * 
 * Shared interfaces for the layered overlay architecture.
 * All techniques implement TechniqueResult interface.
 * 
 * SAFETY: Techniques produce modifiers only, never final values.
 * No diagnoses, probabilities, or numeric vitals exposed to UI.
 */

// ============================================================================
// Core Input/Output Interfaces
// ============================================================================

export interface TechniqueInput {
  /** Normalized optical density signals (after temporal smoothing) */
  normalizedOD: { R: number[]; G: number[]; B: number[]; Y: number[] };
  
  /** Signal Quality Index score (0-1) */
  sqiScore: number;
  
  /** Sampling rate in Hz */
  samplingRate: number;
  
  /** ROI-specific phase data for cross-ROI techniques */
  roiPhaseData?: {
    forehead: number[];
    leftCheek: number[];
    rightCheek: number[];
  };
  
  /** Respiratory motion signal (extracted from video) */
  respiratorySignal?: number[];
  
  /** Facial motion variance per frame */
  motionVariance?: number[];
  
  /** Pulse timing per ROI */
  pulseTiming?: {
    forehead: number[];
    leftCheek: number[];
    rightCheek: number[];
  };
  
  /** HRV proxy signal */
  hrvProxy?: number[];
  
  /** Exposure metadata from camera */
  exposureMetadata?: {
    values: number[];
    timestamps: number[];
  };
  
  /** HR drift from rolling baseline */
  hrDrift?: number;
  
  /** RMSSD for HRV suppression detection */
  rmssd?: number;
  
  /** Respiratory rate coefficient of variation */
  rrCV?: number;
  
  /** Facial strain tension score */
  facialStrain?: number;
}

export interface TechniqueModifiers {
  /** Confidence adjustment (-0.15 to +0.15) */
  confidenceAdjustment: number;
  
  /** EBRA amplification (0 to 0.30) */
  ebraAmplification: number;
  
  /** Scan gate weight for ISSI (0 to 1) */
  scanGateWeight: number;
  
  /** Domain-specific risk band influences */
  riskBandInfluence: {
    vitals?: number;
    metabolic?: number;
    renal?: number;
    electrolyte?: number;
    neuro?: number;
    respiratory?: number;
  };
}

export interface TechniqueMetadata {
  computedAt: Date;
  inputsUsed: string[];
  version: string;
  computeTimeMs: number;
}

export interface TechniqueResult {
  /** Technique identifier */
  name: TechniqueName;
  
  /** Whether computation succeeded */
  computed: boolean;
  
  /** Output modifiers (never raw values) */
  modifiers: TechniqueModifiers;
  
  /** Computation metadata for audit */
  metadata: TechniqueMetadata;
  
  /** Internal state (never exposed to UI) */
  internal?: Record<string, unknown>;
}

// ============================================================================
// Technique-Specific Result Extensions
// ============================================================================

export interface PTVResult extends TechniqueResult {
  name: 'PTV';
  internal: {
    variabilityIndex: number;
    directionalStabilityFlag: boolean;
  };
}

export interface MRAResult extends TechniqueResult {
  name: 'MRA';
  internal: {
    recoverySlopeIndex: number;
    recoveryCompletenessFlag: boolean;
  };
}

export interface CRPCResult extends TechniqueResult {
  name: 'CRPC';
  internal: {
    phaseCoherenceScore: number;
    asymmetryDetected: boolean;
  };
}

export interface RCPLResult extends TechniqueResult {
  name: 'RCPL';
  internal: {
    phaseLockingStrength: number;
    couplingStabilityFlag: boolean;
  };
}

export interface OBVVResult extends TechniqueResult {
  name: 'OBVV';
  internal: {
    variabilityIndex: number;
    volumeStabilityTrend: 'stable' | 'increasing' | 'decreasing';
  };
}

export interface EPDResult extends TechniqueResult {
  name: 'EPD';
  internal: {
    decouplingScore: number;
    artifactSuppressionFlag: boolean;
  };
}

export interface ISSIResult extends TechniqueResult {
  name: 'ISSI';
  internal: {
    stabilityScore: number;
    stabilityClass: 'Stable' | 'Variable' | 'Unstable';
    scanAcceptanceGate: boolean;
  };
}

export interface LSLIResult extends TechniqueResult {
  name: 'LSLI';
  internal: {
    stressLoadIndex: number;
    directionalTrend: 'increasing' | 'stable' | 'resolving';
  };
}

// ============================================================================
// Aggregated Modifiers Interface
// ============================================================================

export interface AggregatedModifiers {
  /** Total confidence adjustment (additive, clamped to -0.15 to +0.15) */
  confidenceAdjustment: number;
  
  /** EBRA amplification breakdown */
  ebraAmplification: {
    total: number;
    breakdown: {
      ptv: number;
      mra: number;
      crpc: number;
      rcpl: number;
      obvv: number;
      epd: number;
      issi: number;
      lsli: number;
    };
  };
  
  /** Scan acceptance gate (ISSI-driven) */
  scanAcceptance: {
    pass: boolean;
    reason: string | null;
    issiScore: number;
    issiClass: 'Stable' | 'Variable' | 'Unstable';
  };
  
  /** Domain-specific weights (multiplicative 0.5 to 1.5) */
  domainWeights: {
    vitals: number;
    metabolic: number;
    renal: number;
    electrolyte: number;
    neuro: number;
    respiratory: number;
  };
  
  /** Audit trail */
  techniquesComputed: TechniqueName[];
  techniquesFailed: TechniqueName[];
  computedAt: Date;
  totalComputeTimeMs: number;
}

// ============================================================================
// Configuration
// ============================================================================

export type TechniqueName = 'PTV' | 'MRA' | 'CRPC' | 'RCPL' | 'OBVV' | 'EPD' | 'ISSI' | 'LSLI' | 'MRI' | 'VRS' | 'NRI' | 'RDT' | 'PAI';

export interface TechniqueConfig {
  enabled: boolean;
  weight: number;
  version: string;
}

export interface AdvancedTechniquesConfig {
  techniques: Record<TechniqueName, TechniqueConfig>;
  
  /** Global enable/disable */
  globalEnabled: boolean;
  
  /** Maximum total EBRA amplification */
  maxEbraAmplification: number;
  
  /** Enable graceful degradation on technique failure */
  gracefulDegradation: boolean;
}

export const DEFAULT_TECHNIQUES_CONFIG: AdvancedTechniquesConfig = {
  globalEnabled: true,
  maxEbraAmplification: 0.30,
  gracefulDegradation: true,
  techniques: {
    PTV: { enabled: true, weight: 1.0, version: '1.0.0' },
    MRA: { enabled: true, weight: 1.0, version: '1.0.0' },
    CRPC: { enabled: true, weight: 1.0, version: '1.0.0' },
    RCPL: { enabled: true, weight: 1.0, version: '1.0.0' },
    OBVV: { enabled: true, weight: 1.0, version: '1.0.0' },
    EPD: { enabled: true, weight: 1.0, version: '1.0.0' },
    ISSI: { enabled: true, weight: 1.0, version: '1.0.0' },
    LSLI: { enabled: true, weight: 1.0, version: '1.0.0' },
    MRI: { enabled: true, weight: 1.0, version: '1.0.0' },
    VRS: { enabled: true, weight: 1.0, version: '1.0.0' },
    NRI: { enabled: true, weight: 1.0, version: '1.0.0' },
    RDT: { enabled: true, weight: 1.0, version: '1.0.0' },
    PAI: { enabled: true, weight: 1.0, version: '1.0.0' },
  },
};

// ============================================================================
// Utility Types
// ============================================================================

export interface TechniqueComputation {
  name: TechniqueName;
  compute: (input: TechniqueInput) => Promise<TechniqueResult>;
}

export type TechniqueResultMap = Map<TechniqueName, TechniqueResult>;

/** Empty/default modifiers for failed computations */
export const EMPTY_MODIFIERS: TechniqueModifiers = {
  confidenceAdjustment: 0,
  ebraAmplification: 0,
  scanGateWeight: 1,
  riskBandInfluence: {},
};

/** Create a failed technique result */
export function createFailedResult(name: TechniqueName, error?: string): TechniqueResult {
  return {
    name,
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: DEFAULT_TECHNIQUES_CONFIG.techniques[name].version,
      computeTimeMs: 0,
    },
    internal: { error: error || 'Computation failed' },
  };
}
