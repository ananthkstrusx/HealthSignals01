/**
 * PhysioTrace™ (PTI) Reasoning Engine (PhysioFlux™)
 * 
 * Non-diagnostic, non-clinical intelligence system.
 * PhysioTrace™ does NOT detect, predict, diagnose, treat, or prevent disease.
 * PhysioTrace™ interprets directional physiological change over time relative to a person's own baseline.
 */

// === Core PhysioTrace™ Types ===
export type PTIDirection = 'improving' | 'drifting' | 'stabilizing';
export type PTIVelocity = 'slow' | 'moderate' | 'accelerating';
export type PTIReversibility = 'open' | 'narrowing' | 'closing';
export type PTIReserveState = 'adequate' | 'strained' | 'depleting';
export type PTICompensation = 'stable' | 'strained' | 'failing';

export interface PTIInput {
  // From AcuVital One store
  heartRateTrend: number[];      // Last N HR values
  hrvTrend: number[];            // Last N HRV values
  systolicBpTrend: number[];     // Last N systolic BP values
  diastolicBpTrend: number[];    // Last N diastolic BP values
  respiratoryRateTrend: number[];
  spo2Trend: number[];
  // From TwinSphere
  stabilityIndex: number;        // 0-100
  twinTrend: 'improving' | 'stable' | 'declining';
  // Recovery signals
  recoveryLatency: number;       // Higher = slower recovery
  circadianAlignment: number;    // 0-1, 1 = well aligned
}

export interface PTIState {
  direction: PTIDirection;
  velocity: PTIVelocity;
  reversibility: PTIReversibility;
  reserveState: PTIReserveState;
  compensation: PTICompensation;
  narrative: string;
  adaptationEffort: 'low' | 'moderate' | 'high';
  timestamp: Date;
}

// === Helpers ===
function computeTrendSlope(values: number[]): number {
  if (values.length < 2) return 0;
  const n = values.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
}

function computeVariability(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

// === Main Engine ===
export function computePTIState(inputs: PTIInput): PTIState {
  // Direction: based on aggregate trend of HRV (higher = improving) and stability
  const hrvSlope = computeTrendSlope(inputs.hrvTrend);
  const bpSlope = computeTrendSlope(inputs.systolicBpTrend);
  const hrSlope = computeTrendSlope(inputs.heartRateTrend);
  
  let direction: PTIDirection;
  if (hrvSlope > 0.5 && inputs.twinTrend === 'improving') {
    direction = 'improving';
  } else if (hrvSlope < -0.5 || inputs.twinTrend === 'declining') {
    direction = 'drifting';
  } else {
    direction = 'stabilizing';
  }

  // Velocity: rate of change magnitude
  const totalChangeRate = Math.abs(hrvSlope) + Math.abs(bpSlope) + Math.abs(hrSlope);
  let velocity: PTIVelocity;
  if (totalChangeRate > 3) velocity = 'accelerating';
  else if (totalChangeRate > 1) velocity = 'moderate';
  else velocity = 'slow';

  // Reserve state: based on recovery latency and HRV variability
  const hrvVariability = computeVariability(inputs.hrvTrend);
  let reserveState: PTIReserveState;
  if (inputs.recoveryLatency < 0.4 && hrvVariability < 15) {
    reserveState = 'adequate';
  } else if (inputs.recoveryLatency > 0.7 || hrvVariability > 25) {
    reserveState = 'depleting';
  } else {
    reserveState = 'strained';
  }

  // Compensation pattern
  let compensation: PTICompensation;
  if (inputs.stabilityIndex > 70 && reserveState === 'adequate') {
    compensation = 'stable';
  } else if (inputs.stabilityIndex < 40 || reserveState === 'depleting') {
    compensation = 'failing';
  } else {
    compensation = 'strained';
  }

  // Reversibility window
  let reversibility: PTIReversibility;
  if (compensation === 'stable' || (direction !== 'drifting' && reserveState !== 'depleting')) {
    reversibility = 'open';
  } else if (compensation === 'failing' && velocity === 'accelerating') {
    reversibility = 'closing';
  } else {
    reversibility = 'narrowing';
  }

  // Adaptation effort
  const adaptationEffort = compensation === 'stable' ? 'low' as const
    : compensation === 'strained' ? 'moderate' as const
    : 'high' as const;

  // Generate narrative
  const narrative = generateNarrative(direction, velocity, reversibility, reserveState, compensation);

  return {
    direction,
    velocity,
    reversibility,
    reserveState,
    compensation,
    narrative,
    adaptationEffort,
    timestamp: new Date(),
  };
}

function generateNarrative(
  direction: PTIDirection,
  velocity: PTIVelocity,
  reversibility: PTIReversibility,
  reserve: PTIReserveState,
  compensation: PTICompensation,
): string {
  if (direction === 'improving' && reserve === 'adequate') {
    return 'The system is adapting favorably. Reserves are being replenished and the trajectory remains open.';
  }
  if (direction === 'drifting' && velocity === 'accelerating') {
    return 'The system shows accelerating drift, indicating increased effort to maintain stability.';
  }
  if (direction === 'drifting' && reserve === 'depleting') {
    return 'Physiological reserves are being used faster than replenished. The system is compensating with increasing effort.';
  }
  if (direction === 'stabilizing' && compensation === 'strained') {
    return 'The system is adapting but with increasing effort. Current trajectory remains reversible with reduced load.';
  }
  if (reversibility === 'closing') {
    return 'The trajectory window is narrowing. The system is committing significant resources to maintain current function.';
  }
  if (direction === 'stabilizing' && reserve === 'adequate') {
    return 'The system maintains a stable trajectory. Reserves are adequate and adaptation effort is low.';
  }
  return 'The system does not yet show a stable direction. Continued observation will surface clearer trajectory patterns.';
}

/**
 * Generate default PhysioTrace™ state when insufficient data is available
 */
export function getDefaultPTIState(): PTIState {
  return {
    direction: 'stabilizing',
    velocity: 'slow',
    reversibility: 'open',
    reserveState: 'adequate',
    compensation: 'stable',
    narrative: 'The system does not yet show a stable direction. More observations are needed to surface trajectory patterns.',
    adaptationEffort: 'low',
    timestamp: new Date(),
  };
}
