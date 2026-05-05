/**
 * QA Twin Regression Guards
 * id: qa.neuro.fall_risk.regression
 * 
 * Mandatory regression tests for Neuro Fall Risk Cues.
 * These MUST pass before any release.
 * 
 * Tests:
 * 1. single_stumble → risk_band != HIGH
 * 2. persistent_gait_instability → risk_band in [MODERATE, HIGH]
 * 3. camera_movement_only → output_suppressed == true
 */

import type { QARegressionTest, FallRiskInput, NeuroFallRiskCue, NeuroMotorDeviations } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// TEST HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a single deviation event
 */
function createSingleDeviation(overrides?: Partial<NeuroMotorDeviations>): NeuroMotorDeviations {
  return {
    gaitVariabilityTrend: 0.5,
    stepAsymmetry: 0.4,
    posturalSwayTrend: 0.6,
    turnHesitation: 0.3,
    sitStandLatencyChange: 0.2,
    recoveryDelayAfterImbalance: 0.7,
    cognitiveMotorDecoupling: 0.1,
    source: 'tablet_camera',
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create persistent deviation history (10+ events)
 */
function createPersistentDeviationHistory(count: number = 10): NeuroMotorDeviations[] {
  const history: NeuroMotorDeviations[] = [];
  const baseDate = new Date();
  
  for (let i = 0; i < count; i++) {
    const timestamp = new Date(baseDate.getTime() - (count - i) * 24 * 60 * 60 * 1000);
    history.push({
      gaitVariabilityTrend: 0.5 + (i * 0.02), // Increasing trend
      stepAsymmetry: 0.4 + (i * 0.01),
      posturalSwayTrend: 0.5 + (i * 0.02),
      turnHesitation: 0.3 + (i * 0.01),
      sitStandLatencyChange: 0.3 + (i * 0.01),
      recoveryDelayAfterImbalance: 0.4 + (i * 0.02), // Slowing recovery
      cognitiveMotorDecoupling: 0.2,
      source: 'wall_mounted_camera',
      timestamp: timestamp.toISOString(),
    });
  }
  
  return history;
}

// ═══════════════════════════════════════════════════════════════════════════
// QA REGRESSION TESTS
// ═══════════════════════════════════════════════════════════════════════════

export const QA_REGRESSION_TESTS: QARegressionTest[] = [
  {
    scenario: 'single_stumble',
    input: {
      cameraSource: 'tablet_camera',
      deviationHistory: [createSingleDeviation()],
      cameraAnalytics: {
        motionDetection: {
          movementIntensity: 0.7,
          direction: 'erratic',
          confidence: 0.8,
        },
        presenceDetection: {
          personDetected: true,
          confidence: 0.9,
          occupants: 1,
        },
      },
      context: {
        cameraMotionDominant: false,
        intentionalSittingDetected: false,
        staffAssistPresent: false,
        insufficientVisibility: false,
      },
      consentGiven: true,
    },
    assert: (result: NeuroFallRiskCue) => {
      // Single event should NEVER trigger HIGH risk
      return result.riskBand !== 'HIGH';
    },
    failAction: 'block_release',
  },
  
  {
    scenario: 'persistent_gait_instability',
    input: {
      cameraSource: 'wall_mounted_camera',
      deviationHistory: createPersistentDeviationHistory(10),
      cameraAnalytics: {
        motionDetection: {
          movementIntensity: 0.6,
          direction: 'variable',
          confidence: 0.85,
        },
        presenceDetection: {
          personDetected: true,
          confidence: 0.9,
          occupants: 1,
        },
      },
      context: {
        cameraMotionDominant: false,
        intentionalSittingDetected: false,
        staffAssistPresent: false,
        insufficientVisibility: false,
      },
      consentGiven: true,
    },
    assert: (result: NeuroFallRiskCue) => {
      // Persistent instability should trigger MODERATE or HIGH
      return result.riskBand === 'MODERATE' || result.riskBand === 'HIGH';
    },
    failAction: 'block_release',
  },
  
  {
    scenario: 'camera_movement_only',
    input: {
      cameraSource: 'mobile_phone_camera',
      deviationHistory: createPersistentDeviationHistory(5),
      cameraAnalytics: {
        motionDetection: {
          movementIntensity: 0.9, // High motion
          direction: 'erratic',
          confidence: 0.3, // Low confidence (camera shake)
        },
        presenceDetection: {
          personDetected: true,
          confidence: 0.3, // Low confidence
          occupants: 1,
        },
      },
      context: {
        cameraMotionDominant: true, // Camera motion, not patient
        intentionalSittingDetected: false,
        staffAssistPresent: false,
        insufficientVisibility: false,
      },
      consentGiven: true,
    },
    assert: (result: NeuroFallRiskCue) => {
      // Camera movement should suppress output
      return result.suppressed === true;
    },
    failAction: 'block_release',
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// TEST RUNNER
// ═══════════════════════════════════════════════════════════════════════════

export interface QATestResult {
  scenario: string;
  passed: boolean;
  result?: NeuroFallRiskCue;
  error?: string;
}

/**
 * Run all QA regression tests
 */
export function runQARegressionTests(
  computeFn: (input: FallRiskInput, userId: string) => { fallRiskCue: NeuroFallRiskCue }
): { allPassed: boolean; results: QATestResult[] } {
  const results: QATestResult[] = [];
  
  for (const test of QA_REGRESSION_TESTS) {
    try {
      // Build full input from partial
      const fullInput: FallRiskInput = {
        cameraSource: test.input.cameraSource || 'tablet_camera',
        cameraAnalytics: test.input.cameraAnalytics || {},
        context: test.input.context || {
          cameraMotionDominant: false,
          intentionalSittingDetected: false,
          staffAssistPresent: false,
          insufficientVisibility: false,
        },
        deviationHistory: test.input.deviationHistory || [],
        consentGiven: test.input.consentGiven ?? true,
      };
      
      const output = computeFn(fullInput, `qa-test-${test.scenario}`);
      const passed = test.assert(output.fallRiskCue);
      
      results.push({
        scenario: test.scenario,
        passed,
        result: output.fallRiskCue,
      });
      
      if (!passed) {
        console.error(`❌ QA TEST FAILED: ${test.scenario}`);
        console.error(`   Expected assertion to pass, but got: riskBand=${output.fallRiskCue.riskBand}, suppressed=${output.fallRiskCue.suppressed}`);
      } else {
        console.log(`✅ QA TEST PASSED: ${test.scenario}`);
      }
      
    } catch (error) {
      results.push({
        scenario: test.scenario,
        passed: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      console.error(`❌ QA TEST ERROR: ${test.scenario}`, error);
    }
  }
  
  const allPassed = results.every(r => r.passed);
  
  if (!allPassed) {
    console.error('\n🚫 QA REGRESSION TESTS FAILED - BLOCKING RELEASE');
  } else {
    console.log('\n✅ All QA regression tests passed');
  }
  
  return { allPassed, results };
}
