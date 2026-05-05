/**
 * PhysioTrace™ Language & Copy Guardrails
 * 
 * Strict language governance for all PhysioTrace™ outputs.
 * Enforces non-diagnostic, trajectory-first vocabulary.
 */

import { PTIState } from './ptiReasoningEngine';

// FORBIDDEN terms: never use in any PhysioTrace™ output
const FORBIDDEN_TERMS = [
  'diagnose', 'diagnosed', 'diagnosis', 'diagnostic',
  'detect', 'detected', 'detection',
  'disease', 'diseases',
  'risk', 'risks', 'at-risk', 'at risk',
  'predict', 'predicted', 'prediction', 'predictive',
  'condition', 'conditions', 'medical condition',
  'clinical', 'clinically',
  'normal', 'abnormal',
  'symptom', 'symptoms',
  'treatment', 'treat',
  'prescribe', 'prescription',
  'pathology', 'pathological',
  'prognosis',
  'mortality', 'morbidity',
  'chronic', 'acute',
];

// PREFERRED terms: always use these instead
export const PREFERRED_TERMS = [
  'reveal', 'surface', 'interpret', 'drift', 'stabilize',
  'adapt', 'commit', 'recover', 'trajectory', 'direction',
  'movement', 'pattern', 'trend', 'window', 'reserve',
  'capacity', 'effort', 'balance', 'load', 'replenish',
  'envelope', 'memory depth', 'adaptive cost', 'load translation',
  'threshold event', 'mode', 'readiness',
];

/**
 * Sanitize narrative text by replacing forbidden terms
 */
export function sanitizeNarrative(text: string): string {
  let sanitized = text;
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'gi');
    sanitized = sanitized.replace(regex, '[term removed]');
  }
  return sanitized;
}

/**
 * Check if text contains any forbidden terms
 */
export function containsForbiddenTerms(text: string): boolean {
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'i');
    if (regex.test(text)) return true;
  }
  return false;
}

/**
 * Regulatory-safe disclaimer — shown on every PhysioTrace™ panel
 */
export function getDisclaimer(): string {
  return 'This system does not provide medical advice. It does not diagnose or predict disease. It offers non-clinical insight into how physiological patterns are changing over time.';
}

/**
 * Category enforcement response — used when PhysioTrace™ is compared to wearables/diagnostics
 */
export function getCategoryEnforcement(): string {
  return 'PhysioTrace™ operates in a different category. It focuses on trajectory and system movement, not measurement or diagnosis.';
}

/**
 * Language audit report — for the Language Governance panel
 */
export function getLanguageAuditReport() {
  return {
    forbiddenTerms: FORBIDDEN_TERMS,
    forbiddenCount: FORBIDDEN_TERMS.length,
    preferredTerms: PREFERRED_TERMS,
    preferredCount: PREFERRED_TERMS.length,
    enforcementMethod: 'sanitizeNarrative(): regex replacement on all generated text',
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Consumer-facing explanation using approved metaphors
 */
export function getUserExplanation(state: PTIState): string {
  if (state.direction === 'improving' && state.reserveState === 'adequate') {
    return 'Your body is like a system adjusting to load. Right now, it is recovering well, like a battery that recharges fully between uses. This trajectory shows strong adaptation.';
  }
  if (state.direction === 'drifting' && state.reserveState === 'depleting') {
    return 'Think of your body as a weather system. Currently, the pattern shows increasing energy expenditure, like a storm drawing from surrounding systems. This trajectory is still reversible with adjusted load.';
  }
  if (state.direction === 'stabilizing' && state.compensation === 'strained') {
    return 'Your body is like a system adjusting to load. Right now, it is compensating, but doing so with increasing effort. This trajectory is still reversible.';
  }
  if (state.direction === 'drifting') {
    return 'Think of this like navigation. The system is drifting from its baseline course. The drift is gradual and the path back remains available.';
  }
  return 'Your body maintains a steady course, like calm weather patterns. The system is balanced between energy use and recovery.';
}

/**
 * Get direction-specific metaphor
 */
export function getDirectionMetaphor(state: PTIState): string {
  switch (state.direction) {
    case 'improving':
      return 'Like favorable winds filling sails. The system moves with natural momentum.';
    case 'drifting':
      return 'Like a gradual current shift. The system is moving away from its charted course.';
    case 'stabilizing':
      return 'Like calm waters. The system holds its position with balanced effort.';
  }
}
