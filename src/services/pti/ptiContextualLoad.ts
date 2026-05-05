/**
 * PhysioTrace™ Contextual Load Awareness
 * 
 * Optional input layer for anchoring trajectory interpretation.
 * Never framed as blame. Never overrides physiological signals.
 */

import { PTIState } from './ptiReasoningEngine';
import { sanitizeNarrative } from './ptiLanguageGuardrails';

export interface ContextualInput {
  travel?: boolean;
  travelDuration?: number; // days
  timezoneShift?: number; // hours displaced
  workIntensity?: 'low' | 'moderate' | 'high' | 'extreme';
  environmentalStress?: 'low' | 'moderate' | 'high';
  scheduleIrregularity?: 'none' | 'mild' | 'significant';
}

export interface ContextualLoadResult {
  hasContext: boolean;
  contextNarrative: string;
  anchoredInterpretation: string;
}

export function applyContextualLoad(ptiState: PTIState, context: ContextualInput): ContextualLoadResult {
  const factors: string[] = [];

  if (context.travel && context.travelDuration && context.travelDuration > 1) {
    factors.push('recent travel');
  }
  if (context.timezoneShift && Math.abs(context.timezoneShift) >= 3) {
    factors.push('sustained schedule displacement');
  }
  if (context.workIntensity === 'high' || context.workIntensity === 'extreme') {
    factors.push('elevated work intensity');
  }
  if (context.environmentalStress === 'high') {
    factors.push('environmental load');
  }
  if (context.scheduleIrregularity === 'significant') {
    factors.push('significant schedule irregularity');
  }

  if (factors.length === 0) {
    return {
      hasContext: false,
      contextNarrative: 'No contextual factors have been provided.',
      anchoredInterpretation: ptiState.narrative,
    };
  }

  const factorStr = factors.join(', ');
  const contextNarrative = sanitizeNarrative(
    `The current trajectory aligns with ${factorStr}. These factors anchor the interpretation without overriding physiological signals.`
  );

  let anchoredInterpretation: string;
  if (ptiState.direction === 'drifting') {
    anchoredInterpretation = `Current drift patterns are consistent with ${factorStr}. The trajectory may stabilize as contextual load normalizes.`;
  } else if (ptiState.adaptationEffort === 'high') {
    anchoredInterpretation = `Elevated adaptive cost coincides with ${factorStr}. This context does not assign cause but helps frame the trajectory.`;
  } else {
    anchoredInterpretation = `The system is maintaining its trajectory alongside ${factorStr}. Adaptation appears sufficient for current demands.`;
  }

  return {
    hasContext: true,
    contextNarrative,
    anchoredInterpretation: sanitizeNarrative(anchoredInterpretation),
  };
}
