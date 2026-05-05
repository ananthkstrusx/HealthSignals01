/**
 * SNR Stability Supervisor
 * Prevents SNR decay under stable conditions via autonomous monitoring,
 * drift detection, rollback, and parameter governance.
 * 
 * 4 Layers:
 *   1. Core Supervisor — stable window detection, reference SNR tracking
 *   2. Drift Detection & Rollback — median-based trend analysis, auto-revert
 *   3. Parameter Governance — immutable/semi-adaptive/observational enforcement
 *   4. Validation — acceptance criteria and test checklist
 */

// ─── Layer 3: Parameter Governance ──────────────────────────────────────────

/** Parameters that must NEVER be changed */
export const IMMUTABLE_PARAMETERS = Object.freeze({
  physiologicalFrequencyBands: Object.freeze({ low: 0.7, high: 4.0 }),
  harmonicHandling: Object.freeze({ enabled: true, maxHarmonics: 2, bandwidth: 0.15 }),
  psdMethod: 'welch' as const,
  signalExtractionAlgorithm: 'chrom' as const,
  windowFunction: 'hann' as const,
});

/** Semi-adaptive parameter defaults (may be adjusted one-at-a-time, must be reversible) */
export interface SemiAdaptiveParams {
  temporalSmoothingWindow: number;   // frames
  windowOverlap: number;             // 0-1
  motionGatingThreshold: number;     // motion index threshold
  confidenceDisplaySmoothing: number; // EMA alpha
}

const DEFAULT_SEMI_ADAPTIVE: Readonly<SemiAdaptiveParams> = Object.freeze({
  temporalSmoothingWindow: 150,
  windowOverlap: 0.5,
  motionGatingThreshold: 0.4,
  confidenceDisplaySmoothing: 0.3,
});

/** Observational (read-only) metrics — never written by supervisor */
export interface ObservationalMetrics {
  rawSNR: number;
  rawSignalAmplitude: number;
  frameLevelNoiseEstimate: number;
}

// ─── Layer 1: Core Supervisor ───────────────────────────────────────────────

export interface StableWindowCriteria {
  maxMotionIndex: number;
  maxExposureDrift: number;
  minConsistentFps: number;
  windowDurationMs: number;
}

interface SNRSample {
  snr_db: number;
  timestamp: number;
  isStable: boolean;
}

interface RollbackEvent {
  timestamp: number;
  reason: string;
  paramName: keyof SemiAdaptiveParams;
  revertedFrom: number;
  revertedTo: number;
  snrBefore: number;
  snrAfter: number | null; // null until measured post-rollback
}

const DEFAULT_STABILITY_CRITERIA: StableWindowCriteria = {
  maxMotionIndex: 0.15,
  maxExposureDrift: 0.08,
  minConsistentFps: 25,
  windowDurationMs: 3000,
};

export class SNRStabilitySupervisor {
  // Configuration
  private stabilityCriteria: StableWindowCriteria;
  private driftWindowSize = 7;        // # stable windows to evaluate drift
  private driftThreshold_dB = 1.0;    // max allowed median drop
  private cooldownMs = 30_000;        // 30s cooldown after rollback

  // State
  private stableWindowSNRs: number[] = [];
  private referenceSNR: number | null = null;
  private allSamples: SNRSample[] = [];
  private currentParams: SemiAdaptiveParams;
  private lastKnownGoodParams: SemiAdaptiveParams;
  private pendingChange: { param: keyof SemiAdaptiveParams; oldValue: number } | null = null;
  private cooldownUntil = 0;
  private rollbackLog: RollbackEvent[] = [];
  private isActive = false;

  constructor(criteria?: Partial<StableWindowCriteria>) {
    this.stabilityCriteria = { ...DEFAULT_STABILITY_CRITERIA, ...criteria };
    this.currentParams = { ...DEFAULT_SEMI_ADAPTIVE };
    this.lastKnownGoodParams = { ...DEFAULT_SEMI_ADAPTIVE };
  }

  // ── Lifecycle ──

  start(): void {
    this.isActive = true;
    this.stableWindowSNRs = [];
    this.referenceSNR = null;
    this.allSamples = [];
    this.pendingChange = null;
    this.cooldownUntil = 0;
    console.log('🛡️ SNR Supervisor: Started');
  }

  stop(): void {
    this.isActive = false;
    console.log('🛡️ SNR Supervisor: Stopped');
  }

