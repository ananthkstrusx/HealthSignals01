/**
 * AcuVital One - Hemodynamics State Detection Service
 * 
 * 🔒 AUTHORITATIVE 6-STEP DECISION ENGINE
 * 
 * You are the authoritative blood pressure and heart rate decision engine.
 * You MUST implement the following logic exactly.
 * You are NOT allowed to skip steps, reorder steps, or infer intent.
 * Your priority is physiological safety, not raw signal trust.
 * 
 * GOVERNING PRINCIPLE:
 * High SQI means clean signal, NOT guaranteed physiological truth.
 * Physiological sanity and persistence ALWAYS override single-scan extremity.
 */

import type { 
  HemodynamicState, 
  LowConfidenceSubtype,
  HemodynamicStateFlags, 
  HRStabilityCriteria,
  StateDetectionResult,
  ScanHistoryEntry,
  AnchorWeightAdjustment,
  ExtremeDeviationResult,
} from '@/types/hemodynamicsTypes';
import { 
  HEMODYNAMICS_THRESHOLDS, 
  STATE_ANCHOR_WEIGHTS,
  STATE_ANCHOR_CONFIGS,
} from '@/types/hemodynamicsTypes';

export class HemodynamicsStateService {
  private scanHistory: ScanHistoryEntry[] = [];
  private readonly MAX_HISTORY = 10;
  
