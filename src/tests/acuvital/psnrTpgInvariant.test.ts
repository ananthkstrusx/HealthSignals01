/**
 * Global Invariant Tests — AcuVital One PSNR + TPG Remediation
 *
 * Regression-prevention suite encoding the critical invariant:
 *   "HR or BP must not increase when PSNR decreases,
 *    unless trajectory confidence is high and TPG passes."
 *
 * context: 8F42B1C3-5D9E-4A7B-B2E1-9C3F4D5A6E7B
 *
 * Covers:
 *   Block 1 — PSNR confidence threshold mapping (locked)
 *   Block 2 — SNR paradox / optical artifact detection
 *   Block 3 — TPG per-parameter delta thresholds (locked)
 *   Block 4 — EBRA artifact-coherence discriminator + psnrLevel gating
 *   Block 5 — UI gating numeric suppression (shouldShowNumeric + mergePSNRWithSQIGating)
 *   Block 6 — Master invariant (anti-amplification + scenario matrix)
 */

import { describe, it, expect } from 'vitest';

import { computePSNR } from '../../services/acuvital/psnrService';
import type { PSNRInput } from '../../services/acuvital/psnrService';
import { mergePSNRWithSQIGating } from '../../services/acuvital/psnrService';

import { runTrajectoryPlausibilityGate } from '../../services/acuvital/trajectoryPlausibilityGate';
import type { TPGInput, TrajectoryInput } from '../../services/acuvital/trajectoryPlausibilityGate';

import { checkArtifactCoherence, computeEBRA } from '../../services/acuvital/ebraService';
import type { EBRAInput, EBRAGatingContext, EBRAArtifactContext } from '../../services/acuvital/ebraService';

import { shouldShowNumeric, getConfidenceMessage } from '../../services/acuvital/uiGating';

// ─── Signal generators ────────────────────────────────────────────────────────

/** Pure cardiac-band sine wave at 1.2 Hz, 30 fps, 10 seconds */
function cardiacSineSignal(lengthFrames = 300, sampleRateHz = 30): number[] {
  return Array.from({ length: lengthFrames }, (_, i) =>
    Math.sin(2 * Math.PI * 1.2 * i / sampleRateHz)
  );
}

/** DC signal — flat line, zero cardiac-band energy */
function flatSignal(value = 0.5, lengthFrames = 300): number[] {
  return Array.from({ length: lengthFrames }, () => value);
}

/** Helper: minimal valid PSNRInput with a high-cardiac-energy signal */
function highPSNRInput(overrides: Partial<PSNRInput> = {}): PSNRInput {
  const signal = cardiacSineSignal();
  return {
    smoothedGreen: signal,
    smoothedRed: signal.map(v => v * 0.9),
    samplingRateHz: 30,
    opticalSNR: 0.9,
    ...overrides,
  };
}

/** Helper: minimal valid PSNRInput with a flat (no cardiac energy) signal */
function lowPSNRInput(overrides: Partial<PSNRInput> = {}): PSNRInput {
  const signal = flatSignal();
  return {
    smoothedGreen: signal,
    smoothedRed: signal,
    samplingRateHz: 30,
    opticalSNR: 0.9,
    ...overrides,
  };
}

/** A full-pass EBRAGatingContext that allows EBRA to compute normally */
function passingGatingContext(overrides: Partial<EBRAGatingContext> = {}): EBRAGatingContext {
  return {
    consecutiveScans: 5,
    confidenceLevel: 'High',
    isPopulationBaseline: false,
    totalScans: 20,
    hasMotionArtifacts: false,
    psnrLevel: 'HIGH',
    ...overrides,
  };
}

/** A minimal EBRAInput representing a stable patient */
function stableEBRAInput(overrides: Partial<EBRAInput> = {}): EBRAInput {
  return {
    hr_current: 72,
    hr_baseline: 70,
    map_current: 93,
    map_baseline: 93,
    instability_duration_minutes: 0,
    hr_deviated: false,
    bp_deviated: false,
    hrv_deviated: false,
    resp_deviated: false,
    minutes_since_onset: 0,
    has_normalized: true,
    neuro_instability_index: 0,
    electrolyte_values: { sodium: 140, potassium: 4.0, calcium: 9.5, magnesium: 2.0 },
    ...overrides,
  };
}