  // ── Layer 1: Core ──

  /** Determine if current conditions are "stable" */
  isStableWindow(motionIndex: number, exposureDrift: number, fps: number): boolean {
    return (
      motionIndex <= this.stabilityCriteria.maxMotionIndex &&
      exposureDrift <= this.stabilityCriteria.maxExposureDrift &&
      fps >= this.stabilityCriteria.minConsistentFps
    );
  }

  /** Submit an SNR reading with environmental context */
  submitSNR(
    snr_db: number,
    motionIndex: number,
    exposureDrift: number,
    fps: number
  ): SupervisorVerdict {
    if (!this.isActive) {
      return { action: 'pass', reason: 'Supervisor inactive' };
    }

    const now = Date.now();
    const stable = this.isStableWindow(motionIndex, exposureDrift, fps);

    this.allSamples.push({ snr_db, timestamp: now, isStable: stable });
    // Keep last 200 samples
    if (this.allSamples.length > 200) this.allSamples.shift();

    if (!stable) {
      return { action: 'pass', reason: 'Unstable window — ignored for baseline' };
    }

    // Stable window: record SNR
    this.stableWindowSNRs.push(snr_db);
    if (this.stableWindowSNRs.length > 30) this.stableWindowSNRs.shift();

    // Establish reference from first N stable windows
    if (this.referenceSNR === null && this.stableWindowSNRs.length >= 5) {
      this.referenceSNR = median(this.stableWindowSNRs);
      console.log(`🛡️ SNR Supervisor: Reference established at ${this.referenceSNR.toFixed(1)} dB`);
      return { action: 'pass', reason: 'Reference established' };
    }

    if (this.referenceSNR === null) {
      return { action: 'pass', reason: 'Collecting reference samples' };
    }

    // In cooldown?
    if (now < this.cooldownUntil) {
      return { action: 'freeze', reason: `Cooldown active (${Math.ceil((this.cooldownUntil - now) / 1000)}s remaining)` };
    }

    // ── Layer 2: Drift Detection ──
    return this.detectDrift(snr_db, now);
  }

  // ── Layer 2: Drift Detection & Rollback ──

  private detectDrift(currentSNR: number, now: number): SupervisorVerdict {
    if (this.stableWindowSNRs.length < this.driftWindowSize) {
      return { action: 'pass', reason: 'Insufficient stable windows for drift detection' };
    }

    const recentMedian = median(this.stableWindowSNRs.slice(-this.driftWindowSize));
    const drop = (this.referenceSNR ?? 0) - recentMedian;

    // Check for consistent downward trend (not just a single dip)
    const recentHalf = this.stableWindowSNRs.slice(-this.driftWindowSize);
    const firstHalf = recentHalf.slice(0, Math.floor(recentHalf.length / 2));
    const secondHalf = recentHalf.slice(Math.floor(recentHalf.length / 2));
    const firstMedian = median(firstHalf);
    const secondMedian = median(secondHalf);
    const isConsistentDrop = secondMedian < firstMedian - 0.3; // consistent trend, not noise

    if (drop > this.driftThreshold_dB && isConsistentDrop) {
      // DRIFT DETECTED — rollback
      const rollbackResult = this.executeRollback(currentSNR, now, drop);
      return rollbackResult;
    }

    // Check for improvement — update reference upward (monotonic non-decreasing)
    if (recentMedian > (this.referenceSNR ?? 0) + 0.5) {
      this.referenceSNR = recentMedian;
      this.lastKnownGoodParams = { ...this.currentParams };
      console.log(`🛡️ SNR Supervisor: Reference improved to ${this.referenceSNR.toFixed(1)} dB`);
    }

    return { action: 'pass', reason: `Stable (ref=${this.referenceSNR?.toFixed(1)}, current=${currentSNR.toFixed(1)})` };
  }

