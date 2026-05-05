/**
 * Neuro & Cognitive Risk Cue System
 * 
 * Modular, longitudinal neuro risk cue system with:
 * - Hard separation of concerns
 * - Non-diagnostic risk cue outputs only
 * - Longitudinal learning (digital twin)
 * - Explainability at every level
 * - Governance guardrails
 * 
 * Architecture:
 * [FacialVideoFeatureExtractor] ---> features only
 * [OpticalRPPGExtractor]        ---> context only
 * [NeuroRiskCueEngine]          ---> inference only
 * [LongitudinalStrengtheningEngine] ---> strengthening only
 */

// Types
export * from './types';

// Modules
export { FacialVideoFeatureExtractor } from './FacialVideoFeatureExtractor';
export { OpticalRPPGExtractor } from './OpticalRPPGExtractor';
export { NeuroRiskCueEngine } from './NeuroRiskCueEngine';
export { LongitudinalStrengtheningEngine, type ExtendedLongitudinalState } from './LongitudinalStrengtheningEngine';

// Orchestrator for convenience
export { NeuroRiskCueOrchestrator } from './NeuroRiskCueOrchestrator';

// Circadian Context (re-exported for convenience)
export * from '../circadianContext';