  /**
   * 🔒 AUTHORITATIVE 6-STEP CLASSIFICATION
   * MUST be called for every scan - steps MUST NOT be reordered or skipped
   */
  classifyState(
    currentHR: number,
    currentSBP: number,
    currentDBP: number,
    sqiScore: number,
    sysAnchor?: number,
    diaAnchor?: number,
    hrAnchor?: number // NEW: HR anchor for URG
  ): StateDetectionResult {
    // Add to history FIRST
    this.addToHistory({ 
      hr: currentHR, 
      sbp: currentSBP, 
      dbp: currentDBP, 
      sqi: sqiScore,
      timestamp: new Date(),
      isExtremeDeviation: false, // Will be updated by EDG
    });
    
    // Calculate HR stability (needed for multiple steps)
    const hrStability = this.calculateHRStability();
    
    // Calculate BP deviations
    const deltaSBP = sysAnchor ? Math.abs(currentSBP - sysAnchor) : 0;
    const deltaDBP = diaAnchor ? Math.abs(currentDBP - diaAnchor) : 0;
    const bpDeviation = { systolic: deltaSBP, diastolic: deltaDBP };
    
    // ─────────────────────────────────────────────────────
    // 🚨 STEP 0: USER REALITY GUARD (URG) — HOT FIX
    // Catches impossible values BEFORE any other processing
    // A single scan is NEVER allowed to declare a crisis
    // ─────────────────────────────────────────────────────
    const urgResult = this.checkUserRealityGuard(
      currentHR, currentSBP, currentDBP, sysAnchor, diaAnchor, hrAnchor
    );
    
    if (urgResult.triggered && !urgResult.isPersistent) {
      console.log('🚨 STEP 0 URG: Unrealistic values detected, forcing LOW_CONFIDENCE_REALITY');
      console.log('🚨 URG Details:', urgResult.reasoning);
      
      const extremeDeviation = this.createEmptyExtremeDeviation(deltaSBP, deltaDBP, sqiScore);
      
      return this.buildResult({
        state: 'LOW_CONFIDENCE',
        subtype: 'RealityGuard',
        flags: this.buildFlags(hrStability, bpDeviation),
        hrStability,
        bpDeviation,
        extremeDeviation,
        sqiScore,
        confidence: 0.35,
        reasoning: urgResult.reasoning,
        anchorWeight: HEMODYNAMICS_THRESHOLDS.URG_ANCHOR_WEIGHT,
        anchorUpdateRate: 0,
        smoothing: 'high',
        rawBpMustNotDisplay: true,
        interpretation: 'Values outside expected range. Using calibrated baseline.',
      });
    }
    
    // ─────────────────────────────────────────────────────
    // ⚡ SPIKE CHECK: Single-scan teleport detection — HOT FIX
    // If current deviation > 25% and previous < 10%, treat as artifact
    // ─────────────────────────────────────────────────────
    const spikeResult = this.checkSingleScanSpike(currentSBP, currentDBP, sysAnchor, diaAnchor);
    if (spikeResult.isSpike) {
      console.log('⚡ SPIKE DETECTED: Teleport jump suppressed');
      console.log('⚡ Spike Details:', spikeResult.reasoning);
      
      const extremeDeviation = this.createEmptyExtremeDeviation(deltaSBP, deltaDBP, sqiScore);
      
      return this.buildResult({
        state: 'LOW_CONFIDENCE',
        subtype: 'SpikeDetected',
        flags: this.buildFlags(hrStability, bpDeviation),
        hrStability,
        bpDeviation,
        extremeDeviation,
        sqiScore,
        confidence: 0.40,
        reasoning: spikeResult.reasoning,
        anchorWeight: HEMODYNAMICS_THRESHOLDS.SPIKE_ANCHOR_WEIGHT,
        anchorUpdateRate: 0,
        smoothing: 'high',
        rawBpMustNotDisplay: true,
        interpretation: 'Sudden spike detected - treating as artifact.',
      });
    }
    
    // ─────────────────────────────────────────────────────
    // STEP 1: SIGNAL GATE — SQI < 0.70
    // ─────────────────────────────────────────────────────
    if (sqiScore < HEMODYNAMICS_THRESHOLDS.SQI_SIGNAL_GATE) {
      console.log('⚠️ STEP 1 SIGNAL GATE: SQI', sqiScore.toFixed(2), '< 0.70 - LOW_CONFIDENCE (Signal)');
      
      const extremeDeviation = this.createEmptyExtremeDeviation(deltaSBP, deltaDBP, sqiScore);
      
      return this.buildResult({
        state: 'LOW_CONFIDENCE',
        subtype: 'Signal',
        flags: this.buildFlags(hrStability, bpDeviation),
        hrStability,
        bpDeviation,
        extremeDeviation,
        sqiScore,
        confidence: 0.3,
        reasoning: 'SQI below 0.70 - freezing baseline (Signal Gate)',
        anchorWeight: HEMODYNAMICS_THRESHOLDS.ANCHOR_WEIGHT_SIGNAL_GATE,
        anchorUpdateRate: 0,
        smoothing: 'high',
        rawBpMustNotDisplay: false,
      });
    }
    
    // ─────────────────────────────────────────────────────
    // STEP 2: EXTREME DEVIATION GUARD (EDG)
    // ─────────────────────────────────────────────────────
    const extremeDeviation = this.detectExtremeDeviation(
      currentSBP, currentDBP, sqiScore, sysAnchor, diaAnchor
    );
    
    // Mark current scan's extreme status in history
    if (this.scanHistory.length > 0) {
      this.scanHistory[this.scanHistory.length - 1].isExtremeDeviation = extremeDeviation.isExtreme;
    }
    
    // If EDG triggers (extreme AND not persistent), exit with LOW_CONFIDENCE
    if (extremeDeviation.shouldOverrideState) {
      console.log('🛡️ STEP 2 EDG: Extreme deviation detected, forcing LOW_CONFIDENCE');
      
      return this.buildResult({
        state: 'LOW_CONFIDENCE',
        subtype: 'ExtremeDeviation',
        flags: this.buildFlags(hrStability, bpDeviation),
        hrStability,
        bpDeviation,
        extremeDeviation,
        sqiScore,
        confidence: 0.4,
        reasoning: `Extreme deviation (SBP: ${deltaSBP.toFixed(0)}/${extremeDeviation.absSbpLimit.toFixed(0)}, ` +
                   `DBP: ${deltaDBP.toFixed(0)}/${extremeDeviation.absDbpLimit.toFixed(0)}) - safety clamp active`,
        anchorWeight: extremeDeviation.enforcedAnchorWeight,
        anchorUpdateRate: 0,
        smoothing: 'high',
        rawBpMustNotDisplay: true,
        interpretation: 'Safety clamp active - significant deviation detected. Monitoring for persistence.',
      });
    }
    
    // ─────────────────────────────────────────────────────
    // STEP 3: HEMODYNAMIC STATE CLASSIFICATION
    // ─────────────────────────────────────────────────────
    let state: HemodynamicState;
    let reasoning: string;
    
    if (deltaSBP < HEMODYNAMICS_THRESHOLDS.STABLE_SBP_THRESHOLD && 
        deltaDBP < HEMODYNAMICS_THRESHOLDS.STABLE_DBP_THRESHOLD && 
        hrStability.isStable) {
      // STABLE: ΔSBP < 10 AND ΔDBP < 7 AND HR stable
      state = 'STABLE';
      reasoning = 'Physiologically stable - normal estimation';
    } else if (
      (deltaSBP >= HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_SBP_THRESHOLD || 
       deltaDBP >= HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_DBP_THRESHOLD) &&
      hrStability.isStable &&
      sqiScore >= HEMODYNAMICS_THRESHOLDS.SQI_VASCULAR_DOMINANT
    ) {
      // VASCULAR_DOMINANT: (ΔSBP ≥ 15 OR ΔDBP ≥ 10) AND HR stable AND SQI ≥ 0.85
      state = 'VASCULAR_DOMINANT';
      reasoning = 'Cardiac rhythm is stable. Vascular pressure is adapting.';
    } else if (
      (deltaSBP >= HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_SBP_THRESHOLD || 
       deltaDBP >= HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_DBP_THRESHOLD) &&
      (hrStability.hrVariance || hrStability.rollingRange) >= HEMODYNAMICS_THRESHOLDS.HR_VARIANCE_CARDIAC_DRIVEN
    ) {
      // CARDIAC_DRIVEN: (ΔSBP ≥ 15 OR ΔDBP ≥ 10) AND HR variance ≥ 10 bpm
      state = 'CARDIAC_DRIVEN';
      reasoning = 'Heart rate variability is influencing blood pressure.';
    } else {
      // TRANSITIONAL: Everything else
      state = 'TRANSITIONAL';
      reasoning = 'Cardiovascular parameters are transitioning.';
    }
    
    console.log(`🫀 STEP 3 STATE: ${state}`, { deltaSBP: deltaSBP.toFixed(0), deltaDBP: deltaDBP.toFixed(0), hrStable: hrStability.isStable, sqi: sqiScore.toFixed(2) });
    
    // ─────────────────────────────────────────────────────
    // STEP 4: PERSISTENCE OVERRIDE
    // ─────────────────────────────────────────────────────
    // Check if we should reclassify from previous EDG LOW_CONFIDENCE to VASCULAR_DOMINANT
    if (extremeDeviation.isPersistent && hrStability.isStable && sqiScore >= HEMODYNAMICS_THRESHOLDS.SQI_VASCULAR_DOMINANT) {
      console.log('🔄 STEP 4 PERSISTENCE: Extreme deviation persistent (≥3/5 scans), reclassifying to VASCULAR_DOMINANT');
      state = 'VASCULAR_DOMINANT';
      reasoning = 'Persistent extreme deviation (≥3/5 scans) with stable HR - reclassified as physiological';
    }
    
    // ─────────────────────────────────────────────────────
    // STEP 5: APPLY ANCHORING & SMOOTHING RULES
    // ─────────────────────────────────────────────────────
    const stateConfig = STATE_ANCHOR_CONFIGS[state];
    const anchorWeight = stateConfig.anchorWeight.default;
    const anchorUpdateRate = stateConfig.anchorUpdateRate;
    const smoothing = stateConfig.smoothing;
    
    console.log(`⚙️ STEP 5 CONFIG: anchorWeight=${anchorWeight.toFixed(2)}, updateRate=${anchorUpdateRate}, smoothing=${smoothing}`);
    
    // ─────────────────────────────────────────────────────
    // STEP 6: BUILD INTERPRETATION
    // ─────────────────────────────────────────────────────
    let interpretation = reasoning;
    if (hrStability.isStable && deltaSBP >= HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_SBP_THRESHOLD) {
      interpretation = 'Cardiac rhythm is stable. Vascular pressure is adapting.';
    }
    
    return this.buildResult({
      state,
      subtype: null,
      flags: this.buildFlags(hrStability, bpDeviation),
      hrStability,
      bpDeviation,
      extremeDeviation,
      sqiScore,
      confidence: this.calculateStateConfidence(state, sqiScore),
      reasoning,
      anchorWeight,
      anchorUpdateRate,
      smoothing,
      rawBpMustNotDisplay: false,
      interpretation,
    });
  }
  
