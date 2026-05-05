/**
 * Persistence Validator
 * 
 * A signal must persist across scans to count for PhysioTrace trajectory inputs.
 * Rule: signal present in ≥2 of last 3 scans, OR ≥3 of last 5 scans.
 * 
 * Without persistence enforcement, AUC collapses for:
 * - Hb, HbA1c, glucose patterns (require 5-14 scans)
 * - Cholesterol patterns (require 7-21 scans)
 */

export interface PersistenceInput {
  /** Array of boolean flags: did this signal appear in each recent scan? (newest first) */
  signalPresence: boolean[];
}

export interface PersistenceResult {
  /** Whether the signal meets persistence requirements */
  persistent: boolean;
  /** Ratio of scans where signal was present */
  persistenceRatio: number;
  /** Number of scans where signal matched */
  scansMatched: number;
  /** Total scans evaluated */
  totalScansEvaluated: number;
  /** Which rule was satisfied (if any) */
  satisfiedRule: '2_of_3' | '3_of_5' | 'none';
}

/**
 * Validate persistence of a signal across recent scans.
 * 
 * @param input - signalPresence array (newest first, at least 3 entries recommended)
 * @returns PersistenceResult
 */
export function validatePersistence(input: PersistenceInput): PersistenceResult {
  const presence = input.signalPresence;
  const total = presence.length;

  if (total < 3) {
    // Not enough history — cannot validate persistence
    return {
      persistent: false,
      persistenceRatio: 0,
      scansMatched: presence.filter(Boolean).length,
      totalScansEvaluated: total,
      satisfiedRule: 'none',
    };
  }

  // Check 2-of-3 rule (last 3 scans)
  const last3 = presence.slice(0, 3);
  const matchesIn3 = last3.filter(Boolean).length;
  const passes2of3 = matchesIn3 >= 2;

  // Check 3-of-5 rule (last 5 scans, if available)
  let passes3of5 = false;
  if (total >= 5) {
    const last5 = presence.slice(0, 5);
    const matchesIn5 = last5.filter(Boolean).length;
    passes3of5 = matchesIn5 >= 3;
  }

  const persistent = passes2of3 || passes3of5;
  const allMatches = presence.filter(Boolean).length;

  return {
    persistent,
    persistenceRatio: total > 0 ? allMatches / total : 0,
    scansMatched: allMatches,
    totalScansEvaluated: total,
    satisfiedRule: passes2of3 ? '2_of_3' : passes3of5 ? '3_of_5' : 'none',
  };
}

/**
 * Validate persistence for multiple signals at once.
 * Returns a map of signal name → persistence result.
 */
export function validateMultiSignalPersistence(
  signals: Record<string, boolean[]>
): Record<string, PersistenceResult> {
  const results: Record<string, PersistenceResult> = {};
  for (const [name, presence] of Object.entries(signals)) {
    results[name] = validatePersistence({ signalPresence: presence });
  }
  return results;
}
