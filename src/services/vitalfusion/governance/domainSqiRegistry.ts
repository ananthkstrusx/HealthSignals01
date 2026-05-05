/**
 * Domain Signal Quality Index (SQI) Registry
 * 
 * Central registry for computing and tracking SQI for each domain.
 * IF SQI(domain) == INVALID: domain_outputs = NULL, STOP
 * 
 * No SQI → no features → no downstream use.
 * 
 * @version 1.0.0
 */

import { DomainType, DomainSQI, ALL_DOMAINS } from './universalContract';

// ============================================================================
// SQI CONFIGURATION
// ============================================================================

export interface DomainSQIConfig {
  domain: DomainType;
  requiredInputs: string[];
  minimumSignalDuration: number;      // seconds
  sqiThreshold: number;               // 0-100, minimum score to be valid
  criteriaWeights: Record<string, number>;
}

export interface DomainInputs {
  signalData?: number[];
  signalDurationSeconds: number;
  snrDb?: number;
  motionIndex?: number;
  samplingRate?: number;
  noiseFloor?: number;
  acComponent?: number;
  peakRegularityCV?: number;
  consecutiveCleanPulses?: number;
  calibrationLevel?: string;
  ambientLux?: number;
  skinToneIndex?: number;
  [key: string]: any;
}

// ============================================================================
// DOMAIN SQI CONFIGURATIONS
// ============================================================================

export const DOMAIN_SQI_CONFIGS: Record<DomainType, DomainSQIConfig> = {
  vitals: {
    domain: 'vitals',
    requiredInputs: ['signalData', 'signalDurationSeconds'],
    minimumSignalDuration: 30,
    sqiThreshold: 70,
    criteriaWeights: {
      snr: 0.25,
      motion: 0.20,
      peakRegularity: 0.20,
      consecutivePulses: 0.20,
      acVsNoise: 0.15
    }
  },
  metabolic: {
    domain: 'metabolic',
    requiredInputs: ['signalData', 'signalDurationSeconds', 'calibrationLevel'],
    minimumSignalDuration: 45,
    sqiThreshold: 65,
    criteriaWeights: {
      snr: 0.20,
      calibration: 0.30,
      signalStability: 0.25,
      skinTone: 0.25
    }
  },
  electrolytes: {
    domain: 'electrolytes',
    requiredInputs: ['signalData', 'signalDurationSeconds', 'calibrationLevel'],
    minimumSignalDuration: 45,
    sqiThreshold: 60,
    criteriaWeights: {
      snr: 0.25,
      calibration: 0.35,
      signalStability: 0.20,
      spectralQuality: 0.20
    }
  },
  renal: {
    domain: 'renal',
    requiredInputs: ['signalData', 'signalDurationSeconds'],
    minimumSignalDuration: 45,
    sqiThreshold: 60,
    criteriaWeights: {
      snr: 0.25,
      signalStability: 0.25,
      patternConsistency: 0.25,
      calibration: 0.25
    }
  },
  neuro: {
    domain: 'neuro',
    requiredInputs: ['signalData', 'signalDurationSeconds'],
    minimumSignalDuration: 60,
    sqiThreshold: 65,
    criteriaWeights: {
      snr: 0.20,
      hrvQuality: 0.25,
      behavioralConsistency: 0.30,
      motionArtifact: 0.25
    }
  },
  circadian: {
    domain: 'circadian',
    requiredInputs: ['signalData', 'signalDurationSeconds'],
    minimumSignalDuration: 30,
    sqiThreshold: 60,
    criteriaWeights: {
      snr: 0.20,
      temporalCoverage: 0.30,
      rhythmDetection: 0.30,
      signalStability: 0.20
    }
  }
};

// ============================================================================
// SQI COMPUTATION FUNCTIONS
// ============================================================================

/**
 * Compute SQI for vitals domain
 */
function computeVitalsSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.vitals;

  // SNR check (≥ 10 dB required)
  criteria.push('SNR ≥ 10 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 10 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 10 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // Motion check (≤ 0.3 threshold)
  criteria.push('Motion index ≤ 0.3');
  const motionScore = inputs.motionIndex !== undefined && inputs.motionIndex <= 0.3 ? 100 : 0;
  if (motionScore === 0) failed.push('Motion index > 0.3');
  totalScore += motionScore * config.criteriaWeights.motion;

  // Peak regularity CV (≤ 0.2)
  criteria.push('Peak regularity CV ≤ 0.2');
  const peakScore = inputs.peakRegularityCV !== undefined && inputs.peakRegularityCV <= 0.2 ? 100 : 0;
  if (peakScore === 0) failed.push('Peak regularity CV > 0.2');
  totalScore += peakScore * config.criteriaWeights.peakRegularity;

  // Consecutive clean pulses (≥ 30)
  criteria.push('≥ 30 consecutive clean pulses');
  const pulseScore = inputs.consecutiveCleanPulses !== undefined && inputs.consecutiveCleanPulses >= 30 ? 100 : 0;
  if (pulseScore === 0) failed.push('< 30 consecutive clean pulses');
  totalScore += pulseScore * config.criteriaWeights.consecutivePulses;

  // AC vs noise floor
  criteria.push('AC component > noise floor');
  const acScore = (inputs.acComponent !== undefined && inputs.noiseFloor !== undefined && 
                   inputs.acComponent > inputs.noiseFloor) ? 100 : 0;
  if (acScore === 0) failed.push('AC component ≤ noise floor');
  totalScore += acScore * config.criteriaWeights.acVsNoise;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'vitals',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold && failed.length === 0,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

/**
 * Compute SQI for metabolic domain
 */
function computeMetabolicSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.metabolic;

  // SNR check
  criteria.push('SNR ≥ 8 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 8 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 8 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // Calibration level check
  criteria.push('Calibration level ≥ L1');
  const calibScore = inputs.calibrationLevel && ['L1', 'L2', 'L3'].includes(inputs.calibrationLevel) ? 100 : 0;
  if (calibScore === 0) failed.push('Calibration level < L1');
  totalScore += calibScore * config.criteriaWeights.calibration;

  // Signal stability
  criteria.push('Signal stability ≥ 0.7');
  const motionIndex = inputs.motionIndex ?? 0.5;
  const stabilityScore = (1 - motionIndex) >= 0.7 ? 100 : ((1 - motionIndex) / 0.7) * 100;
  if (stabilityScore < 70) failed.push('Signal stability < 0.7');
  totalScore += stabilityScore * config.criteriaWeights.signalStability;

  // Skin tone compensation
  criteria.push('Skin tone calibration available');
  const skinScore = inputs.skinToneIndex !== undefined ? 100 : 50;
  if (skinScore < 100) failed.push('Skin tone calibration missing');
  totalScore += skinScore * config.criteriaWeights.skinTone;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'metabolic',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

/**
 * Compute SQI for electrolytes domain
 */
function computeElectrolytesSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.electrolytes;

  // SNR check
  criteria.push('SNR ≥ 8 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 8 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 8 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // Calibration level check (more strict for electrolytes)
  criteria.push('Calibration level ≥ L2');
  const calibScore = inputs.calibrationLevel && ['L2', 'L3'].includes(inputs.calibrationLevel) ? 100 : 0;
  if (calibScore === 0) failed.push('Calibration level < L2');
  totalScore += calibScore * config.criteriaWeights.calibration;

  // Signal stability
  criteria.push('Signal stability ≥ 0.6');
  const motionIndex = inputs.motionIndex ?? 0.5;
  const stabilityScore = (1 - motionIndex) >= 0.6 ? 100 : ((1 - motionIndex) / 0.6) * 100;
  if (stabilityScore < 60) failed.push('Signal stability < 0.6');
  totalScore += stabilityScore * config.criteriaWeights.signalStability;

  // Spectral quality
  criteria.push('Spectral quality sufficient');
  const spectralScore = inputs.snrDb !== undefined && inputs.snrDb >= 6 ? 100 : 0;
  if (spectralScore === 0) failed.push('Spectral quality insufficient');
  totalScore += spectralScore * config.criteriaWeights.spectralQuality;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'electrolytes',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

/**
 * Compute SQI for renal domain
 */
function computeRenalSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.renal;

  // SNR check
  criteria.push('SNR ≥ 8 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 8 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 8 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // Signal stability
  criteria.push('Signal stability ≥ 0.6');
  const motionIndex = inputs.motionIndex ?? 0.5;
  const stabilityScore = (1 - motionIndex) >= 0.6 ? 100 : ((1 - motionIndex) / 0.6) * 100;
  if (stabilityScore < 60) failed.push('Signal stability < 0.6');
  totalScore += stabilityScore * config.criteriaWeights.signalStability;

  // Pattern consistency
  criteria.push('Pattern consistency ≥ 0.7');
  const patternScore = inputs.peakRegularityCV !== undefined && inputs.peakRegularityCV <= 0.3 ? 100 : 0;
  if (patternScore === 0) failed.push('Pattern consistency < 0.7');
  totalScore += patternScore * config.criteriaWeights.patternConsistency;

  // Calibration
  criteria.push('Calibration available');
  const calibScore = inputs.calibrationLevel ? 100 : 50;
  if (calibScore < 100) failed.push('Calibration missing');
  totalScore += calibScore * config.criteriaWeights.calibration;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'renal',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

/**
 * Compute SQI for neuro domain
 */
function computeNeuroSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.neuro;

  // SNR check
  criteria.push('SNR ≥ 6 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 6 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 6 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // HRV quality (needs longer signal)
  criteria.push('HRV quality sufficient (60s+ signal)');
  const hrvScore = inputs.signalDurationSeconds >= 60 ? 100 : 0;
  if (hrvScore === 0) failed.push('HRV quality insufficient (< 60s)');
  totalScore += hrvScore * config.criteriaWeights.hrvQuality;

  // Behavioral consistency
  criteria.push('Behavioral consistency ≥ 0.6');
  const behavioralScore = inputs.peakRegularityCV !== undefined && inputs.peakRegularityCV <= 0.4 ? 100 : 50;
  if (behavioralScore < 60) failed.push('Behavioral consistency < 0.6');
  totalScore += behavioralScore * config.criteriaWeights.behavioralConsistency;

  // Motion artifact
  criteria.push('Motion artifact ≤ 0.4');
  const motionScore = inputs.motionIndex !== undefined && inputs.motionIndex <= 0.4 ? 100 : 0;
  if (motionScore === 0) failed.push('Motion artifact > 0.4');
  totalScore += motionScore * config.criteriaWeights.motionArtifact;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'neuro',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

/**
 * Compute SQI for circadian domain
 */
function computeCircadianSQI(inputs: DomainInputs): DomainSQI {
  const criteria: string[] = [];
  const failed: string[] = [];
  let totalScore = 0;
  const config = DOMAIN_SQI_CONFIGS.circadian;

  // SNR check
  criteria.push('SNR ≥ 6 dB');
  const snrScore = inputs.snrDb !== undefined && inputs.snrDb >= 6 ? 100 : 0;
  if (snrScore === 0) failed.push('SNR < 6 dB');
  totalScore += snrScore * config.criteriaWeights.snr;

  // Temporal coverage
  criteria.push('Temporal coverage available');
  const temporalScore = inputs.signalDurationSeconds >= 30 ? 100 : 0;
  if (temporalScore === 0) failed.push('Temporal coverage insufficient');
  totalScore += temporalScore * config.criteriaWeights.temporalCoverage;

  // Rhythm detection
  criteria.push('Rhythm pattern detectable');
  const rhythmScore = inputs.peakRegularityCV !== undefined && inputs.peakRegularityCV <= 0.3 ? 100 : 50;
  if (rhythmScore < 70) failed.push('Rhythm pattern unclear');
  totalScore += rhythmScore * config.criteriaWeights.rhythmDetection;

  // Signal stability
  criteria.push('Signal stability ≥ 0.5');
  const motionIndex = inputs.motionIndex ?? 0.5;
  const stabilityScore = (1 - motionIndex) >= 0.5 ? 100 : ((1 - motionIndex) / 0.5) * 100;
  if (stabilityScore < 50) failed.push('Signal stability < 0.5');
  totalScore += stabilityScore * config.criteriaWeights.signalStability;

  // Duration check
  if (inputs.signalDurationSeconds < config.minimumSignalDuration) {
    failed.push(`Signal duration < ${config.minimumSignalDuration}s`);
    totalScore = 0;
  }

  return {
    domain: 'circadian',
    sqiScore: Math.round(totalScore),
    isValid: totalScore >= config.sqiThreshold,
    validationCriteria: criteria,
    failedCriteria: failed,
    computed_at: Date.now()
  };
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Compute SQI for a specific domain
 */
export function computeDomainSQI(domain: DomainType, inputs: DomainInputs): DomainSQI {
  switch (domain) {
    case 'vitals':
      return computeVitalsSQI(inputs);
    case 'metabolic':
      return computeMetabolicSQI(inputs);
    case 'electrolytes':
      return computeElectrolytesSQI(inputs);
    case 'renal':
      return computeRenalSQI(inputs);
    case 'neuro':
      return computeNeuroSQI(inputs);
    case 'circadian':
      return computeCircadianSQI(inputs);
    default:
      return {
        domain,
        sqiScore: 0,
        isValid: false,
        validationCriteria: [],
        failedCriteria: ['Unknown domain'],
        computed_at: Date.now()
      };
  }
}

/**
 * Validate domain SQI and return gating result
 * 
 * IF SQI == INVALID: canProceed = false, domain_outputs = NULL, STOP
 */
export function validateDomainSQI(domain: DomainType, inputs: DomainInputs): {
  sqiValid: boolean;
  sqiScore: number;
  canProceed: boolean;
  failureReasons: string[];
  sqiResult: DomainSQI;
} {
  const sqiResult = computeDomainSQI(domain, inputs);
  
  return {
    sqiValid: sqiResult.isValid,
    sqiScore: sqiResult.sqiScore,
    canProceed: sqiResult.isValid,
    failureReasons: sqiResult.failedCriteria,
    sqiResult
  };
}

/**
 * Compute SQI for all domains
 */
export function computeAllDomainsSQI(inputs: DomainInputs): Record<DomainType, DomainSQI> {
  const results: Partial<Record<DomainType, DomainSQI>> = {};
  
  for (const domain of ALL_DOMAINS) {
    results[domain] = computeDomainSQI(domain, inputs);
  }
  
  return results as Record<DomainType, DomainSQI>;
}

/**
 * Get SQI configuration for a domain
 */
export function getDomainSQIConfig(domain: DomainType): DomainSQIConfig {
  return DOMAIN_SQI_CONFIGS[domain];
}
