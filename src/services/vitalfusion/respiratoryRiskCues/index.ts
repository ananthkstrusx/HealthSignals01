/**
 * Respiratory Risk Cue System
 * 
 * Provides contextual, non-diagnostic respiratory risk cues that:
 * - Are derived from natural breathing during the scan
 * - Reinforce or contextualize Neuro + Cognitive Risk Cues
 * - Never independently generate risk cues
 * - Use longitudinal learning in Twinsphere
 * 
 * CRITICAL: Respiratory cues are CONTEXTUAL only
 */

// Types
export type {
  RespiratoryRiskCue,
  RespiratoryRiskCueOutput,
  RespiratoryRiskCueExplanation,
  RespiratoryFeatureContribution,
  RespiratoryLongitudinalState,
  RespiratoryBaseline,
} from './types';

export {
  RESPIRATORY_CONFIDENCE_RULES,
  RESPIRATORY_CUE_TOOLTIPS,
  RESPIRATORY_SECTION_HELPER,
} from './types';

// Engine
export { RespiratoryRiskCueEngine } from './RespiratoryRiskCueEngine';
