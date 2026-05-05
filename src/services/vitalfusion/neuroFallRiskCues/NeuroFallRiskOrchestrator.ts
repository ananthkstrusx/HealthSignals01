/**
 * Neuro Fall Risk Orchestrator
 * 
 * Main orchestrator for Neuro Fall Risk Cues system.
 * Coordinates all modules in sequence:
 * 1. Camera source registration
 * 2. Suppression check
 * 3. Signal extraction
 * 4. Baseline computation
 * 5. Temporal accumulation
 * 6. Physiology support
 * 7. Risk band computation
 * 8. Messaging generation
 * 
 * GOVERNANCE:
 * - Predictive screening only (NOT fall detection)
 * - Non-diagnostic outputs only
 * - Consent required for alerts
 */

import type {
  FallRiskInput,
  NeuroFallRiskCue,
  NeuroMotorDeviations,
  MotorBaselineSignature,
  FallRiskMessaging,
  CameraSource,
} from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';
import { validateCameraSource, getCameraWeightingInfo } from './cameraRegistry';
import { MotorBaselineEngine } from './motorBaselineEngine';
import { DeviationSignalExtractor } from './deviationSignalExtractor';
import { TemporalAccumulationEngine } from './temporalAccumulationEngine';
import { RiskBandComputer } from './riskBandComputer';
import { SuppressionGuard } from './suppressionGuard';
import { PhysiologySupport } from './physiologySupport';
import { getMessaging, getDetailedStaffMessage, getDetailedUserMessage } from './messagingEngine';

// ═══════════════════════════════════════════════════════════════════════════
// ORCHESTRATOR OUTPUT
// ═══════════════════════════════════════════════════════════════════════════

export interface NeuroFallRiskOutput {
  /** Fall risk cue result */
  fallRiskCue: NeuroFallRiskCue;
  
  /** Latest deviation signals */
  latestDeviations: NeuroMotorDeviations | null;
  
  /** Current baseline (if available) */
  baseline: MotorBaselineSignature | null;
  
  /** Messaging for staff and user */
  messaging: FallRiskMessaging;
  
  /** Governance validation */
  governanceValidation: {
    passed: boolean;
    violations: string[];
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// NEURO FALL RISK ORCHESTRATOR
// ═══════════════════════════════════════════════════════════════════════════

export class NeuroFallRiskOrchestrator {
  private baselineEngine: MotorBaselineEngine;
  private signalExtractor: DeviationSignalExtractor;
  private temporalEngine: TemporalAccumulationEngine;
  private riskBandComputer: RiskBandComputer;
  private suppressionGuard: SuppressionGuard;
  private physiologySupport: PhysiologySupport;
  
  // In-memory state (should be persisted in production)
  private userDeviationHistory: Map<string, NeuroMotorDeviations[]> = new Map();
  private userBaselines: Map<string, MotorBaselineSignature> = new Map();
  
  constructor() {
    this.baselineEngine = new MotorBaselineEngine();
    this.signalExtractor = new DeviationSignalExtractor();
    this.temporalEngine = new TemporalAccumulationEngine();
    this.riskBandComputer = new RiskBandComputer();
    this.suppressionGuard = new SuppressionGuard();
    this.physiologySupport = new PhysiologySupport();
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.CAPABILITY_REGISTER}] NeuroFallRiskOrchestrator initialized`);
  }
  
  /**
   * Compute fall risk cue from input
   */
  compute(input: FallRiskInput, userId: string): NeuroFallRiskOutput {
    console.log(`\n[${FALL_RISK_GOVERNOR_IDS.CAPABILITY_REGISTER}] === Starting Fall Risk Computation ===`);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 1: Register and validate camera source
    // ═══════════════════════════════════════════════════════════════════
    const source = validateCameraSource(input.cameraSource);
    console.log(`[${FALL_RISK_GOVERNOR_IDS.CAMERA_WEIGHTING}] Camera: ${source} (${getCameraWeightingInfo(source)})`);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 2: Check suppression conditions first
    // ═══════════════════════════════════════════════════════════════════
    const suppression = this.suppressionGuard.check(input.cameraAnalytics, input.context);
    if (suppression.suppressed) {
      return this.createSuppressedOutput(suppression.reason!, source, input.consentGiven);
    }
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 3: Extract deviation signals
    // ═══════════════════════════════════════════════════════════════════
    const deviations = this.signalExtractor.extract(input.cameraAnalytics, source);
    
    // Update deviation history
    let history = this.userDeviationHistory.get(userId) || [];
    history = [...history, deviations];
    // Also include any provided history
    if (input.deviationHistory.length > 0) {
      history = [...input.deviationHistory, deviations];
    }
    this.userDeviationHistory.set(userId, history);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 4: Compute or retrieve motor baseline
    // ═══════════════════════════════════════════════════════════════════
    let baseline = this.userBaselines.get(userId) || null;
    const newBaseline = this.baselineEngine.computeBaseline(history);
    if (newBaseline && (!baseline || newBaseline.baselineConfidence > baseline.baselineConfidence)) {
      baseline = newBaseline;
      this.userBaselines.set(userId, baseline);
    }
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 5: Compute temporal accumulation
    // ═══════════════════════════════════════════════════════════════════
    const accumulation = this.temporalEngine.compute(history, baseline);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 6: Evaluate optional physiology support
    // ═══════════════════════════════════════════════════════════════════
    const physiologyResult = this.physiologySupport.evaluate(
      input.autonomicInstability,
      input.rrIrregularity
    );
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 7: Compute risk band
    // ═══════════════════════════════════════════════════════════════════
    let fallRiskCue = this.riskBandComputer.compute(
      accumulation,
      deviations,
      baseline,
      source,
      physiologyResult
    );
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 8: Validate single-event safety constraint
    // ═══════════════════════════════════════════════════════════════════
    if (!this.temporalEngine.isSingleEventSafe(history, fallRiskCue.riskBand)) {
      // Downgrade to MODERATE if single event triggered HIGH
      fallRiskCue = {
        ...fallRiskCue,
        riskBand: 'MODERATE',
        explanation: {
          ...fallRiskCue.explanation,
          confidenceRationale: fallRiskCue.explanation.confidenceRationale + ' (downgraded from HIGH - single event)',
        },
      };
    }
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 9: Generate messaging
    // ═══════════════════════════════════════════════════════════════════
    const messaging = getMessaging(fallRiskCue.riskBand, input.consentGiven);
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 10: Governance validation
    // ═══════════════════════════════════════════════════════════════════
    const governanceValidation = this.validateGovernance(fallRiskCue, messaging);
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.CAPABILITY_REGISTER}] === Fall Risk Computation Complete ===\n`);
    
