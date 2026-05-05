/**
 * Circadian Context Module
 * 
 * Provides time-of-day consistency tracking and confidence modulation
 * for VitalFusion AI risk cue computations.
 * 
 * Key Principles:
 * - Circadian context is STATISTICAL ONLY (not diagnostic)
 * - Used for confidence modulation, NOT standalone metrics
 * - Cross-time consistency increases confidence (patterns validated across time-of-day)
 * - Time-specific patterns decrease confidence (may be context-dependent)
 * 
 * Governance:
 * - NO sleep disorder inference
 * - NO circadian disorder diagnosis
 * - NO behavioral or schedule guidance
 */

// Types
export type { TimeOfDayBin, CircadianSessionContext, CircadianConsistencyContext } from './types';

export {
  TIME_OF_DAY_RANGES,
  CIRCADIAN_MINIMUM_SESSIONS,
  CROSS_TIME_MINIMUM_BINS,
  CIRCADIAN_MODULATION_BOUNDS,
  CIRCADIAN_FORBIDDEN_TERMS,
} from './types';

// Engine
export { CircadianConsistencyEngine, circadianConsistencyEngine } from './CircadianConsistencyEngine';