  /**
   * 🛡️ STEP 2: EXTREME DEVIATION GUARD (EDG)
   * Per user requirements - even with SQI ≥ 0.90, extreme deviations MUST be treated as LOW_CONFIDENCE
   */
  private detectExtremeDeviation(
    currentSBP: number,
    currentDBP: number,
    sqiScore: number,
    sysAnchor?: number,
    diaAnchor?: number
  ): ExtremeDeviationResult {
    // Calculate dynamic thresholds per specification:
    // ABS_SBP_LIMIT = max(30 mmHg, 0.25 × Anchor SBP)
    // ABS_DBP_LIMIT = max(20 mmHg, 0.25 × Anchor DBP)
    const absSbpLimit = sysAnchor 
      ? Math.max(HEMODYNAMICS_THRESHOLDS.EDG_SBP_ABSOLUTE, sysAnchor * HEMODYNAMICS_THRESHOLDS.EDG_SBP_PERCENT)
      : HEMODYNAMICS_THRESHOLDS.EDG_SBP_ABSOLUTE;
      
    const absDbpLimit = diaAnchor
      ? Math.max(HEMODYNAMICS_THRESHOLDS.EDG_DBP_ABSOLUTE, diaAnchor * HEMODYNAMICS_THRESHOLDS.EDG_DBP_PERCENT)
      : HEMODYNAMICS_THRESHOLDS.EDG_DBP_ABSOLUTE;
    
    // Calculate current deviations
    const deltaSBP = sysAnchor ? Math.abs(currentSBP - sysAnchor) : 0;
    const deltaDBP = diaAnchor ? Math.abs(currentDBP - diaAnchor) : 0;
    
    // EDG triggers when: SQI ≥ 0.90 AND (ΔSBP > limit OR ΔDBP > limit)
    const isExtreme = sqiScore >= HEMODYNAMICS_THRESHOLDS.SQI_EXTREME_DEVIATION && 
      (deltaSBP > absSbpLimit || deltaDBP > absDbpLimit);
    
    // Check persistence (≥3 of last 5 scans)
    const persistentCount = this.countExtremesInHistory(absSbpLimit, absDbpLimit, sysAnchor, diaAnchor);
    const isPersistent = persistentCount >= HEMODYNAMICS_THRESHOLDS.PERSISTENCE_THRESHOLD;
    
    // Override state only if extreme AND NOT persistent
    const shouldOverrideState = isExtreme && !isPersistent;
    const shouldFreezeAnchor = shouldOverrideState;
    const enforcedAnchorWeight = shouldOverrideState 
      ? HEMODYNAMICS_THRESHOLDS.ANCHOR_WEIGHT_EXTREME_DEVIATION 
      : 0;
    const rawBpMustNotDisplay = shouldOverrideState;
    
    if (isExtreme) {
      console.log('🛡️ EDG Check:', {
        deltaSBP: `${deltaSBP.toFixed(0)}/${absSbpLimit.toFixed(0)}`,
        deltaDBP: `${deltaDBP.toFixed(0)}/${absDbpLimit.toFixed(0)}`,
        persistentCount: `${persistentCount}/${HEMODYNAMICS_THRESHOLDS.PERSISTENCE_WINDOW}`,
        isPersistent,
        action: shouldOverrideState ? 'OVERRIDE TO LOW_CONFIDENCE' : 'ALLOW (persistent)',
      });
    }
    
    return {
      isExtreme,
      deltaSBP,
      deltaDBP,
      absSbpLimit,
      absDbpLimit,
      sqiAtDetection: sqiScore,
      isPersistent,
      persistentCount,
      shouldOverrideState,
      enforcedAnchorWeight,
      rawBpMustNotDisplay,
    };
  }
  
