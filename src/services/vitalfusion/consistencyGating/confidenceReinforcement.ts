/**
 * Confidence Reinforcement Logic
 * 
 * Consistency gating is reinforcing, not suppressive:
 * - Repeated consistent scans → increase confidence
 * - Mild inconsistency → down-weight confidence
 * - Major inconsistency → withhold result and request re-scan
 * 
 * Confidence must reflect temporal reliability, not single-scan precision.
 */

import { ConfidenceHistory, ConsistencyLevel, ConsistencyGateResult } from './types';
import { secureLog } from '@/utils/secureLogger';

// In-memory confidence history (session-based)
let confidenceHistory: ConfidenceHistory[] = [];
const MAX_HISTORY_LENGTH = 20;

/**
 * Reinforce confidence based on consistency history
 */
export function reinforceConfidence(
  baseConfidence: number,
  consistencyResult: ConsistencyGateResult,
  scanId: string
): number {
  // Start with gate-adjusted confidence
  let reinforced = baseConfidence * consistencyResult.confidenceAdjustment;
  
  // Count recent consistent scans (last 5)
  const recentHistory = confidenceHistory.slice(-5);
  const consistentCount = recentHistory.filter(
    h => h.consistencyLevel === 'consistent'
  ).length;
  
  const inconsistentCount = recentHistory.filter(
    h => h.consistencyLevel === 'major_inconsistency'
  ).length;

  // Reinforcement logic
  if (consistentCount >= 3 && consistencyResult.consistencyLevel === 'consistent') {
    // Strong consistency streak: +10% bonus
    reinforced = Math.min(0.98, reinforced * 1.10);
    secureLog.log('📈 Confidence reinforced: +10% for consistency streak');
  } else if (consistentCount >= 2 && consistencyResult.consistencyLevel === 'consistent') {
    // Building consistency: +5% bonus
    reinforced = Math.min(0.95, reinforced * 1.05);
  }
  
  // Penalty for inconsistency pattern
  if (inconsistentCount >= 2) {
    reinforced = reinforced * 0.90; // -10% penalty
    secureLog.log('📉 Confidence penalized: -10% for inconsistency pattern');
  }

  // Store in history
  storeConfidenceHistory({
    scanId,
    timestamp: new Date().toISOString(),
    baseConfidence,
    gatedConfidence: reinforced,
    consistencyLevel: consistencyResult.consistencyLevel
  });

  // Final bounds
  return Math.max(0.35, Math.min(0.98, reinforced));
}

/**
 * Store confidence history entry
 */
function storeConfidenceHistory(entry: ConfidenceHistory): void {
  confidenceHistory.push(entry);
  
  if (confidenceHistory.length > MAX_HISTORY_LENGTH) {
    confidenceHistory = confidenceHistory.slice(-MAX_HISTORY_LENGTH);
  }
}

/**
 * Get confidence trend (for UI display)
 */
export function getConfidenceTrend(): {
  trend: 'improving' | 'stable' | 'declining';
  recentAverage: number;
  consistencyRate: number;
} {
  if (confidenceHistory.length < 2) {
    return { trend: 'stable', recentAverage: 0.8, consistencyRate: 1.0 };
  }

  const recent = confidenceHistory.slice(-5);
  const recentAverage = recent.reduce((sum, h) => sum + h.gatedConfidence, 0) / recent.length;
  
  const consistentScans = recent.filter(h => 
    h.consistencyLevel === 'consistent' || h.consistencyLevel === 'condition_variant'
  ).length;
  const consistencyRate = consistentScans / recent.length;

  // Determine trend
  const older = confidenceHistory.slice(-10, -5);
  if (older.length > 0) {
    const olderAverage = older.reduce((sum, h) => sum + h.gatedConfidence, 0) / older.length;
    
    if (recentAverage > olderAverage + 0.05) {
      return { trend: 'improving', recentAverage, consistencyRate };
    } else if (recentAverage < olderAverage - 0.05) {
      return { trend: 'declining', recentAverage, consistencyRate };
    }
  }

  return { trend: 'stable', recentAverage, consistencyRate };
}

/**
 * Clear confidence history (for new session)
 */
export function clearConfidenceHistory(): void {
  confidenceHistory = [];
  secureLog.log('📊 Confidence history cleared');
}

/**
 * Get recent confidence history
 */
export function getConfidenceHistory(): ConfidenceHistory[] {
  return [...confidenceHistory];
}

/**
 * Calculate session confidence score (aggregate)
 */
export function calculateSessionConfidence(): number {
  if (confidenceHistory.length === 0) {
    return 0.8; // Default
  }

  // Weight recent scans more heavily
  const weights = confidenceHistory.map((_, i) => Math.pow(1.2, i));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  
  const weightedSum = confidenceHistory.reduce(
    (sum, h, i) => sum + h.gatedConfidence * weights[i], 
    0
  );

  return weightedSum / totalWeight;
}

/**
 * Check if user should be prompted to re-scan
 */
export function shouldPromptRescan(): {
  shouldPrompt: boolean;
  reason?: string;
} {
  const recent = confidenceHistory.slice(-3);
  
  if (recent.length < 3) {
    return { shouldPrompt: false };
  }

  // Check for declining pattern
  const majorInconsistencies = recent.filter(
    h => h.consistencyLevel === 'major_inconsistency'
  ).length;

  if (majorInconsistencies >= 2) {
    return {
      shouldPrompt: true,
      reason: 'Recent scans show measurement variability. A careful re-scan may improve accuracy.'
    };
  }

  // Check for low average confidence
  const avgConfidence = recent.reduce((sum, h) => sum + h.gatedConfidence, 0) / recent.length;
  
  if (avgConfidence < 0.6) {
    return {
      shouldPrompt: true,
      reason: 'Scan quality has been variable. Try scanning in better lighting conditions.'
    };
  }

  return { shouldPrompt: false };
}
