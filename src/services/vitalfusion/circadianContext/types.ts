/**
 * Circadian Context Types
 * 
 * GOVERNANCE GUARDRAILS:
 * - NO sleep disorder inference
 * - NO circadian disorder diagnosis
 * - NO behavioral or schedule guidance
 * - Circadian context is STATISTICAL ONLY
 * - Used for confidence modulation, NOT standalone metrics
 */

// ═══════════════════════════════════════════════════════════════════════════
// TIME-OF-DAY BIN TYPES
// ═══════════════════════════════════════════════════════════════════════════

/** Time-of-day classification bins */
export type TimeOfDayBin = 'morning' | 'afternoon' | 'evening' | 'night';

/** Hour ranges for each bin */
export const TIME_OF_DAY_RANGES: Record<TimeOfDayBin, { start: number; end: number }> = {
  morning: { start: 6, end: 12 },    // 6:00 AM - 11:59 AM
  afternoon: { start: 12, end: 17 }, // 12:00 PM - 4:59 PM
  evening: { start: 17, end: 21 },   // 5:00 PM - 8:59 PM
  night: { start: 21, end: 6 },      // 9:00 PM - 5:59 AM
};

// ═══════════════════════════════════════════════════════════════════════════
// SESSION CONTEXT
// ═══════════════════════════════════════════════════════════════════════════

/** Circadian context for a single session */
export interface CircadianSessionContext {
  /** Time-of-day bin for this session */
  timeOfDayBin: TimeOfDayBin;
  
  /** Hour of day (0-23) */
  hour: number;
  
  /** Session timestamp */
  timestamp: string;
  
  /** Session ID for tracking */
  sessionId: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONSISTENCY CONTEXT (Computed Longitudinally)
// ═══════════════════════════════════════════════════════════════════════════

/** Circadian consistency metrics computed across sessions */
export interface CircadianConsistencyContext {
  /** 
   * How consistent are scan times across sessions (0-1)
   * High value = scans occur at similar times of day
   * Low value = scans occur at varied times of day
   */
  timeOfDayConsistencyScore: number;
  
  /** Distribution of sessions across time-of-day bins (proportions, sum to 1) */
  binDistribution: Record<TimeOfDayBin, number>;
  
  /** Current session's time-of-day bin */
  currentBin: TimeOfDayBin;
  
  /** 
   * Whether patterns persist across multiple time-of-day contexts
   * TRUE = patterns appear in 2+ bins (more reliable)
   * FALSE = patterns only in 1 bin (may be time-specific)
   */
  crossTimeConsistency: boolean;
  
  /** Session count per bin */
  sessionsPerBin: Record<TimeOfDayBin, number>;
  
  /** Total sessions analyzed for circadian context */
  totalSessions: number;
  
  /** Whether circadian context is active (requires 3+ sessions) */
  isActive: boolean;
  
  /** 
   * Confidence modulation factor (0.85 - 1.15)
   * Applied to risk cue confidence scores
   */
  confidenceModulation: number;
  
  /** Plain language rationale for modulation */
  modulationRationale: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNANCE GUARDRAILS
// ═══════════════════════════════════════════════════════════════════════════

/** Forbidden terms in circadian context - must never appear */
export const CIRCADIAN_FORBIDDEN_TERMS = [
  'sleep disorder',
  'insomnia',
  'circadian rhythm disorder',
  'delayed sleep phase',
  'advanced sleep phase',
  'jet lag',
  'shift work disorder',
  'diagnosis',
  'disease',
  'treatment',
  'recommendation',
  'schedule',
] as const;

/** Minimum sessions required for circadian context to activate */
export const CIRCADIAN_MINIMUM_SESSIONS = 3;

/** Minimum bins with sessions for cross-time consistency */
export const CROSS_TIME_MINIMUM_BINS = 2;

/** Confidence modulation bounds */
export const CIRCADIAN_MODULATION_BOUNDS = {
  min: 0.85,  // Maximum reduction (-15%)
  neutral: 1.0,
  max: 1.15,  // Maximum boost (+15%)
} as const;