  /**
   * Count how many of last 5 scans had extreme deviation
   */
  private countExtremesInHistory(
    sysLimit: number, 
    diaLimit: number,
    sysAnchor?: number,
    diaAnchor?: number
  ): number {
    const recentScans = this.scanHistory.slice(-HEMODYNAMICS_THRESHOLDS.PERSISTENCE_WINDOW);
    
    let extremeCount = 0;
    for (const scan of recentScans) {
      const sysDev = sysAnchor ? Math.abs(scan.sbp - sysAnchor) : 0;
      const diaDev = diaAnchor ? Math.abs(scan.dbp - diaAnchor) : 0;
      
      if (sysDev > sysLimit || diaDev > diaLimit) {
        extremeCount++;
      }
    }
    
    return extremeCount;
  }
  
  /**
   * Create empty ExtremeDeviationResult for non-EDG cases
   */
  private createEmptyExtremeDeviation(deltaSBP: number, deltaDBP: number, sqi: number): ExtremeDeviationResult {
    return {
      isExtreme: false,
      deltaSBP,
      deltaDBP,
      absSbpLimit: HEMODYNAMICS_THRESHOLDS.EDG_SBP_ABSOLUTE,
      absDbpLimit: HEMODYNAMICS_THRESHOLDS.EDG_DBP_ABSOLUTE,
      sqiAtDetection: sqi,
      isPersistent: false,
      persistentCount: 0,
      shouldOverrideState: false,
      enforcedAnchorWeight: 0,
      rawBpMustNotDisplay: false,
    };
  }
  