  private executeRollback(currentSNR: number, now: number, drop: number): SupervisorVerdict {
    if (this.pendingChange) {
      const event: RollbackEvent = {
        timestamp: now,
        reason: `SNR drift ${drop.toFixed(1)} dB > ${this.driftThreshold_dB} dB threshold`,
        paramName: this.pendingChange.param,
        revertedFrom: this.currentParams[this.pendingChange.param],
        revertedTo: this.pendingChange.oldValue,
        snrBefore: currentSNR,
        snrAfter: null,
      };

      // Revert parameter
      (this.currentParams as any)[this.pendingChange.param] = this.pendingChange.oldValue;
      this.pendingChange = null;
      this.rollbackLog.push(event);

      console.warn(`🛡️ SNR Supervisor: ROLLBACK — ${event.paramName} reverted from ${event.revertedFrom} to ${event.revertedTo}. Reason: ${event.reason}`);
    } else {
      // No pending change to revert — restore last known good entirely
      this.currentParams = { ...this.lastKnownGoodParams };
      this.rollbackLog.push({
        timestamp: now,
        reason: `SNR drift ${drop.toFixed(1)} dB — full config restore`,
        paramName: 'temporalSmoothingWindow',
        revertedFrom: 0,
        revertedTo: 0,
        snrBefore: currentSNR,
        snrAfter: null,
      });

      console.warn('🛡️ SNR Supervisor: ROLLBACK — full config restored to last known good');
    }

    // Engage cooldown
    this.cooldownUntil = now + this.cooldownMs;

    // Reset reference to re-establish after cooldown
    this.stableWindowSNRs = [];
    this.referenceSNR = null;

    return {
      action: 'rollback',
      reason: `SNR drift detected (${drop.toFixed(1)} dB). Rolled back and entering ${this.cooldownMs / 1000}s cooldown.`,
      rolledBackParams: { ...this.currentParams },
    };
  }

  // ── Layer 3: Parameter Governance ──

  /** Request a semi-adaptive parameter change. Only one at a time. */
  requestParamChange(param: keyof SemiAdaptiveParams, newValue: number): boolean {
    if (!this.isActive) return false;

    // Block during cooldown
    if (Date.now() < this.cooldownUntil) {
      console.warn(`🛡️ SNR Supervisor: Param change blocked — cooldown active`);
      return false;
    }

    // Block if another change is pending
    if (this.pendingChange !== null) {
      console.warn(`🛡️ SNR Supervisor: Param change blocked — pending change on '${this.pendingChange.param}'`);
      return false;
    }

    // Validate parameter exists in semi-adaptive set
    if (!(param in DEFAULT_SEMI_ADAPTIVE)) {
      console.error(`🛡️ SNR Supervisor: '${param}' is not a semi-adaptive parameter`);
      return false;
    }

    const oldValue = this.currentParams[param];
    this.pendingChange = { param, oldValue };
    (this.currentParams as any)[param] = newValue;

    console.log(`🛡️ SNR Supervisor: Param '${param}' changed ${oldValue} → ${newValue} (monitored)`);
    return true;
  }

  /** Confirm the pending change was beneficial (call after observing stable SNR) */
  confirmParamChange(): void {
    if (this.pendingChange) {
      this.lastKnownGoodParams = { ...this.currentParams };
      console.log(`🛡️ SNR Supervisor: Param '${this.pendingChange.param}' change confirmed`);
      this.pendingChange = null;
    }
  }

  // ── Accessors ──

  getReferenceSNR(): number | null {
    return this.referenceSNR;
  }

  getCurrentParams(): Readonly<SemiAdaptiveParams> {
    return { ...this.currentParams };
  }

  getRollbackLog(): readonly RollbackEvent[] {
    return this.rollbackLog;
  }

  isInCooldown(): boolean {
    return Date.now() < this.cooldownUntil;
  }

  getStatus(): SupervisorStatus {
    return {
      isActive: this.isActive,
      referenceSNR: this.referenceSNR,
      stableWindowCount: this.stableWindowSNRs.length,
      totalSamples: this.allSamples.length,
      inCooldown: this.isInCooldown(),
      cooldownRemainingMs: Math.max(0, this.cooldownUntil - Date.now()),
      pendingChange: this.pendingChange ? { ...this.pendingChange } : null,
      rollbackCount: this.rollbackLog.length,
      currentParams: { ...this.currentParams },
    };
  }
}

// ─── Layer 4: Validation Suite ──────────────────────────────────────────────

export interface ValidationResult {
  passed: boolean;
  testName: string;
  details: string;
  measured?: number;
  threshold?: number;
}

/**
 * Run validation checks against a sequence of SNR readings under stable conditions.
 * @param stableSNRs Array of SNR values (dB) collected under fixed lighting, stationary subject, constant fps
 * @param durationSeconds Duration of the test in seconds
 */