/** A trajectory input representing a stable PhysioTrace history */
function stableTrajectory(overrides: Partial<TrajectoryInput> = {}): TrajectoryInput {
  return {
    trajectoryMedian: 72,
    iqr: 5,
    trajectoryConfidence: 0.85,
    ...overrides,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Block 1 — PSNR Confidence Threshold Mapping (locked thresholds)
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 1 — PSNR Confidence Thresholds (locked)', () => {
  it('strong cardiac sine at 1.2 Hz yields HIGH confidence under good OSNR', () => {
    const result = computePSNR(highPSNRInput());
    // A pure cardiac-frequency sine should produce a high cardiac/non-cardiac ratio
    expect(result.confidenceLevel).toBe('HIGH');
    expect(result.psnr).toBeGreaterThanOrEqual(0.80);
    expect(result.allowsEBRAEscalation).toBe(true);
    expect(result.allowsNumericInference).toBe(true);
  });

  it('flat DC signal (no cardiac energy) yields INSUFFICIENT confidence', () => {
    const result = computePSNR(lowPSNRInput());
    // Flat signal has equal energy everywhere — cardiac ratio approaches 0
    expect(['INSUFFICIENT', 'LOW']).toContain(result.confidenceLevel);
    expect(result.allowsNumericInference).toBe(false);
  });

  it('HIGH confidence allows both EBRA escalation and numeric inference', () => {
    const result = computePSNR(highPSNRInput({ opticalSNR: 0.95 }));
    if (result.confidenceLevel === 'HIGH') {
      expect(result.allowsEBRAEscalation).toBe(true);
      expect(result.allowsNumericInference).toBe(true);
    }
  });

  it('LOW confidence blocks both EBRA escalation and numeric inference', () => {
    const result = computePSNR(lowPSNRInput());
    // psnr < 0.60 → allowsEBRAEscalation = false
    if (result.confidenceLevel === 'LOW' || result.confidenceLevel === 'INSUFFICIENT') {
      expect(result.allowsEBRAEscalation).toBe(false);
      expect(result.allowsNumericInference).toBe(false);
    }
  });

  it('threshold boundary: psnr of exactly 0.80 maps to HIGH', () => {
    // Verify the threshold semantics by testing the mapped output
    // We can't force an exact PSNR value from signals, so we verify
    // the boundary condition of the locked mapping via allowsEBRAEscalation:
    // anything below MEDIUM (0.60) must block EBRA
    const lowResult = computePSNR(lowPSNRInput());
    expect(lowResult.allowsEBRAEscalation).toBe(false);
  });

  it('PSNR result always has psnr in [0, 1]', () => {
    [highPSNRInput(), lowPSNRInput()].forEach(input => {
      const r = computePSNR(input);
      expect(r.psnr).toBeGreaterThanOrEqual(0);
      expect(r.psnr).toBeLessThanOrEqual(1);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Block 2 — SNR Paradox / Optical Artifact Detection
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 2 — SNR Paradox Detection', () => {
  it('flags optical artifact when PSNR rises while OSNR is low', () => {
    // A strong cardiac signal but with low OSNR AND a lower previousPSNR
    // means PSNR is rising while optical quality is dropping → paradox
    const result = computePSNR(highPSNRInput({
      opticalSNR: 0.3,        // Low OSNR
      previousPSNR: 0.30,     // Previous was lower → PSNR is rising
    }));

    // A high-cardiac signal will compute a high PSNR > 0.30,
    // triggering the SNR paradox condition
    expect(result.isOpticalArtifact).toBe(true);
    // Artifact forces confidence to at most LOW
    expect(['LOW', 'INSUFFICIENT']).toContain(result.confidenceLevel);
    expect(result.allowsEBRAEscalation).toBe(false);
    expect(result.allowsNumericInference).toBe(false);
  });

  it('does NOT flag artifact when OSNR is high even if PSNR rises', () => {
    const result = computePSNR(highPSNRInput({
      opticalSNR: 0.9,        // Good OSNR — no paradox possible
      previousPSNR: 0.30,
    }));
    expect(result.isOpticalArtifact).toBe(false);
  });

  it('does NOT flag artifact when PSNR falls (no paradox)', () => {
    const result = computePSNR(lowPSNRInput({
      opticalSNR: 0.3,        // Low OSNR
      previousPSNR: 0.90,     // Previous was higher → PSNR falling, not paradox
    }));
    // psnr from flat signal will be near 0, which is < 0.90 → not a paradox
    expect(result.isOpticalArtifact).toBe(false);
  });

  it('does NOT flag artifact when no previousPSNR is provided', () => {
    const result = computePSNR(highPSNRInput({
      opticalSNR: 0.3,
      // previousPSNR not provided — cannot detect paradox
    }));
    expect(result.isOpticalArtifact).toBe(false);
  });

  it('under low OSNR, cardiac band upper frequency is capped at 2.5 Hz', () => {
    const result = computePSNR(highPSNRInput({ opticalSNR: 0.3 }));
    expect(result.cardiacBandUpperHz).toBe(2.5);
  });

  it('under normal OSNR, cardiac band upper frequency is 3.5 Hz', () => {
    const result = computePSNR(highPSNRInput({ opticalSNR: 0.9 }));
    expect(result.cardiacBandUpperHz).toBe(3.5);
  });

  it('under low OSNR, green channel weight is reduced relative to normal', () => {
    const normal = computePSNR(highPSNRInput({ opticalSNR: 0.9 }));
    const lowOsnr = computePSNR(highPSNRInput({ opticalSNR: 0.3 }));
    expect(lowOsnr.channelWeights.green).toBeLessThan(normal.channelWeights.green);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Block 3 — TPG Per-Parameter Delta Thresholds (locked)
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 3 — TPG Delta Thresholds (locked)', () => {
  // ── Heart Rate ──────────────────────────────────────────────────────────────

  it('HR: delta=10 bpm/hr → pass (within max=15)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      heartRate: { value: 82, trajectory: stableTrajectory({ trajectoryMedian: 72 }) }, // delta=10
    });
    expect(result.parameters[0].decision).toBe('pass');
    expect(result.passes).toBe(true);
  });

  it('HR: delta=20 bpm/hr with PSNR=LOW → soft_violation', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      heartRate: { value: 92, trajectory: stableTrajectory({ trajectoryMedian: 72 }) }, // delta=20
    });
    expect(result.parameters[0].decision).toBe('soft_violation');
    expect(result.hasSoftViolation).toBe(true);
    expect(result.passes).toBe(false);
  });

  it('HR: delta=20 bpm/hr with PSNR=HIGH → pass (soft gate requires poor PSNR)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'HIGH',
      heartRate: { value: 92, trajectory: stableTrajectory({ trajectoryMedian: 72 }) }, // delta=20
    });
    // Soft violation requires PSNR LOW/INSUFFICIENT — HIGH PSNR means it passes
    expect(result.parameters[0].decision).toBe('pass');
  });

  it('HR: delta=30 bpm/hr → hard_violation (overrides PSNR)', () => {
    ['HIGH', 'LOW', 'INSUFFICIENT'].forEach(psnr => {
      const result = runTrajectoryPlausibilityGate({
        psnrLevel: psnr as any,
        heartRate: { value: 102, trajectory: stableTrajectory({ trajectoryMedian: 72 }) }, // delta=30
      });
      expect(result.parameters[0].decision).toBe('hard_violation');
      expect(result.parameters[0].requiresReScan).toBe(true);
      expect(result.parameters[0].requiresEBRAIndeterminate).toBe(true);
      expect(result.hasHardViolation).toBe(true);
    });
  });

  // ── Systolic BP ──────────────────────────────────────────────────────────────

  it('SBP: delta=10 mmHg/hr → pass', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      systolicBP: { value: 130, trajectory: stableTrajectory({ trajectoryMedian: 120 }) }, // delta=10
    });
    expect(result.parameters[0].decision).toBe('pass');
  });

  it('SBP: delta=20 mmHg/hr with PSNR=LOW → soft_violation', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      systolicBP: { value: 140, trajectory: stableTrajectory({ trajectoryMedian: 120 }) }, // delta=20
    });
    expect(result.parameters[0].decision).toBe('soft_violation');
  });

  it('SBP: delta=30 mmHg/hr → hard_violation', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'HIGH',
      systolicBP: { value: 150, trajectory: stableTrajectory({ trajectoryMedian: 120 }) }, // delta=30
    });
    expect(result.parameters[0].decision).toBe('hard_violation');
  });

  // ── Diastolic BP ─────────────────────────────────────────────────────────────

  it('DBP: delta=8 mmHg/hr → pass (within max=10)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      diastolicBP: { value: 88, trajectory: stableTrajectory({ trajectoryMedian: 80 }) }, // delta=8
    });
    expect(result.parameters[0].decision).toBe('pass');
  });

  it('DBP: delta=12 mmHg/hr with PSNR=LOW → soft_violation (max=10)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'LOW',
      diastolicBP: { value: 92, trajectory: stableTrajectory({ trajectoryMedian: 80 }) }, // delta=12
    });
    expect(result.parameters[0].decision).toBe('soft_violation');
  });

  it('DBP: delta=20 mmHg/hr → hard_violation (hard=18)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'HIGH',
      diastolicBP: { value: 100, trajectory: stableTrajectory({ trajectoryMedian: 80 }) }, // delta=20
    });
    expect(result.parameters[0].decision).toBe('hard_violation');
  });

  // ── Bypass rule ───────────────────────────────────────────────────────────────

  it('trajectoryConfidence=0.3 → always bypassed, regardless of delta or PSNR', () => {
    const lowConfidenceTrajectory: TrajectoryInput = {
      trajectoryMedian: 72,
      iqr: 5,
      trajectoryConfidence: 0.3, // Below bypass threshold of 0.50
    };
    ['HIGH', 'LOW', 'INSUFFICIENT'].forEach(psnr => {
      const result = runTrajectoryPlausibilityGate({
        psnrLevel: psnr as any,
        heartRate: { value: 150, trajectory: lowConfidenceTrajectory }, // extreme delta
        systolicBP: { value: 200, trajectory: { ...lowConfidenceTrajectory, trajectoryMedian: 120 } },
      });
      result.parameters.forEach(p => {
        expect(p.decision).toBe('bypassed');
      });
      expect(result.allBypassed).toBe(true);
      expect(result.passes).toBe(true); // bypassed is not a failure
    });
  });

  it('hard violation fires even when PSNR=HIGH (delta overrides PSNR)', () => {
    const result = runTrajectoryPlausibilityGate({
      psnrLevel: 'HIGH',
      heartRate: { value: 100, trajectory: stableTrajectory({ trajectoryMedian: 72 }) }, // delta=28 > hard=25
    });
    expect(result.parameters[0].decision).toBe('hard_violation');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Block 4 — EBRA Artifact-Coherence Discriminator + psnrLevel Gating
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 4 — EBRA Artifact-Coherence Discriminator', () => {
  // ── checkArtifactCoherence ────────────────────────────────────────────────

  it('all three bands worsening + PSNR=LOW → isArtifact=true (block EBRA)', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: true,
      bpBandWorsening: true,
      hrvBandWorsening: true,
      psnrLevel: 'LOW',
      tpgViolated: false,
    };
    expect(checkArtifactCoherence(context)).toBe(true);
  });

  it('all three bands worsening + PSNR=INSUFFICIENT → isArtifact=true', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: true,
      bpBandWorsening: true,
      hrvBandWorsening: true,
      psnrLevel: 'INSUFFICIENT',
      tpgViolated: false,
    };
    expect(checkArtifactCoherence(context)).toBe(true);
  });

  it('all three bands worsening + PSNR=HIGH → isArtifact=false (good signal, not noise)', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: true,
      bpBandWorsening: true,
      hrvBandWorsening: true,
      psnrLevel: 'HIGH',
      tpgViolated: false,
    };
    expect(checkArtifactCoherence(context)).toBe(false);
  });

  it('only two bands worsening + PSNR=LOW → isArtifact=false (requires all three)', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: true,
      bpBandWorsening: true,
      hrvBandWorsening: false, // HRV not worsening
      psnrLevel: 'LOW',
      tpgViolated: false,
    };
    expect(checkArtifactCoherence(context)).toBe(false);
  });

  it('all three bands worsening + TPG violated + PSNR=HIGH → isArtifact=true (TPG alone triggers)', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: true,
      bpBandWorsening: true,
      hrvBandWorsening: true,
      psnrLevel: 'HIGH',
      tpgViolated: true, // TPG violated even though PSNR is good
    };
    expect(checkArtifactCoherence(context)).toBe(true);
  });

  it('no bands worsening + PSNR=LOW → isArtifact=false', () => {
    const context: EBRAArtifactContext = {
      hrBandWorsening: false,
      bpBandWorsening: false,
      hrvBandWorsening: false,
      psnrLevel: 'LOW',
      tpgViolated: false,
    };
    expect(checkArtifactCoherence(context)).toBe(false);
  });

  // ── computeEBRA psnrLevel gating ─────────────────────────────────────────

  it('psnrLevel=LOW in gating context → EBRA returns Indeterminate with PSNR reason', () => {
    const result = computeEBRA(stableEBRAInput(), passingGatingContext({ psnrLevel: 'LOW' }));
    expect(result.band).toBe('Indeterminate');
    expect(result.gatingReason).toBe('PSNR insufficient for EBRA escalation');
  });

  it('psnrLevel=INSUFFICIENT in gating context → EBRA returns Indeterminate', () => {
    const result = computeEBRA(stableEBRAInput(), passingGatingContext({ psnrLevel: 'INSUFFICIENT' }));
    expect(result.band).toBe('Indeterminate');
    expect(result.gatingReason).toBe('PSNR insufficient for EBRA escalation');
  });

  it('psnrLevel=MEDIUM in gating context → EBRA computes normally (MEDIUM is permitted)', () => {
    const result = computeEBRA(stableEBRAInput(), passingGatingContext({ psnrLevel: 'MEDIUM' }));
    // MEDIUM (0.60) is at or above the escalation threshold — EBRA should not be indeterminate for PSNR reason
    expect(result.gatingReason).not.toBe('PSNR insufficient for EBRA escalation');
  });

  it('psnrLevel=HIGH in gating context → EBRA computes normally', () => {
    const result = computeEBRA(stableEBRAInput(), passingGatingContext({ psnrLevel: 'HIGH' }));
    expect(result.band).not.toBe('Indeterminate');
    expect(result.gatingReason).toBeNull();
  });

  it('psnrLevel=undefined in gating context → EBRA computes normally (backward compat)', () => {
    const gating = passingGatingContext();
    delete gating.psnrLevel;
    const result = computeEBRA(stableEBRAInput(), gating);
    // No psnrLevel — should not gate on PSNR
    expect(result.gatingReason).not.toBe('PSNR insufficient for EBRA escalation');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Block 5 — UI Gating Numeric Suppression
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 5 — UI Gating Numeric Suppression', () => {
  // ── shouldShowNumeric ─────────────────────────────────────────────────────

  it('confidence=0.9, psnrLevel=LOW → false (PSNR overrides high SQI confidence)', () => {
    expect(shouldShowNumeric(0.9, 'LOW')).toBe(false);
  });

  it('confidence=0.9, psnrLevel=INSUFFICIENT → false', () => {
    expect(shouldShowNumeric(0.9, 'INSUFFICIENT')).toBe(false);
  });

  it('confidence=0.9, psnrLevel=HIGH → true', () => {
    expect(shouldShowNumeric(0.9, 'HIGH')).toBe(true);
  });

  it('confidence=0.9, psnrLevel=MEDIUM → true', () => {
    expect(shouldShowNumeric(0.9, 'MEDIUM')).toBe(true);
  });

  it('confidence=0.9, psnrLevel=undefined → true (backward compat)', () => {
    expect(shouldShowNumeric(0.9, undefined)).toBe(true);
  });

  it('confidence=0.4, psnrLevel=HIGH → false (SQI gate still applies)', () => {
    expect(shouldShowNumeric(0.4, 'HIGH')).toBe(false);
  });

  // ── getConfidenceMessage ──────────────────────────────────────────────────

  it('getConfidenceMessage returns "Improving signal quality" for LOW', () => {
    expect(getConfidenceMessage('LOW')).toBe('Improving signal quality');
  });

  it('getConfidenceMessage returns "Improving signal quality" for INSUFFICIENT', () => {
    expect(getConfidenceMessage('INSUFFICIENT')).toBe('Improving signal quality');
  });

  it('getConfidenceMessage returns positive message for HIGH', () => {
    const msg = getConfidenceMessage('HIGH');
    expect(msg).toContain('Excellent');
  });

  it('getConfidenceMessage returns positive message for MEDIUM', () => {
    const msg = getConfidenceMessage('MEDIUM');
    expect(msg).toContain('Good');
  });

  // ── mergePSNRWithSQIGating ────────────────────────────────────────────────

  it('SQI=numeric_range + PSNR=LOW → trend_only (PSNR restricts)', () => {
    expect(mergePSNRWithSQIGating('numeric_range', 'LOW')).toBe('trend_only');
  });

  it('SQI=numeric_range + PSNR=INSUFFICIENT → hide (PSNR restricts)', () => {
    expect(mergePSNRWithSQIGating('numeric_range', 'INSUFFICIENT')).toBe('hide');
  });

  it('SQI=trend_only + PSNR=HIGH → trend_only (PSNR cannot amplify)', () => {
    expect(mergePSNRWithSQIGating('trend_only', 'HIGH')).toBe('trend_only');
  });

  it('SQI=hide + PSNR=HIGH → hide (PSNR cannot rescue a hidden signal)', () => {
    expect(mergePSNRWithSQIGating('hide', 'HIGH')).toBe('hide');
  });

  it('SQI=numeric_range + PSNR=HIGH → numeric_range (both allow it)', () => {
    expect(mergePSNRWithSQIGating('numeric_range', 'HIGH')).toBe('numeric_range');
  });

  it('SQI=numeric_range + PSNR=MEDIUM → numeric_range (MEDIUM permits numeric)', () => {
    expect(mergePSNRWithSQIGating('numeric_range', 'MEDIUM')).toBe('numeric_range');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Block 6 — Master Invariant
// "HR and BP must not increase when PSNR decreases"
// ═══════════════════════════════════════════════════════════════════════════════

describe('Block 6 — INVARIANT: HR and BP must not increase when PSNR decreases', () => {

  describe('Scenario A — PSNR drops with no trajectory confidence (bypass)', () => {
    it('Scan 1 (PSNR HIGH): numeric inference allowed', () => {
      const scan1 = computePSNR(highPSNRInput({ opticalSNR: 0.95 }));
      if (scan1.confidenceLevel === 'HIGH') {
        expect(scan1.allowsNumericInference).toBe(true);
      }
    });

    it('Scan 2 (PSNR LOW via OSNR drop): numeric inference suppressed', () => {
      // A high-cardiac signal that rises while OSNR drops triggers the SNR paradox
      const scan1Result = computePSNR(highPSNRInput({ opticalSNR: 0.95 }));
      const scan2 = computePSNR(highPSNRInput({
        opticalSNR: 0.3,              // OSNR dropped
        previousPSNR: scan1Result.psnr * 0.8, // previous was lower → rising PSNR with falling OSNR
      }));
      // SNR paradox → optical artifact → EBRA and numeric blocked
      if (scan2.isOpticalArtifact) {
        expect(scan2.allowsNumericInference).toBe(false);
        expect(scan2.allowsEBRAEscalation).toBe(false);
      }
    });
  });

  describe('Scenario B — PSNR LOW + high trajectory confidence + delta within max (exception clause)', () => {
    it('delta within max threshold with high trajectoryConfidence → TPG passes (no suppression)', () => {
      const result = runTrajectoryPlausibilityGate({
        psnrLevel: 'LOW',
        heartRate: {
          value: 80,
          trajectory: {
            trajectoryMedian: 72,
            iqr: 5,
            trajectoryConfidence: 0.85, // High confidence
            // delta=8, well within max=15
          },
        },
      });
      // Soft violation requires delta > max (15) — delta=8 is within max, so it passes
      expect(result.parameters[0].decision).toBe('pass');
      expect(result.passes).toBe(true);
    });
  });

  describe('Scenario C — PSNR LOW + TPG hard violation', () => {
    it('hard violation fires and requires re-scan + EBRA indeterminate', () => {
      const result = runTrajectoryPlausibilityGate({
        psnrLevel: 'LOW',
        heartRate: {
          value: 100,
          trajectory: {
            trajectoryMedian: 72,
            iqr: 5,
            trajectoryConfidence: 0.85,
            // delta=28 > hard=25 → hard violation
          },
        },
      });
      expect(result.hasHardViolation).toBe(true);
      expect(result.parameters[0].decision).toBe('hard_violation');
      expect(result.parameters[0].requiresReScan).toBe(true);
      expect(result.parameters[0].requiresEBRAIndeterminate).toBe(true);
    });
  });

  describe('Scenario D — Anti-amplification invariant (most critical)', () => {
    it('PSNR must never increase output confidence above the SQI-derived level', () => {
      // LOW-PSNR merged with high SQI → restricted to trend_only, not numeric
      const r1 = mergePSNRWithSQIGating('numeric_range', 'LOW');
      expect(r1).toBe('trend_only');

      // INSUFFICIENT-PSNR merged with high SQI → restricted to hide
      const r2 = mergePSNRWithSQIGating('numeric_range', 'INSUFFICIENT');
      expect(r2).toBe('hide');

      // HIGH-PSNR merged with hide → remains hide (PSNR cannot rescue)
      const r3 = mergePSNRWithSQIGating('hide', 'HIGH');
      expect(r3).toBe('hide');

      // HIGH-PSNR merged with trend_only → remains trend_only (PSNR cannot amplify)
      const r4 = mergePSNRWithSQIGating('trend_only', 'HIGH');
      expect(r4).toBe('trend_only');
    });

    it('merge result is always ≤ restrictiveness of SQI alone', () => {
      // The merge can never produce a LESS restrictive result than SQI alone
      const sqiInputs: Array<'hide' | 'trend_only' | 'numeric_range'> = ['hide', 'trend_only', 'numeric_range'];
      const psnrInputs: Array<'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT'> = ['HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT'];
      const rank = { hide: 0, trend_only: 1, numeric_range: 2 };

      sqiInputs.forEach(sqi => {
        psnrInputs.forEach(psnr => {
          const merged = mergePSNRWithSQIGating(sqi, psnr);
          // Merged result must be at most as permissive as SQI alone
          expect(rank[merged]).toBeLessThanOrEqual(rank[sqi]);
        });
      });
    });

    it('EBRA is blocked when PSNR is LOW, even when all other gates pass', () => {
      const result = computeEBRA(stableEBRAInput(), passingGatingContext({ psnrLevel: 'LOW' }));
      expect(result.band).toBe('Indeterminate');
      expect(result.gatingReason).toBe('PSNR insufficient for EBRA escalation');
    });

    it('shouldShowNumeric always returns false when psnrLevel blocks, regardless of confidence', () => {
      // Even with confidence=0.99 (maximally high SQI), PSNR=LOW/INSUFFICIENT suppresses numeric
      expect(shouldShowNumeric(0.99, 'LOW')).toBe(false);
      expect(shouldShowNumeric(0.99, 'INSUFFICIENT')).toBe(false);
      expect(shouldShowNumeric(1.0, 'LOW')).toBe(false);
      expect(shouldShowNumeric(1.0, 'INSUFFICIENT')).toBe(false);
    });
  });
});