  /**
   * Build flags for state result
   */
  private buildFlags(hrStability: HRStabilityCriteria, bpDeviation: { systolic: number; diastolic: number }): HemodynamicStateFlags {
    return {
      HR_STABLE: hrStability.isStable,
      BP_PERSISTENT: this.isBPPersistent(bpDeviation),
      MEDICATION_ADJUSTMENT: false,
    };
  }
  
  /**
   * Build complete StateDetectionResult
   */
  private buildResult(params: {
    state: HemodynamicState;
    subtype: LowConfidenceSubtype;
    flags: HemodynamicStateFlags;
    hrStability: HRStabilityCriteria;
    bpDeviation: { systolic: number; diastolic: number };
    extremeDeviation: ExtremeDeviationResult;
    sqiScore: number;
    confidence: number;
    reasoning: string;
    anchorWeight: number;
    anchorUpdateRate: number;
    smoothing: 'normal' | 'medium' | 'loose' | 'high';
    rawBpMustNotDisplay: boolean;
    interpretation?: string;
  }): StateDetectionResult {
    return {
      state: params.state,
      subtype: params.subtype,
      flags: params.flags,
      hrStability: params.hrStability,
      bpDeviation: params.bpDeviation,
      extremeDeviation: params.extremeDeviation,
      sqiScore: params.sqiScore,
      confidence: params.confidence,
      reasoning: params.reasoning,
      anchorWeight: params.anchorWeight,
      anchorUpdateRate: params.anchorUpdateRate,
      smoothing: params.smoothing,
      rawBpMustNotDisplay: params.rawBpMustNotDisplay,
      interpretation: params.interpretation,
    };
  }
  
  /**
   * Get anchor weight adjustment based on state (legacy compatibility)
   */
  getAnchorWeightForState(state: HemodynamicState, baseWeight: number = 0.50): AnchorWeightAdjustment {
    const stateConfig = STATE_ANCHOR_WEIGHTS[state];
    
    const adjustedAnchorWeight = Math.max(
      0.10,
      baseWeight * (stateConfig.anchorWeight / 0.50)
    );
    
    return {
      state,
      anchorWeight: adjustedAnchorWeight,
      signalWeight: 1 - adjustedAnchorWeight,
      confidenceMultiplier: stateConfig.confidenceMultiplier,
    };
  }
  
  /**
   * Check if BP should regress to anchor
   */
  shouldRegressToAnchor(): boolean {
    if (this.scanHistory.length < HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_SCANS) {
      return false;
    }
    
    const recentScans = this.scanHistory.slice(-HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_SCANS);
    const sbps = recentScans.map(s => s.sbp);
    const dbps = recentScans.map(s => s.dbp);
    
    const sbpRange = Math.max(...sbps) - Math.min(...sbps);
    const dbpRange = Math.max(...dbps) - Math.min(...dbps);
    
    return sbpRange < HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_SBP && 
           dbpRange < HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_DBP;
  }
  
  clearHistory(): void {
    this.scanHistory = [];
  }
  
  getScanCount(): number {
    return this.scanHistory.length;
  }
  
  /**
   * Calculate HR stability from recent scans
   */
  private calculateHRStability(): HRStabilityCriteria {
    const historyWindow = HEMODYNAMICS_THRESHOLDS.HISTORY_WINDOW_SCANS;
    
    if (this.scanHistory.length < 2) {
      return { rollingRange: 0, rollingSD: 0, isStable: true, hrVariance: 0 };
    }
    
    const hrs = this.scanHistory.slice(-historyWindow).map(s => s.hr);
    const range = Math.max(...hrs) - Math.min(...hrs);
    const mean = hrs.reduce((a, b) => a + b, 0) / hrs.length;
    const variance = hrs.reduce((sum, hr) => sum + Math.pow(hr - mean, 2), 0) / hrs.length;
    const sd = Math.sqrt(variance);
    
    return {
      rollingRange: range,
      rollingSD: sd,
      isStable: range <= HEMODYNAMICS_THRESHOLDS.HR_STABLE_RANGE_MAX && 
                sd <= HEMODYNAMICS_THRESHOLDS.HR_STABLE_SD_MAX,
      hrVariance: range,
    };
  }
  
