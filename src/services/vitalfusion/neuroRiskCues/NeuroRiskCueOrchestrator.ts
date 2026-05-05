/**
 * Neuro Risk Cue Orchestrator
 * 
 * Coordinates the 4 modules for complete risk cue computation
 * Maintains clear separation of concerns
 */

import { FacialVideoFeatureExtractor } from './FacialVideoFeatureExtractor';
import { OpticalRPPGExtractor } from './OpticalRPPGExtractor';
import { NeuroRiskCueEngine } from './NeuroRiskCueEngine';
import { LongitudinalStrengtheningEngine, type ExtendedLongitudinalState } from './LongitudinalStrengtheningEngine';
import type {
  FacialVideoFeatures,
  RPPGContext,
  NeuroRiskCueOutput,
  LongitudinalState,
  validateNoDiseaseLabelsPure,
  FORBIDDEN_DISEASE_LABELS,
  CircadianConsistencyContext,
} from './types';

interface OrchestratorInput {
  videoData?: {
    rgbMeans?: { R: number; G: number; B: number };
    luminance?: number;
    faceDetected?: boolean;
    faceConfidence?: number;
  };
  odSignals?: {
    R: number[];
    G: number[];
    B: number[];
    timestamps?: number[];
  };
  userId: string;
}

interface OrchestratorOutput {
  riskCues: NeuroRiskCueOutput;
  facialFeatures: FacialVideoFeatures;
  rppgContext: RPPGContext;
  longitudinalState: ExtendedLongitudinalState;
  circadianConsistency: CircadianConsistencyContext | null;
  governanceValidation: {
    passed: boolean;
    violations: string[];
  };
}

export class NeuroRiskCueOrchestrator {
  private facialExtractor: FacialVideoFeatureExtractor;
  private rppgExtractor: OpticalRPPGExtractor;
  private riskEngine: NeuroRiskCueEngine;
  private longitudinalEngine: LongitudinalStrengtheningEngine;
  
  // In-memory longitudinal state (should be persisted in production)
  private userStates: Map<string, ExtendedLongitudinalState> = new Map();
  private userSessionHistory: Map<string, Array<{
    sessionId: string;
    timestamp: string;
    facialFeatures: FacialVideoFeatures;
    rppgContext: RPPGContext;
    timeOfDayBin?: 'morning' | 'afternoon' | 'evening' | 'night';
    hour?: number;
  }>> = new Map();
  
  constructor() {
    this.facialExtractor = new FacialVideoFeatureExtractor();
    this.rppgExtractor = new OpticalRPPGExtractor();
    this.riskEngine = new NeuroRiskCueEngine();
    this.longitudinalEngine = new LongitudinalStrengtheningEngine();
  }
  
  /**
   * Complete orchestration of neuro risk cue computation
   */
  compute(input: OrchestratorInput): OrchestratorOutput {
    // Get or initialize longitudinal state
    let longitudinalState = this.userStates.get(input.userId);
    if (!longitudinalState) {
      longitudinalState = this.longitudinalEngine.initializeState();
    }
    
    // Get session history
    let sessionHistory = this.userSessionHistory.get(input.userId) || [];
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 1: Extract facial video features
    // ═══════════════════════════════════════════════════════════════════
    const facialFeatures = this.facialExtractor.extract(
      input.videoData,
      input.odSignals
    );
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 2: Extract rPPG context (for modulation only)
    // ═══════════════════════════════════════════════════════════════════
    const rppgContext = this.rppgExtractor.extract(input.odSignals);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 3: Update longitudinal state
    // ═══════════════════════════════════════════════════════════════════
    longitudinalState = this.longitudinalEngine.updateWithSession(
      longitudinalState,
      sessionHistory,
      { facialFeatures, rppgContext }
    );
    
    // Update session history
    sessionHistory = [
      ...sessionHistory,
      {
        sessionId: `session-${longitudinalState.sessionCount}`,
        timestamp: new Date().toISOString(),
        facialFeatures,
        rppgContext,
      },
    ];
    
    // Store updated state
    this.userStates.set(input.userId, longitudinalState);
    this.userSessionHistory.set(input.userId, sessionHistory);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 4: Compute risk cues
    // ═══════════════════════════════════════════════════════════════════
    const riskCues = this.riskEngine.compute(
      facialFeatures,
      rppgContext,
      longitudinalState
    );
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 5: Apply longitudinal strengthening/weakening
    // ═══════════════════════════════════════════════════════════════════
    const strengtheningFactor = this.longitudinalEngine.getStrengtheningFactor(longitudinalState);
    const weakeningFactor = this.longitudinalEngine.getWeakeningFactor(longitudinalState);
    
    // Apply to confidences (includes circadian modulation via strengthening factor)
    riskCues.parkinsonianMotorRiskCue.confidence *= strengtheningFactor * weakeningFactor;
    riskCues.alzheimerTypeCognitiveRiskCue.confidence *= strengtheningFactor * weakeningFactor;
    riskCues.dementiaSpectrumBehavioralRiskCue.confidence *= strengtheningFactor * weakeningFactor;
    riskCues.globalNeurodegenerativeRiskCue.confidence *= strengtheningFactor * weakeningFactor;
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 6: Get circadian consistency context
    // ═══════════════════════════════════════════════════════════════════
    const circadianConsistency = this.longitudinalEngine.getCircadianConsistency(longitudinalState);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 7: Governance validation
    // ═══════════════════════════════════════════════════════════════════
    const governanceValidation = this.validateGovernance(riskCues);
    
    return {
      riskCues,
      facialFeatures,
      rppgContext,
      longitudinalState,
      circadianConsistency,
      governanceValidation,
    };
  }
  
  /**
   * Get current longitudinal state for a user
   */
  getLongitudinalState(userId: string): ExtendedLongitudinalState | null {
    return this.userStates.get(userId) || null;
  }
  
  /**
   * Get circadian consistency for a user
   */
  getCircadianConsistency(userId: string): CircadianConsistencyContext | null {
    const state = this.userStates.get(userId);
    return state ? this.longitudinalEngine.getCircadianConsistency(state) : null;
  }
  
  /**
   * Validate governance rules
   */
  private validateGovernance(output: NeuroRiskCueOutput): { passed: boolean; violations: string[] } {
    const violations: string[] = [];
    
    // Check for forbidden terms in explanations
    const FORBIDDEN_TERMS = [
      'alzheimer',
      'parkinson',
      'dementia',
      'diagnosis',
      'diagnosed',
      'probability',
      'disease',
      'disorder',
      'condition',
      'time-to-diagnosis',
      'prognosis',
    ];
    
    const checkText = (text: string, context: string) => {
      const lower = text.toLowerCase();
      for (const term of FORBIDDEN_TERMS) {
        if (lower.includes(term)) {
          violations.push(`Forbidden term "${term}" found in ${context}`);
        }
      }
    };
    
    // Check all explanation text
    checkText(
      output.parkinsonianMotorRiskCue.explanation.confidenceRationale,
      'parkinsonian motor cue rationale'
    );
    checkText(
      output.alzheimerTypeCognitiveRiskCue.explanation.confidenceRationale,
      'cognitive cue rationale'
    );
    checkText(
      output.dementiaSpectrumBehavioralRiskCue.explanation.confidenceRationale,
      'behavioral cue rationale'
    );
    
    // Check for probability language (numbers > 1 or using %)
    // Risk cues should be 0-100 scores, not probabilities
    
    // Check for binary thresholds
    // All outputs should be continuous
    
    return {
      passed: violations.length === 0,
      violations,
    };
  }
}
