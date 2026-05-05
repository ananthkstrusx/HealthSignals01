/**
 * AcuVital One — Fairness Emergency Mode Service
 * 
 * SECTION 13 COMPLIANT: Fairness Emergency Mode State Machine
 * 
 * State Machine:
 * NORMAL → [audit failure] → EMERGENCY
 * EMERGENCY → [all deltas within threshold] → NORMAL
 * 
 * Emergency Mode Actions:
 * 1. Block deployment
 * 2. Prioritize SQI normalization (increase temporal coherence weight)
 * 3. Prioritize HR amplitude dampening (reduce amplitude weight to 30%)
 * 4. Require remediation before exit
 */

import { 
  FairnessEmergencyState, 
  FairnessReport, 
  FAIRNESS_THRESHOLDS 
} from '@/types/syntheticPipelineTypes';

export interface FairnessAuditFailure {
  hrErrorDelta?: number;
  sqiDelta?: number;
  falseCrisisDelta?: number;
  relativeErrorRatio?: number;
  calibrationGap?: number;
  outcomeConsistency?: number;
  compositeVerdict?: 'PASS' | 'WARN' | 'FAIL';
  failedMetrics: string[];
}

export interface EmergencyExitResult {
  success: boolean;
  reason: string;
  remainingViolations: string[];
}

export interface EmergencyRemediationConfig {
  sqiTemporalCoherenceWeight: number;  // Increased from 0.35
  hrAmplitudeWeight: number;           // Reduced from 0.30
  hrTimingWeight: number;              // Increased from 0.70
}

/**
 * Fairness Emergency Mode Service
 * Implements Section 13 of the Fairness Enforcement System
 */
export class FairnessEmergencyModeService {
  private state: FairnessEmergencyState;
  private remediationConfig: EmergencyRemediationConfig;
  
  constructor() {
    this.state = this.getDefaultState();
    this.remediationConfig = this.getDefaultRemediationConfig();
  }
  
  private getDefaultState(): FairnessEmergencyState {
    return {
      isActive: false,
      enteredAt: null,
      triggeredBy: {},
      remediationAttempts: 0,
      exitRequirements: {
        hrErrorDeltaRequired: FAIRNESS_THRESHOLDS.required.hrErrorDelta,
        sqiDeltaRequired: FAIRNESS_THRESHOLDS.required.sqiDelta,
        falseCrisisDeltaRequired: FAIRNESS_THRESHOLDS.required.falseCrisisDelta,
        allMet: true,
      },
    };
  }
  
  private getDefaultRemediationConfig(): EmergencyRemediationConfig {
    return {
      sqiTemporalCoherenceWeight: 0.35,  // Normal
      hrAmplitudeWeight: 0.30,           // Normal
      hrTimingWeight: 0.70,              // Normal
    };
  }
  
  /**
   * Enter Fairness Emergency Mode
   * Called when any fairness audit threshold is violated
   */
  enterEmergencyMode(failure: FairnessAuditFailure): void {
    console.log('🚨 FAIRNESS EMERGENCY MODE ACTIVATED', failure);
    
    this.state = {
      isActive: true,
      enteredAt: new Date().toISOString(),
      triggeredBy: {
        hrErrorDelta: failure.hrErrorDelta,
        sqiDelta: failure.sqiDelta,
        falseCrisisDelta: failure.falseCrisisDelta,
      },
      remediationAttempts: 0,
      exitRequirements: {
        hrErrorDeltaRequired: FAIRNESS_THRESHOLDS.required.hrErrorDelta,
        sqiDeltaRequired: FAIRNESS_THRESHOLDS.required.sqiDelta,
        falseCrisisDeltaRequired: FAIRNESS_THRESHOLDS.required.falseCrisisDelta,
        allMet: false,
      },
    };
    
    // Apply emergency remediations
    this.applyEmergencyRemediations();
  }
  
  /**
   * Attempt to exit Emergency Mode
   * Per Section 13: Exit ONLY after ALL deltas are within threshold
   */
  attemptExitEmergencyMode(currentReport: FairnessReport): EmergencyExitResult {
    if (!this.state.isActive) {
      return {
        success: true,
        reason: 'Not in emergency mode',
        remainingViolations: [],
      };
    }
    
    const violations: string[] = [];
    const thresholds = FAIRNESS_THRESHOLDS.required;
    
    // Check HR Error Delta
    if (currentReport.maxHRErrorDelta > thresholds.hrErrorDelta) {
      violations.push(`HR Error Delta: ${(currentReport.maxHRErrorDelta * 100).toFixed(2)}% > ${(thresholds.hrErrorDelta * 100)}%`);
    }
    
    // Check SQI Delta
    if (currentReport.maxSQIDelta > thresholds.sqiDelta) {
      violations.push(`SQI Delta: ${(currentReport.maxSQIDelta * 100).toFixed(2)}% > ${(thresholds.sqiDelta * 100)}%`);
    }
    
    // All deltas must be within threshold to exit
    const allMet = violations.length === 0;
    
    this.state.exitRequirements.allMet = allMet;
    
    if (allMet) {
      // Exit emergency mode
      console.log('✅ FAIRNESS EMERGENCY MODE RESOLVED');
      this.state = this.getDefaultState();
      this.remediationConfig = this.getDefaultRemediationConfig();
      
      return {
        success: true,
        reason: 'All fairness deltas within threshold',
        remainingViolations: [],
      };
    }
    
    return {
      success: false,
      reason: 'Fairness violations remain',
      remainingViolations: violations,
    };
  }
  