  private isBPPersistent(currentDeviation: { systolic: number; diastolic: number }): boolean {
    if (this.scanHistory.length < HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_SCANS) {
      return false;
    }
    
    const threshold = HEMODYNAMICS_THRESHOLDS.VASCULAR_DOMINANT_SBP_THRESHOLD * 0.5;
    const recentScans = this.scanHistory.slice(-HEMODYNAMICS_THRESHOLDS.ANCHOR_REGRESSION_SCANS);
    const sbps = recentScans.map(s => s.sbp);
    const sbpVariance = this.calculateVariance(sbps);
    
    return sbpVariance < 100 && currentDeviation.systolic > threshold;
  }
  
  private calculateStateConfidence(state: HemodynamicState, sqiScore: number): number {
    const baseConfidence = sqiScore * 0.8;
    const stateMultiplier = STATE_ANCHOR_WEIGHTS[state].confidenceMultiplier;
    
    return Math.min(0.95, baseConfidence * stateMultiplier);
  }
  
  private addToHistory(entry: ScanHistoryEntry): void {
    this.scanHistory.push(entry);
    
    if (this.scanHistory.length > this.MAX_HISTORY) {
      this.scanHistory.shift();
    }
  }
  
  private calculateVariance(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    return values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  }
  
  // ─────────────────────────────────────────────────────
  // 🚨 HOT FIX: USER REALITY GUARD (URG)
  // ─────────────────────────────────────────────────────
  private checkUserRealityGuard(
    hr: number, 
    sbp: number, 
    dbp: number,
    sysAnchor?: number, 
    diaAnchor?: number, 
    hrAnchor?: number
  ): { triggered: boolean; isPersistent: boolean; reasoning: string } {
    // Calculate dynamic limits based on anchors
    const sbpLimit = Math.max(
      HEMODYNAMICS_THRESHOLDS.URG_SBP_ABSOLUTE_MAX,
      (sysAnchor || 130) + HEMODYNAMICS_THRESHOLDS.URG_SBP_ANCHOR_DELTA
    );
    const dbpLimit = Math.max(
      HEMODYNAMICS_THRESHOLDS.URG_DBP_ABSOLUTE_MAX,
      (diaAnchor || 80) + HEMODYNAMICS_THRESHOLDS.URG_DBP_ANCHOR_DELTA
    );
    const hrLimit = Math.max(
      HEMODYNAMICS_THRESHOLDS.URG_HR_ABSOLUTE_MAX,
      (hrAnchor || 72) + HEMODYNAMICS_THRESHOLDS.URG_HR_ANCHOR_DELTA
    );

    const sbpExceeds = sbp > sbpLimit;
    const dbpExceeds = dbp > dbpLimit;
    const hrExceeds = hr > hrLimit;
    
    const triggered = sbpExceeds || dbpExceeds || hrExceeds;
    
    if (!triggered) {
      return { triggered: false, isPersistent: false, reasoning: '' };
    }
    
    // Check persistence - need 3 of last 5 scans to override URG
    const persistentCount = this.countURGTriggersInHistory(sbpLimit, dbpLimit, hrLimit);
    const isPersistent = persistentCount >= HEMODYNAMICS_THRESHOLDS.URG_PERSISTENCE_REQUIRED;
    
    let reasoning = 'Reality Guard: ';
    if (sbpExceeds) reasoning += `SBP ${sbp.toFixed(0)} > limit ${sbpLimit.toFixed(0)}. `;
    if (dbpExceeds) reasoning += `DBP ${dbp.toFixed(0)} > limit ${dbpLimit.toFixed(0)}. `;
    if (hrExceeds) reasoning += `HR ${hr.toFixed(0)} > limit ${hrLimit.toFixed(0)}. `;
    reasoning += isPersistent ? 'Persistent - allowing.' : 'Using calibrated baseline.';
    
    return { triggered, isPersistent, reasoning };
  }
  