    return {
      fallRiskCue,
      latestDeviations: deviations,
      baseline,
      messaging,
      governanceValidation,
    };
  }
  
  /**
   * Create suppressed output
   */
  private createSuppressedOutput(
    reason: string,
    source: CameraSource,
    consentGiven: boolean
  ): NeuroFallRiskOutput {
    const fallRiskCue = this.riskBandComputer.createSuppressedOutput(reason, source);
    
    return {
      fallRiskCue,
      latestDeviations: null,
      baseline: null,
      messaging: {
        staffMessage: 'Assessment suppressed: ' + reason,
        userMessage: consentGiven ? 'Unable to complete assessment at this time.' : '',
        consentRequired: false,
      },
      governanceValidation: {
        passed: true,
        violations: [],
      },
    };
  }
  
  /**
   * Validate governance rules
   */
  private validateGovernance(
    fallRiskCue: NeuroFallRiskCue,
    messaging: FallRiskMessaging
  ): { passed: boolean; violations: string[] } {
    const violations: string[] = [];
    
    // Check for forbidden diagnostic terms
    const FORBIDDEN_TERMS = [
      'diagnosis',
      'diagnosed',
      'disease',
      'disorder',
      'condition',
      'fall detected',
      'falling',
      'fell',
    ];
    
    const checkText = (text: string, context: string) => {
      const lower = text.toLowerCase();
      for (const term of FORBIDDEN_TERMS) {
        if (lower.includes(term)) {
          violations.push(`Forbidden term "${term}" found in ${context}`);
        }
      }
    };
    
    // Check explanation text
    checkText(fallRiskCue.explanation.confidenceRationale, 'confidence rationale');
    checkText(fallRiskCue.explanation.temporalContext, 'temporal context');
    
    // Check messaging
    checkText(messaging.staffMessage, 'staff message');
    checkText(messaging.userMessage, 'user message');
    
    // Check for numeric probability language
    if (fallRiskCue.explanation.confidenceRationale.includes('%') && 
        !fallRiskCue.explanation.confidenceRationale.includes('confidence')) {
      violations.push('Numeric probability found in rationale');
    }
    
    return {
      passed: violations.length === 0,
      violations,
    };
  }
  
  /**
   * Get user's current baseline
   */
  getBaseline(userId: string): MotorBaselineSignature | null {
    return this.userBaselines.get(userId) || null;
  }
  
  /**
   * Get user's deviation history
   */
  getDeviationHistory(userId: string): NeuroMotorDeviations[] {
    return this.userDeviationHistory.get(userId) || [];
  }
  
  /**
   * Reset user state (for testing)
   */
  resetUserState(userId: string): void {
    this.userDeviationHistory.delete(userId);
    this.userBaselines.delete(userId);
    console.log(`[${FALL_RISK_GOVERNOR_IDS.CAPABILITY_REGISTER}] User state reset: ${userId}`);
  }
}