export function validateSNRStability(stableSNRs: number[], durationSeconds: number): ValidationResult[] {
  const results: ValidationResult[] = [];

  if (stableSNRs.length < 10) {
    results.push({
      passed: false,
      testName: 'Sufficient samples',
      details: `Only ${stableSNRs.length} samples, need at least 10`,
    });
    return results;
  }

  const med = median(stableSNRs);
  const meanSNR = stableSNRs.reduce((a, b) => a + b, 0) / stableSNRs.length;

  // Test 1: Mean SNR stable within ±1 dB
  const maxDeviation = Math.max(...stableSNRs.map(s => Math.abs(s - meanSNR)));
  results.push({
    passed: maxDeviation <= 1.0,
    testName: 'Mean SNR stability (±1 dB)',
    details: `Max deviation: ${maxDeviation.toFixed(2)} dB`,
    measured: maxDeviation,
    threshold: 1.0,
  });

  // Test 2: No sustained downward trend
  const halfIdx = Math.floor(stableSNRs.length / 2);
  const firstHalfMedian = median(stableSNRs.slice(0, halfIdx));
  const secondHalfMedian = median(stableSNRs.slice(halfIdx));
  const trendDrop = firstHalfMedian - secondHalfMedian;
  results.push({
    passed: trendDrop <= 0.5,
    testName: 'No sustained downward trend',
    details: `First half median: ${firstHalfMedian.toFixed(2)}, second half: ${secondHalfMedian.toFixed(2)}, drop: ${trendDrop.toFixed(2)} dB`,
    measured: trendDrop,
    threshold: 0.5,
  });

  // Test 3: Median SNR must not decay over extended period
  if (stableSNRs.length >= 20) {
    const earlyMedian = median(stableSNRs.slice(0, 10));
    const lateMedian = median(stableSNRs.slice(-10));
    const decay = earlyMedian - lateMedian;
    results.push({
      passed: decay <= 1.0,
      testName: 'Median SNR non-decay',
      details: `Early median: ${earlyMedian.toFixed(2)}, late: ${lateMedian.toFixed(2)}, decay: ${decay.toFixed(2)} dB`,
      measured: decay,
      threshold: 1.0,
    });
  }

  // Test 4: Stepwise improvement or flat (never degradation)
  let degradationWindows = 0;
  const windowSize = 5;
  for (let i = windowSize; i < stableSNRs.length; i += windowSize) {
    const prevWindow = median(stableSNRs.slice(i - windowSize, i));
    const currWindow = median(stableSNRs.slice(i, Math.min(i + windowSize, stableSNRs.length)));
    if (currWindow < prevWindow - 0.5) {
      degradationWindows++;
    }
  }
  results.push({
    passed: degradationWindows === 0,
    testName: 'Stepwise non-degradation',
    details: `${degradationWindows} windows showed degradation (>0.5 dB drop)`,
    measured: degradationWindows,
    threshold: 0,
  });

  return results;
}

/**
 * Get the full validation checklist for documentation/audit
 */
export function getValidationChecklist(): string[] {
  return [
    '1. Fixed lighting: Mean SNR stable within ±1 dB over 60s',
    '2. No sustained downward SNR trend allowed',
    '3. Median SNR must not decay between early and late windows',
    '4. Parameter rollback must restore SNR to previous baseline',
    '5. System shows stepwise improvement or flat, never degradation',
    '6. Transient dips do NOT trigger rollback (median-based detection)',
    '7. True drift over 5+ stable windows ALWAYS triggers rollback',
    '8. Cooldown period (30s) enforced after every rollback',
    '9. Only one semi-adaptive parameter changed at a time',
    '10. Immutable parameters (freq bands, PSD, harmonics) never modified',
  ];
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface SupervisorVerdict {
  action: 'pass' | 'freeze' | 'rollback';
  reason: string;
  rolledBackParams?: SemiAdaptiveParams;
}

export interface SupervisorStatus {
  isActive: boolean;
  referenceSNR: number | null;
  stableWindowCount: number;
  totalSamples: number;
  inCooldown: boolean;
  cooldownRemainingMs: number;
  pendingChange: { param: keyof SemiAdaptiveParams; oldValue: number } | null;
  rollbackCount: number;
  currentParams: SemiAdaptiveParams;
}

// ─── Utilities ──────────────────────────────────────────────────────────────

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