  private countURGTriggersInHistory(sbpLimit: number, dbpLimit: number, hrLimit: number): number {
    const recentScans = this.scanHistory.slice(-HEMODYNAMICS_THRESHOLDS.PERSISTENCE_WINDOW);
    
    let urgCount = 0;
    for (const scan of recentScans) {
      const sbpExceeds = scan.sbp > sbpLimit;
      const dbpExceeds = scan.dbp > dbpLimit;
      const hrExceeds = scan.hr > hrLimit;
      
      if (sbpExceeds || dbpExceeds || hrExceeds) {
        urgCount++;
      }
    }
    
    return urgCount;
  }
  
  // ─────────────────────────────────────────────────────
  // ⚡ HOT FIX: SINGLE-SCAN SPIKE DETECTION
  // ─────────────────────────────────────────────────────
  private checkSingleScanSpike(
    currentSBP: number,
    currentDBP: number,
    sysAnchor?: number,
    diaAnchor?: number
  ): { isSpike: boolean; reasoning: string } {
    // Need at least 2 scans in history to detect spike
    if (this.scanHistory.length < 2) {
      return { isSpike: false, reasoning: '' };
    }
    
    // Get previous scan (second-to-last since current is already added)
    const prevScan = this.scanHistory[this.scanHistory.length - 2];
    
    // Calculate deviation percentages
    const currentSBPDev = sysAnchor ? Math.abs(currentSBP - sysAnchor) / sysAnchor : 0;
    const currentDBPDev = diaAnchor ? Math.abs(currentDBP - diaAnchor) / diaAnchor : 0;
    const prevSBPDev = sysAnchor ? Math.abs(prevScan.sbp - sysAnchor) / sysAnchor : 0;
    const prevDBPDev = diaAnchor ? Math.abs(prevScan.dbp - diaAnchor) / diaAnchor : 0;
    
    // Spike = current > 25% AND previous < 10%
    const sbpSpike = currentSBPDev > HEMODYNAMICS_THRESHOLDS.SPIKE_CURRENT_THRESHOLD_PCT && 
                     prevSBPDev < HEMODYNAMICS_THRESHOLDS.SPIKE_PREVIOUS_THRESHOLD_PCT;
    const dbpSpike = currentDBPDev > HEMODYNAMICS_THRESHOLDS.SPIKE_CURRENT_THRESHOLD_PCT && 
                     prevDBPDev < HEMODYNAMICS_THRESHOLDS.SPIKE_PREVIOUS_THRESHOLD_PCT;
    
    const isSpike = sbpSpike || dbpSpike;
    
    if (!isSpike) {
      return { isSpike: false, reasoning: '' };
    }
    
    let reasoning = 'Spike detected: ';
    if (sbpSpike) {
      reasoning += `SBP jumped from ${(prevSBPDev * 100).toFixed(0)}% to ${(currentSBPDev * 100).toFixed(0)}% deviation. `;
    }
    if (dbpSpike) {
      reasoning += `DBP jumped from ${(prevDBPDev * 100).toFixed(0)}% to ${(currentDBPDev * 100).toFixed(0)}% deviation. `;
    }
    reasoning += 'Treating as artifact.';
    
    return { isSpike, reasoning };
  }
}

// Singleton instance
export const hemodynamicsStateService = new HemodynamicsStateService();

/**
 * Generate interpretation text based on hemodynamic state
 * Step 6: Display & Interpretation
 */
export function getHemodynamicInterpretation(state: HemodynamicState, hrStable: boolean, isExtremeDeviation: boolean = false): string {
  if (isExtremeDeviation) {
    return 'Safety clamp active - significant deviation detected. Monitoring for persistence.';
  }
  
  switch (state) {
    case 'VASCULAR_DOMINANT':
      return 'Cardiac rhythm is stable. Vascular pressure is adapting.';
    case 'CARDIAC_DRIVEN':
      return 'Heart rate variability is influencing blood pressure.';
    case 'TRANSITIONAL':
      return 'Cardiovascular parameters are transitioning.';
    case 'LOW_CONFIDENCE':
      return 'Signal quality is limited. Values shown are estimates.';
    case 'STABLE':
    default:
      return hrStable 
        ? 'Cardiovascular parameters are stable.'
        : 'Normal cardiovascular variation detected.';
  }
}