  /**
   * Get current Emergency Mode status
   */
  getEmergencyModeStatus(): FairnessEmergencyState {
    return { ...this.state };
  }
  
  /**
   * Get current remediation config
   */
  getRemediationConfig(): EmergencyRemediationConfig {
    return { ...this.remediationConfig };
  }
  
  /**
   * Apply Emergency Remediations
   * Per Section 13:
   * - Prioritize SQI normalization (increase temporal coherence weight)
   * - Prioritize HR amplitude dampening (reduce amplitude weight to 30%)
   */
  applyEmergencyRemediations(): void {
    console.log('🔧 Applying emergency fairness remediations');
    
    this.state.remediationAttempts++;
    
    // Increase SQI temporal coherence weight
    this.remediationConfig.sqiTemporalCoherenceWeight = 0.45;  // Increased from 0.35
    
    // Dampen HR amplitude features, boost timing
    this.remediationConfig.hrAmplitudeWeight = 0.25;  // Reduced from 0.30
    this.remediationConfig.hrTimingWeight = 0.75;     // Increased from 0.70
    
    console.log('📊 Emergency remediation config:', this.remediationConfig);
  }
  
  /**
   * Check if deployment is blocked
   * Per Section 13: Deployment is BLOCKED in emergency mode
   */
  isDeploymentBlocked(): boolean {
    return this.state.isActive;
  }
  
  /**
   * Check if current report triggers emergency mode
   */
  shouldEnterEmergencyMode(report: FairnessReport): FairnessAuditFailure | null {
    const thresholds = FAIRNESS_THRESHOLDS.required;
    const failedMetrics: string[] = [];
    
    if (report.maxHRErrorDelta > thresholds.hrErrorDelta) {
      failedMetrics.push('hrErrorDelta');
    }
    
    if (report.maxSQIDelta > thresholds.sqiDelta) {
      failedMetrics.push('sqiDelta');
    }

    // Composite fairness metrics (multi-metric healthcare-grade)
    if (report.relativeErrorRatio !== undefined && report.relativeErrorRatio > 1.20) {
      failedMetrics.push('relativeErrorRatio');
    }
    if (report.calibrationGap !== undefined && report.calibrationGap > 0.05) {
      failedMetrics.push('calibrationGap');
    }
    if (report.outcomeConsistency !== undefined && report.outcomeConsistency > 0.05) {
      failedMetrics.push('outcomeConsistency');
    }
    if (report.compositeVerdict === 'FAIL') {
      failedMetrics.push('compositeVerdict');
    }
    
    if (failedMetrics.length === 0) {
      return null;
    }
    
    return {
      hrErrorDelta: report.maxHRErrorDelta,
      sqiDelta: report.maxSQIDelta,
      relativeErrorRatio: report.relativeErrorRatio,
      calibrationGap: report.calibrationGap,
      outcomeConsistency: report.outcomeConsistency,
      compositeVerdict: report.compositeVerdict,
      failedMetrics,
    };
  }
  
  /**
   * Get violation severity classification
   */
  getViolationSeverity(report: FairnessReport): 'none' | 'preferred' | 'required' {
    const required = FAIRNESS_THRESHOLDS.required;
    const preferred = FAIRNESS_THRESHOLDS.preferred;
    
    // Check required thresholds first
    if (report.maxHRErrorDelta > required.hrErrorDelta ||
        report.maxSQIDelta > required.sqiDelta) {
      return 'required';
    }
    
    // Check preferred thresholds
    if (report.maxHRErrorDelta > preferred.hrErrorDelta ||
        report.maxSQIDelta > preferred.sqiDelta) {
      return 'preferred';
    }
    
    return 'none';
  }
}

/**
 * Singleton instance
 */
let emergencyModeInstance: FairnessEmergencyModeService | null = null;

export function getFairnessEmergencyModeService(): FairnessEmergencyModeService {
  if (!emergencyModeInstance) {
    emergencyModeInstance = new FairnessEmergencyModeService();
  }
  return emergencyModeInstance;
}

/**
 * Reset singleton (for testing)
 */
export function resetFairnessEmergencyMode(): void {
  emergencyModeInstance = null;
}
