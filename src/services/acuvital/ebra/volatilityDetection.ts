/**
 * Volatility Detection Engine for EBRA Complementary Tiles
 * 
 * Detects acute spikes and dips using z-score analysis against a rolling window.
 * Volatility events are informational annotations — never diagnostic.
 * Single-event volatility is labeled "Transient" and carries zero EBRA weight.
 * Only events persisting across 2+ of last 4 scans may influence EBRA vigilance.
 */

// ============= TYPES =============

export type VolatilityType = 'spike' | 'dip';
export type VolatilityMagnitude = 'mild' | 'moderate' | 'sharp';

export interface VolatilityEvent {
  /** Whether the latest value spiked up or dipped down */
  type: VolatilityType;
  /** Magnitude classification based on z-score */
  magnitude: VolatilityMagnitude;
  /** Whether the event has persisted across multiple recent scans */
  persisted: boolean;
  /** Number of recent scans showing deviation */
  scanCount: number;
}

export interface VolatilityConfig {
  /** Z-score threshold for mild volatility (default: 1.5) */
  zScoreThresholdMild: number;
  /** Z-score threshold for moderate volatility (default: 2.0) */
  zScoreThresholdModerate: number;
  /** Z-score threshold for sharp volatility (default: 2.5) */
  zScoreThresholdSharp: number;
  /** Minimum window size for meaningful analysis (default: 4) */
  minWindowSize: number;
  /** Number of recent scans to check for persistence (default: 4) */
  persistenceWindow: number;
  /** Minimum count within persistence window to be "persisted" (default: 2) */
  persistenceRequired: number;
}

const DEFAULT_CONFIG: VolatilityConfig = {
  zScoreThresholdMild: 1.5,
  zScoreThresholdModerate: 2.0,
  zScoreThresholdSharp: 2.5,
  minWindowSize: 4,
  persistenceWindow: 4,
  persistenceRequired: 2,
};

// ============= CORE DETECTION =============

/**
 * Compute mean and standard deviation
 */
function computeStats(values: number[]): { mean: number; sd: number } {
  const n = values.length;
  if (n === 0) return { mean: 0, sd: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { mean, sd: 0 };
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;
  return { mean, sd: Math.sqrt(variance) };
}

/**
 * Classify magnitude from absolute z-score
 */
function classifyMagnitude(absZ: number, config: VolatilityConfig): VolatilityMagnitude | null {
  if (absZ >= config.zScoreThresholdSharp) return 'sharp';
  if (absZ >= config.zScoreThresholdModerate) return 'moderate';
  if (absZ >= config.zScoreThresholdMild) return 'mild';
  return null;
}

/**
 * Check persistence: how many of the last N values exceed the mild threshold
 */
function checkPersistence(
  values: number[],
  mean: number,
  sd: number,
  config: VolatilityConfig
): { persisted: boolean; scanCount: number } {
  if (sd === 0) return { persisted: false, scanCount: 0 };
  
  const recentValues = values.slice(-config.persistenceWindow);
  let count = 0;
  
  for (const v of recentValues) {
    const z = Math.abs((v - mean) / sd);
    if (z >= config.zScoreThresholdMild) count++;
  }
  
  return {
    persisted: count >= config.persistenceRequired,
    scanCount: count,
  };
}

/**
 * Detect volatility in a series of values.
 * Analyzes the latest value against the rolling window mean/SD.
 * 
 * Returns null if no volatility event is detected or insufficient data.
 */
export function detectVolatility(
  values: number[],
  configOverride?: Partial<VolatilityConfig>
): VolatilityEvent | null {
  const config = { ...DEFAULT_CONFIG, ...configOverride };
  
  if (values.length < config.minWindowSize) return null;
  
  // Use all-but-last as the baseline window, latest as the test value
  const window = values.slice(0, -1);
  const latest = values[values.length - 1];
  
  const { mean, sd } = computeStats(window);
  
  // No variability in window — can't compute z-score
  if (sd === 0) return null;
  
  const z = (latest - mean) / sd;
  const absZ = Math.abs(z);
  
  const magnitude = classifyMagnitude(absZ, config);
  if (!magnitude) return null;
  
  const type: VolatilityType = z > 0 ? 'spike' : 'dip';
  
  // Check persistence using full window stats
  const fullStats = computeStats(values);
  const persistence = checkPersistence(values, fullStats.mean, fullStats.sd, config);
  
  return {
    type,
    magnitude,
    persisted: persistence.persisted,
    scanCount: persistence.scanCount,
  };
}

/**
 * Detect volatility with domain-specific directionality.
 * Wraps detectVolatility with context about whether positive = good or bad.
 * 
 * @param isPositiveGood - If true, a spike is "good" and a dip is "bad".
 *                          If false, a spike is "bad" and a dip is "good".
 */
export function detectDirectionalVolatility(
  values: number[],
  isPositiveGood: boolean,
  configOverride?: Partial<VolatilityConfig>
): VolatilityEvent | null {
  return detectVolatility(values, configOverride);
}

// ============= NARRATIVE GENERATOR =============

/**
 * Generate approved non-diagnostic narrative for a volatility event.
 */
export function getVolatilityNarrative(event: VolatilityEvent, domain: string): string {
  const magnitudeLabel = event.magnitude === 'sharp' ? 'sharp' : event.magnitude === 'moderate' ? 'notable' : 'mild';
  const directionLabel = event.type === 'spike' ? 'upward shift' : 'downward shift';
  
  if (event.persisted) {
    return `A ${magnitudeLabel} ${directionLabel} has persisted in ${domain} across recent scans, increasing monitoring priority.`;
  }
  
  return `A transient ${magnitudeLabel} ${directionLabel} was detected in ${domain}. No action needed unless pattern persists.`;
}

// ============= UI BADGE CONFIG =============

export interface VolatilityBadgeConfig {
  label: string;
  sublabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  iconDirection: 'up' | 'down';
}

/**
 * Get badge display configuration for a volatility event.
 */
export function getVolatilityBadgeConfig(event: VolatilityEvent): VolatilityBadgeConfig {
  const magnitudeLabel = event.magnitude.charAt(0).toUpperCase() + event.magnitude.slice(1);
  const typeLabel = event.type === 'spike' ? 'Spike' : 'Dip';
  
  let color: string, bgColor: string, borderColor: string;
  
  switch (event.magnitude) {
    case 'sharp':
      color = 'text-orange-700 dark:text-orange-400';
      bgColor = 'bg-orange-50 dark:bg-orange-900/20';
      borderColor = 'border-orange-200 dark:border-orange-800';
      break;
    case 'moderate':
      color = 'text-amber-700 dark:text-amber-400';
      bgColor = 'bg-amber-50 dark:bg-amber-900/20';
      borderColor = 'border-amber-200 dark:border-amber-800';
      break;
    case 'mild':
    default:
      color = 'text-blue-700 dark:text-blue-400';
      bgColor = 'bg-blue-50 dark:bg-blue-900/20';
      borderColor = 'border-blue-200 dark:border-blue-800';
      break;
  }
  
  return {
    label: `${magnitudeLabel} ${typeLabel}`,
    sublabel: event.persisted ? 'Persisted' : 'Transient',
    color,
    bgColor,
    borderColor,
    iconDirection: event.type === 'spike' ? 'up' : 'down',
  };
}
