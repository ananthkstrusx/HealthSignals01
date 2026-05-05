/**
 * AcuVital One - Physiological Intelligence Service
 * 
 * 🔒 MASTER PROMPT PACK IMPLEMENTATION
 * 
 * GOVERNING PRINCIPLE (NON-NEGOTIABLE):
 * AcuVital One prioritizes physiological truth over visual stability.
 * If a tradeoff exists between suppressing variability and reflecting real physiology:
 * - You MUST choose physiological truth.
 * User trust is preserved by transparency, not normalization.
 * 
 * This service implements all 9 intelligence layers:
 * 1. Physiological Confidence Layer
 * 2. BP as a Band (Never a Single Point)
 * 3. Adaptation Window Controller
 * 4. Pulse Pressure Intelligence
 * 5. Baroreflex Plausibility Guardrail
 * 6. Nighttime-Specific Logic
 * 7. Early Instability Detection
 * 8. "Why Did This Change?" Explanation Engine
 * 9. Vascular Age Insight
 */

import type {
  PhysiologicalConfidenceResult,
  PhysiologicalConfidenceLevel,
  BPBandRepresentation,
  AdaptationWindow,
  AdaptationWindowType,
  PulsePressureAnalysis,
  PulsePressureTrend,
  BaroreflexPlausibility,
  PlausibilityLevel,
  NighttimeAnalysis,
  InstabilityDetection,
  ChangeExplanation,
  VascularAgeInsight,
  PhysiologicalIntelligenceResult,
} from '@/types/physiologicalIntelligenceTypes';
import { PHYSIO_INTELLIGENCE_CONFIG } from '@/types/physiologicalIntelligenceTypes';
import { hemodynamicsStateService } from './HemodynamicsStateService';
import type { HemodynamicState } from '@/types/hemodynamicsTypes';

interface ScanHistoryEntry {
  timestamp: Date;
  sbp: number;
  dbp: number;
  hr: number;
  sqi: number;
  pulsePressure: number;
}

interface UserContext {
  chronologicalAge?: number;
  medications?: string[];
  lastMedicationChange?: Date;
}

export class PhysiologicalIntelligenceService {
  private scanHistory: ScanHistoryEntry[] = [];
  private readonly MAX_HISTORY = 20;
  private currentAdaptationWindow: AdaptationWindow | null = null;
  private userContext: UserContext = {};
  private lastAnalysis: PhysiologicalIntelligenceResult | null = null;

  /**
   * Set user context for personalized analysis
   */
  setUserContext(context: UserContext): void {
    this.userContext = { ...this.userContext, ...context };
  }

  /**
   * Main analysis entry point - analyzes all 9 intelligence layers
   */
  analyze(
    currentSBP: number,
    currentDBP: number,
    currentHR: number,
    sqiScore: number,
    sysAnchor?: number,
    diaAnchor?: number
  ): PhysiologicalIntelligenceResult {
    const timestamp = new Date();
    const pulsePressure = currentSBP - currentDBP;

    // Add to history
    this.addToHistory({
      timestamp,
      sbp: currentSBP,
      dbp: currentDBP,
      hr: currentHR,
      sqi: sqiScore,
      pulsePressure,
    });

    // Get hemodynamic state from existing service
    const hemodynamicState = hemodynamicsStateService.classifyState(
      currentHR, currentSBP, currentDBP, sqiScore, sysAnchor, diaAnchor
    );

    // 1️⃣ Physiological Confidence
    const physiologicalConfidence = this.calculatePhysiologicalConfidence(
      currentSBP, currentDBP, currentHR, sqiScore, hemodynamicState.state
    );

    // 2️⃣ BP Band Representation
    const bpBand = this.calculateBPBand(
      currentSBP, currentDBP, hemodynamicState.state
    );

    // 3️⃣ Adaptation Window
    const adaptationWindow = this.evaluateAdaptationWindow();

    // 4️⃣ Pulse Pressure Intelligence
    const pulsePressureAnalysis = this.analyzePulsePressure(
      pulsePressure, currentHR
    );

    // 5️⃣ Baroreflex Plausibility
    const baroreflexPlausibility = this.evaluateBaroreflexPlausibility(
      currentSBP, currentDBP, currentHR
    );

    // 6️⃣ Nighttime Analysis
    const nighttimeAnalysis = this.analyzeNighttime(
      timestamp, currentSBP, currentDBP
    );

    // 7️⃣ Early Instability Detection
    const instabilityDetection = this.detectInstability(currentHR);

    // 8️⃣ Change Explanation
    const changeExplanation = this.generateChangeExplanation(
      currentSBP, currentDBP, currentHR
    );

    // 9️⃣ Vascular Age (if sufficient data)
    const vascularAge = this.estimateVascularAge(pulsePressure);

    // Generate summary
    const summary = this.generateSummary(
      physiologicalConfidence,
      pulsePressureAnalysis,
      instabilityDetection,
      nighttimeAnalysis,
      adaptationWindow
    );

    const result: PhysiologicalIntelligenceResult = {
      timestamp,
      currentBP: { systolic: currentSBP, diastolic: currentDBP },
      currentHR,
      sqiScore,
      physiologicalConfidence,
      bpBand,
      adaptationWindow,
      pulsePressure: pulsePressureAnalysis,
      baroreflexPlausibility,
      nighttimeAnalysis,
      instabilityDetection,
      changeExplanation,
      vascularAge,
      preservedPhysiologicalTruth: true, // ALWAYS true per governing principle
      suppressedVariability: false,       // MUST always be false
      summary,
    };

    this.lastAnalysis = result;
    console.log('🧠 Physiological Intelligence:', result);

    return result;
  }

  // ============= 1️⃣ PHYSIOLOGICAL CONFIDENCE LAYER =============

  private calculatePhysiologicalConfidence(
    sbp: number,
    dbp: number,
    hr: number,
    sqi: number,
    hemodynamicState: HemodynamicState
  ): PhysiologicalConfidenceResult {
    const factors = {
      bpHrConsistency: this.calculateBPHRConsistency(sbp, hr),
      changePersistence: this.calculateChangePersistence(),
      patternAlignment: this.calculatePatternAlignment(hemodynamicState),
      pulseMorphologyMatch: this.calculatePulseMorphologyMatch(sbp, dbp, hr),
    };

    const score = (
      factors.bpHrConsistency * 0.3 +
      factors.changePersistence * 0.25 +
      factors.patternAlignment * 0.25 +
      factors.pulseMorphologyMatch * 0.2
    );

    const level: PhysiologicalConfidenceLevel = 
      score >= 0.75 ? 'High' : score >= 0.5 ? 'Medium' : 'Low';

    const rationale: string[] = [];
    
    if (factors.bpHrConsistency >= 0.7) {
      rationale.push('BP and HR show consistent physiological relationship');
    }
    if (factors.changePersistence >= 0.7) {
      rationale.push('Changes persist across multiple readings');
    }
    if (hemodynamicState === 'VASCULAR_DOMINANT' && factors.patternAlignment >= 0.8) {
      rationale.push('HR stability validates BP variability (vascular mechanism)');
    }
    if (factors.pulseMorphologyMatch < 0.5) {
      rationale.push('Pulse characteristics show some inconsistency');
    }

    // Key rule: High SQI does NOT guarantee high physiological confidence
    const confidenceVsSqiDelta = score - sqi;

    return {
      level,
      score,
      rationale: rationale.length > 0 ? rationale : ['Physiological patterns under evaluation'],
      factors,
      sqiScore: sqi,
      confidenceVsSqiDelta,
    };
  }

  private calculateBPHRConsistency(sbp: number, hr: number): number {
    if (this.scanHistory.length < 2) return 0.7;

    const recent = this.scanHistory.slice(-5);
    const sbpChanges = this.calculateChanges(recent.map(s => s.sbp));
    const hrChanges = this.calculateChanges(recent.map(s => s.hr));

    // Check for plausible relationship
    let consistencyScore = 0.7;

    for (let i = 0; i < sbpChanges.length; i++) {
      const sbpUp = sbpChanges[i] > 5;
      const hrDown = hrChanges[i] < -2;
      const hrStable = Math.abs(hrChanges[i]) < 5;

      // Baroreflex: BP up + HR down or stable is consistent
      if (sbpUp && (hrDown || hrStable)) {
        consistencyScore += 0.1;
      }
    }

    return Math.min(1, consistencyScore);
  }

  private calculateChangePersistence(): number {
    if (this.scanHistory.length < 3) return 0.5;

    const recent = this.scanHistory.slice(-5);
    const sbps = recent.map(s => s.sbp);
    const dbps = recent.map(s => s.dbp);

    // Check if direction persists
    const sbpTrend = this.getTrendDirection(sbps);
    const dbpTrend = this.getTrendDirection(dbps);

    if (sbpTrend !== 'mixed' && dbpTrend !== 'mixed') {
      return 0.85;
    } else if (sbpTrend !== 'mixed' || dbpTrend !== 'mixed') {
      return 0.65;
    }
    return 0.45;
  }

  private calculatePatternAlignment(state: HemodynamicState): number {
    switch (state) {
      case 'VASCULAR_DOMINANT': return 0.9;
      case 'STABLE': return 0.85;
      case 'CARDIAC_DRIVEN': return 0.75;
      case 'TRANSITIONAL': return 0.55;
      case 'LOW_CONFIDENCE': return 0.3;
    }
  }

  private calculatePulseMorphologyMatch(sbp: number, dbp: number, hr: number): number {
    const pp = sbp - dbp;
    const normalPP = pp >= PHYSIO_INTELLIGENCE_CONFIG.NORMAL_PP_MIN && 
                     pp <= PHYSIO_INTELLIGENCE_CONFIG.NORMAL_PP_MAX;
    
    // Check physiological plausibility
    let score = 0.6;
    if (normalPP) score += 0.2;
    if (hr >= 50 && hr <= 100) score += 0.1;
    if (sbp > dbp + 20 && sbp < dbp + 80) score += 0.1;
    
    return Math.min(1, score);
  }

  // ============= 2️⃣ BP BAND REPRESENTATION =============
  // 8-10% MINIMUM BAND WIDTH - Never imply unrealistic 2-3 point accuracy
  // This accounts for medication impacts, circadian variation, and measurement variability

  private calculateBPBand(
    currentSBP: number,
    currentDBP: number,
    state: HemodynamicState
  ): BPBandRepresentation {
    const recentSBPs = this.scanHistory.slice(-5).map(s => s.sbp);
    const recentDBPs = this.scanHistory.slice(-5).map(s => s.dbp);

    // Calculate observed variability for context
    const sbpVariability = this.calculateStdDev(recentSBPs);
    const dbpVariability = this.calculateStdDev(recentDBPs);

    // Determine state multiplier (vascular-dominant gets wider bands)
    const stateMultiplier = state === 'VASCULAR_DOMINANT' 
      ? PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_VASCULAR_MULTIPLIER
      : state === 'TRANSITIONAL' ? 1.15 : 1.0;
    
    // Determine adaptation multiplier (medication period gets even wider)
    const adaptationMultiplier = this.currentAdaptationWindow?.isActive 
      && this.currentAdaptationWindow.type === 'MEDICATION'
      ? PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_MEDICATION_MULTIPLIER
      : 1.0;

    // Get percentage-based band configuration
    const minSbpPercent: number = PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_MIN_PERCENT_SBP;
    const maxSbpPercent: number = PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_MAX_PERCENT_SBP;
    const minDbpPercent: number = PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_MIN_PERCENT_DBP;
    const maxDbpPercent: number = PHYSIO_INTELLIGENCE_CONFIG.BP_BAND_MAX_PERCENT_DBP;

    // Base percentage band (8% minimum)
    let sbpBandPercent: number = minSbpPercent;
    let dbpBandPercent: number = minDbpPercent;

    // Increase band width based on observed variability
    // High variability (>10 mmHg SD) → use maximum percentage (12%)
    if (sbpVariability > 10) {
      sbpBandPercent = maxSbpPercent;
    } else if (sbpVariability > 5) {
      sbpBandPercent = minSbpPercent + (maxSbpPercent - minSbpPercent) * 0.5;
    }

    if (dbpVariability > 7) {
      dbpBandPercent = maxDbpPercent;
    } else if (dbpVariability > 3) {
      dbpBandPercent = minDbpPercent + (maxDbpPercent - minDbpPercent) * 0.5;
    }

    // Apply state and adaptation multipliers
    sbpBandPercent *= stateMultiplier * adaptationMultiplier;
    dbpBandPercent *= stateMultiplier * adaptationMultiplier;

    // Calculate actual band width in mmHg (PERCENTAGE-BASED for realistic accuracy)
    // Example: SBP 130 × 8% = 10 mmHg band → 125-135
    // Example: SBP 140 × 9.2% (medication) = 13 mmHg band → 134-147
    const sbpBandWidth = Math.round(currentSBP * sbpBandPercent);
    const dbpBandWidth = Math.round(currentDBP * dbpBandPercent);

    const variabilityContext = 
      sbpVariability > 10 ? 'high' : sbpVariability > 5 ? 'moderate' : 'low';

    return {
      systolic: {
        pointEstimate: currentSBP,
        bandMin: currentSBP - Math.floor(sbpBandWidth / 2),
        bandMax: currentSBP + Math.ceil(sbpBandWidth / 2),
        bandWidth: sbpBandWidth,
        positionInBand: 0.5,
      },
      diastolic: {
        pointEstimate: currentDBP,
        bandMin: currentDBP - Math.floor(dbpBandWidth / 2),
        bandMax: currentDBP + Math.ceil(dbpBandWidth / 2),
        bandWidth: dbpBandWidth,
        positionInBand: 0.5,
      },
      variabilityContext,
      stateContext: this.getStateDescription(state),
    };
  }

  // ============= 3️⃣ ADAPTATION WINDOW CONTROLLER =============

  private evaluateAdaptationWindow(): AdaptationWindow {
    // Check for medication-related adaptation
    if (this.userContext.lastMedicationChange) {
      const daysSinceChange = Math.floor(
        (Date.now() - this.userContext.lastMedicationChange.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceChange < 14) {
        return {
          type: 'MEDICATION',
          isActive: true,
          startTimestamp: this.userContext.lastMedicationChange,
          durationScans: this.scanHistory.length,
          anchorWeakeningFactor: PHYSIO_INTELLIGENCE_CONFIG.MEDICATION_ANCHOR_WEAKENING,
          volatilityToleranceMultiplier: 1.3,
          alertDelayScans: 3,
          reasoning: 'Medication adjustment period - increased BP variability is expected',
        };
      }
    }

    // Check for stress/illness patterns
    if (this.detectStressPattern()) {
      return {
        type: 'STRESS',
        isActive: true,
        durationScans: this.scanHistory.length,
        anchorWeakeningFactor: 0.3,
        volatilityToleranceMultiplier: PHYSIO_INTELLIGENCE_CONFIG.STRESS_VOLATILITY_MULTIPLIER,
        alertDelayScans: 2,
        reasoning: 'Elevated stress markers detected - physiological adaptation in progress',
      };
    }

    return {
      type: 'NONE',
      isActive: false,
      durationScans: 0,
      anchorWeakeningFactor: 0,
      volatilityToleranceMultiplier: 1.0,
      alertDelayScans: 0,
      reasoning: 'No active adaptation window',
    };
  }

  private detectStressPattern(): boolean {
    if (this.scanHistory.length < 3) return false;
    
    const recent = this.scanHistory.slice(-3);
    const avgHR = recent.reduce((sum, s) => sum + s.hr, 0) / recent.length;
    const avgSBP = recent.reduce((sum, s) => sum + s.sbp, 0) / recent.length;
    
    // Elevated HR + elevated BP suggests stress
    return avgHR > 85 && avgSBP > 135;
  }

  // ============= 4️⃣ PULSE PRESSURE INTELLIGENCE =============

  private analyzePulsePressure(
    currentPP: number,
    currentHR: number
  ): PulsePressureAnalysis {
    const history = this.scanHistory.slice(-5).map(s => s.pulsePressure);
    const hrHistory = this.scanHistory.slice(-5).map(s => s.hr);

    const avgPP = history.length > 0 
      ? history.reduce((a, b) => a + b, 0) / history.length 
      : currentPP;

    const ppChange = currentPP - avgPP;
    const hrChange = currentHR - (hrHistory.length > 0 
      ? hrHistory.reduce((a, b) => a + b, 0) / hrHistory.length 
      : currentHR);

    let trend: PulsePressureTrend = 'stable';
    if (ppChange > PHYSIO_INTELLIGENCE_CONFIG.WIDENING_THRESHOLD) {
      trend = 'widening';
    } else if (ppChange < -PHYSIO_INTELLIGENCE_CONFIG.WIDENING_THRESHOLD) {
      trend = 'narrowing';
    }

    const hrContext = hrChange > 5 ? 'increasing' : hrChange < -5 ? 'decreasing' : 'stable';

    // Determine mechanism based on PP trend + HR context
    let mechanism: 'vascular_compliance' | 'cardiac_volume' | 'mixed' | 'normal';
    let interpretation: string;

    if (trend === 'widening' && hrContext === 'stable') {
      mechanism = 'vascular_compliance';
      interpretation = 'Widening pulse pressure with stable heart rate suggests vascular compliance changes.';
    } else if (trend === 'narrowing' && hrContext === 'increasing') {
      mechanism = 'cardiac_volume';
      interpretation = 'Narrowing pulse pressure with rising heart rate suggests cardiac or volume-driven changes.';
    } else if (trend === 'widening' && hrContext === 'increasing') {
      mechanism = 'mixed';
      interpretation = 'Pulse pressure and heart rate both increasing - mixed cardiovascular response.';
    } else {
      mechanism = 'normal';
      interpretation = 'Pulse pressure within expected range.';
    }

    return {
      current: currentPP,
      trend,
      trendMagnitude: Math.abs(ppChange),
      interpretation,
      isRelevantToSurface: trend !== 'stable' || Math.abs(ppChange) > 3,
      hrContext,
      mechanism,
    };
  }

  // ============= 5️⃣ BAROREFLEX PLAUSIBILITY =============

  private evaluateBaroreflexPlausibility(
    currentSBP: number,
    currentDBP: number,
    currentHR: number
  ): BaroreflexPlausibility {
    if (this.scanHistory.length < 2) {
      return {
        level: 'moderate',
        score: 0.7,
        reasoning: 'Insufficient history for full plausibility assessment',
        bpChange: 0,
        hrChange: 0,
        expectedHrResponse: 'Awaiting more data',
        correctionApplied: false,
      };
    }

    const prev = this.scanHistory[this.scanHistory.length - 2];
    const bpChange = currentSBP - prev.sbp;
    const hrChange = currentHR - prev.hr;

    let level: PlausibilityLevel;
    let score: number;
    let reasoning: string;
    let expectedHrResponse: string;

    if (bpChange > 10) {
      // BP increased significantly
      if (hrChange <= 0) {
        // HR stable or decreased - highly plausible (baroreflex working)
        level = 'high';
        score = 0.95;
        reasoning = 'BP increase with stable/decreased HR indicates intact baroreflex response.';
        expectedHrResponse = 'Heart rate appropriately stable or reduced';
      } else if (hrChange < 10) {
        // Slight HR increase - still plausible
        level = 'moderate';
        score = 0.75;
        reasoning = 'BP increase with modest HR rise suggests mixed cardiovascular response.';
        expectedHrResponse = 'Modest heart rate response within physiological range';
      } else {
        // Large HR increase - suggests stress/cardiac drive
        level = 'low';
        score = 0.5;
        reasoning = 'BP increase with large HR rise suggests stress response or cardiac drive.';
        expectedHrResponse = 'Large heart rate increase may indicate stress or exertion';
      }
    } else if (bpChange < -10) {
      // BP decreased
      if (hrChange > 0) {
        level = 'high';
        score = 0.9;
        reasoning = 'BP decrease with HR increase indicates compensatory baroreflex.';
        expectedHrResponse = 'Heart rate appropriately increased';
      } else {
        level = 'moderate';
        score = 0.65;
        reasoning = 'BP decrease without compensatory HR response.';
        expectedHrResponse = 'Expected heart rate increase not observed';
      }
    } else {
      level = 'high';
      score = 0.85;
      reasoning = 'Stable cardiovascular parameters.';
      expectedHrResponse = 'No significant response expected';
    }

    return {
      level,
      score,
      reasoning,
      bpChange,
      hrChange,
      expectedHrResponse,
      correctionApplied: false, // NEVER auto-correct
    };
  }

  // ============= 6️⃣ NIGHTTIME ANALYSIS =============

  private analyzeNighttime(
    timestamp: Date,
    currentSBP: number,
    currentDBP: number
  ): NighttimeAnalysis {
    const hour = timestamp.getHours();
    const isNighttime = hour >= PHYSIO_INTELLIGENCE_CONFIG.NIGHTTIME_START_HOUR || 
                        hour < PHYSIO_INTELLIGENCE_CONFIG.NIGHTTIME_END_HOUR;

    const timeOfDay = hour >= 5 && hour < 12 ? 'morning' :
                      hour >= 12 && hour < 17 ? 'afternoon' :
                      hour >= 17 && hour < 22 ? 'evening' : 'night';

    // Calculate expected and actual dip
    const daytimeScans = this.scanHistory.filter(s => {
      const h = s.timestamp.getHours();
      return h >= 9 && h < 18;
    });

    const avgDaytimeSBP = daytimeScans.length > 0 
      ? daytimeScans.reduce((sum, s) => sum + s.sbp, 0) / daytimeScans.length 
      : null;
    const avgDaytimeDBP = daytimeScans.length > 0 
      ? daytimeScans.reduce((sum, s) => sum + s.dbp, 0) / daytimeScans.length 
      : null;

    const expectedDip = {
      sbp: (avgDaytimeSBP || currentSBP) * PHYSIO_INTELLIGENCE_CONFIG.EXPECTED_NOCTURNAL_DIP_SBP / 100,
      dbp: (avgDaytimeDBP || currentDBP) * PHYSIO_INTELLIGENCE_CONFIG.EXPECTED_NOCTURNAL_DIP_DBP / 100,
    };

    let actualDip: { sbp: number; dbp: number } | null = null;
    let isDipping: boolean | null = null;
    let nonDipperFlag = false;

    if (isNighttime && avgDaytimeSBP && avgDaytimeDBP) {
      actualDip = {
        sbp: avgDaytimeSBP - currentSBP,
        dbp: avgDaytimeDBP - currentDBP,
      };
      isDipping = actualDip.sbp > expectedDip.sbp * 0.5;
      nonDipperFlag = !isDipping;
    }

    return {
      isNighttime,
      timeOfDay,
      hour,
      expectedDip,
      actualDip,
      isDipping,
      nonDipperFlag,
      reasoning: isNighttime 
        ? (nonDipperFlag 
          ? 'Nocturnal blood pressure is not showing expected dipping pattern.' 
          : 'Nighttime physiology - values evaluated against nocturnal baselines.')
        : 'Daytime measurement - standard baselines applied.',
    };
  }

  // ============= 7️⃣ EARLY INSTABILITY DETECTION =============

  private detectInstability(currentHR: number): InstabilityDetection {
    if (this.scanHistory.length < 3) {
      return {
        isDetected: false,
        type: 'none',
        severity: 'none',
        bpVarianceMetric: 0,
        hrStabilityPreserved: true,
        message: 'Monitoring cardiovascular patterns.',
        trendIndicator: 'stable',
      };
    }

    const recent = this.scanHistory.slice(-5);
    const sbps = recent.map(s => s.sbp);
    const hrs = recent.map(s => s.hr);

    const bpVariance = this.calculateStdDev(sbps);
    const hrVariance = this.calculateStdDev(hrs);

    const hrStabilityPreserved = hrVariance < 5;
    const bpVarianceElevated = bpVariance > PHYSIO_INTELLIGENCE_CONFIG.BP_VARIANCE_THRESHOLD;

    if (bpVarianceElevated && hrStabilityPreserved) {
      // Key rule: BP variance increasing + HR stable = instability flag
      return {
        isDetected: true,
        type: 'bp_variance_increasing',
        severity: bpVariance > 20 ? 'significant' : bpVariance > 15 ? 'moderate' : 'mild',
        bpVarianceMetric: bpVariance,
        hrStabilityPreserved: true,
        message: 'Blood pressure variability is increasing while heart rate remains stable. This may indicate vascular adaptation.',
        trendIndicator: 'emerging',
      };
    }

    if (bpVarianceElevated && !hrStabilityPreserved) {
      return {
        isDetected: true,
        type: 'pattern_emerging',
        severity: 'moderate',
        bpVarianceMetric: bpVariance,
        hrStabilityPreserved: false,
        message: 'Both blood pressure and heart rate showing increased variability.',
        trendIndicator: 'progressing',
      };
    }

    return {
      isDetected: false,
      type: 'none',
      severity: 'none',
      bpVarianceMetric: bpVariance,
      hrStabilityPreserved,
      message: 'Cardiovascular parameters within expected ranges.',
      trendIndicator: 'stable',
    };
  }

  // ============= 8️⃣ CHANGE EXPLANATION ENGINE =============

  private generateChangeExplanation(
    currentSBP: number,
    currentDBP: number,
    currentHR: number
  ): ChangeExplanation | null {
    if (this.scanHistory.length < 2) return null;

    const prev = this.scanHistory[this.scanHistory.length - 2];
    const sbpChange = currentSBP - prev.sbp;
    const dbpChange = currentDBP - prev.dbp;
    const hrChange = currentHR - prev.hr;

    const isSignificantBP = Math.abs(sbpChange) >= PHYSIO_INTELLIGENCE_CONFIG.SIGNIFICANT_BP_CHANGE;
    const isSignificantHR = Math.abs(hrChange) >= PHYSIO_INTELLIGENCE_CONFIG.SIGNIFICANT_HR_CHANGE;

    if (!isSignificantBP && !isSignificantHR) return null;

    // Determine what changed and what stayed stable
    const changingFactors: string[] = [];
    const stableFactors: string[] = [];

    if (Math.abs(sbpChange) > 5) {
      changingFactors.push(`Systolic BP ${sbpChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(sbpChange)} mmHg`);
    } else {
      stableFactors.push('Systolic BP remained stable');
    }

    if (Math.abs(dbpChange) > 5) {
      changingFactors.push(`Diastolic BP ${dbpChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(dbpChange)} mmHg`);
    } else {
      stableFactors.push('Diastolic BP remained stable');
    }

    if (Math.abs(hrChange) > 3) {
      changingFactors.push(`Heart rate ${hrChange > 0 ? 'increased' : 'decreased'} by ${Math.abs(hrChange)} bpm`);
    } else {
      stableFactors.push('Heart rate remained stable');
    }

    // Generate physiological rationale (NEVER use forbidden phrases)
    let physiologicalRationale: string;
    
    if (isSignificantBP && Math.abs(hrChange) < 5) {
      physiologicalRationale = sbpChange > 0 
        ? 'Blood pressure elevation with stable heart rate indicates vascular adaptation. This pattern suggests changes in peripheral resistance rather than cardiac output.'
        : 'Blood pressure reduction with stable heart rate suggests vascular relaxation or improved compliance.';
    } else if (isSignificantBP && isSignificantHR) {
      physiologicalRationale = 'Concurrent changes in blood pressure and heart rate suggest a coordinated cardiovascular response, possibly related to activity, posture, or autonomic state.';
    } else {
      physiologicalRationale = 'Heart rate change observed while blood pressure remains relatively stable, indicating normal cardiovascular regulatory response.';
    }

    return {
      changeType: isSignificantBP ? (sbpChange > 0 ? 'bp_increase' : 'bp_decrease') : 'hr_change',
      magnitude: Math.max(Math.abs(sbpChange), Math.abs(hrChange)),
      explanation: physiologicalRationale,
      stableFactors,
      changingFactors,
      isSignificant: isSignificantBP,
      physiologicalRationale,
    };
  }

  // ============= 9️⃣ VASCULAR AGE INSIGHT =============

  private estimateVascularAge(currentPP: number): VascularAgeInsight | null {
    if (!this.userContext.chronologicalAge || 
        this.scanHistory.length < PHYSIO_INTELLIGENCE_CONFIG.MIN_SCANS_FOR_VASCULAR_AGE) {
      return null;
    }

    const chronoAge = this.userContext.chronologicalAge;
    const pps = this.scanHistory.map(s => s.pulsePressure);
    const avgPP = pps.reduce((a, b) => a + b, 0) / pps.length;
    const ppVariability = this.calculateStdDev(pps);

    // Pulse pressure increases with vascular age (roughly 1 mmHg per year after 40)
    const expectedPPForAge = 35 + Math.max(0, (chronoAge - 40) * 0.6);
    const ppDeviation = avgPP - expectedPPForAge;

    // Estimate vascular age adjustment
    const vascularAgeOffset = Math.round(ppDeviation / 0.6);
    const estimatedVascularAge = Math.max(18, chronoAge + vascularAgeOffset);

    const direction = vascularAgeOffset > 2 ? 'older' : vascularAgeOffset < -2 ? 'younger' : 'same';

    return {
      estimatedVascularAge,
      chronologicalAge: chronoAge,
      difference: vascularAgeOffset,
      direction,
      basedOnScans: this.scanHistory.length,
      isSufficientData: this.scanHistory.length >= PHYSIO_INTELLIGENCE_CONFIG.MIN_SCANS_FOR_VASCULAR_AGE,
      drivers: {
        pulsePressure: avgPP > 50 ? 'contributing' : avgPP < 40 ? 'favorable' : 'neutral',
        bpVariability: ppVariability > 10 ? 'contributing' : 'neutral',
        arteryStiffnessIndex: avgPP / 40, // Simplified index
      },
      interpretation: direction === 'older' 
        ? 'Vascular markers suggest slightly elevated arterial stiffness relative to age.'
        : direction === 'younger'
        ? 'Vascular markers suggest healthy arterial compliance for age.'
        : 'Vascular markers are age-appropriate.',
      disclaimer: 'This is a directional wellness insight based on trends, not a clinical diagnosis. Consult a healthcare provider for cardiovascular assessment.',
    };
  }

  // ============= SUMMARY GENERATION =============

  private generateSummary(
    confidence: PhysiologicalConfidenceResult,
    pulsePressure: PulsePressureAnalysis,
    instability: InstabilityDetection,
    nighttime: NighttimeAnalysis,
    adaptation: AdaptationWindow
  ): PhysiologicalIntelligenceResult['summary'] {
    const keyInsights: string[] = [];
    const warnings: string[] = [];

    // Add relevant insights
    if (confidence.level === 'High' && confidence.factors.bpHrConsistency > 0.8) {
      keyInsights.push('Strong physiological consistency detected');
    }

    if (pulsePressure.isRelevantToSurface) {
      keyInsights.push(pulsePressure.interpretation);
    }

    if (nighttime.isNighttime) {
      keyInsights.push('Nighttime measurement - evaluated against nocturnal baselines');
    }

    if (adaptation.isActive) {
      keyInsights.push(adaptation.reasoning);
    }

    // Add warnings
    if (instability.isDetected) {
      warnings.push(instability.message);
    }

    if (nighttime.nonDipperFlag) {
      warnings.push('Non-dipping pattern detected - consider discussing with your healthcare provider');
    }

    // Generate headline
    let headline: string;
    if (instability.isDetected && instability.severity === 'significant') {
      headline = 'Cardiovascular variability detected';
    } else if (adaptation.isActive) {
      headline = `${adaptation.type.toLowerCase()} adaptation period`;
    } else if (confidence.level === 'High') {
      headline = 'Cardiovascular parameters stable';
    } else {
      headline = 'Cardiovascular patterns being analyzed';
    }

    return {
      headline,
      confidence: confidence.level,
      keyInsights: keyInsights.length > 0 ? keyInsights : ['Monitoring cardiovascular patterns'],
      warnings,
    };
  }

  // ============= UTILITY METHODS =============

  private addToHistory(entry: ScanHistoryEntry): void {
    this.scanHistory.push(entry);
    if (this.scanHistory.length > this.MAX_HISTORY) {
      this.scanHistory.shift();
    }
  }

  private calculateChanges(values: number[]): number[] {
    const changes: number[] = [];
    for (let i = 1; i < values.length; i++) {
      changes.push(values[i] - values[i - 1]);
    }
    return changes;
  }

  private calculateStdDev(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private getTrendDirection(values: number[]): 'up' | 'down' | 'mixed' {
    if (values.length < 2) return 'mixed';
    let ups = 0, downs = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i] > values[i - 1]) ups++;
      else if (values[i] < values[i - 1]) downs++;
    }
    if (ups > downs * 2) return 'up';
    if (downs > ups * 2) return 'down';
    return 'mixed';
  }

  private getStateDescription(state: HemodynamicState): string {
    switch (state) {
      case 'VASCULAR_DOMINANT': return 'Vascular adaptation in progress';
      case 'CARDIAC_DRIVEN': return 'Cardiac-influenced variability';
      case 'TRANSITIONAL': return 'Cardiovascular transition';
      case 'LOW_CONFIDENCE': return 'Signal quality limited';
      case 'STABLE': default: return 'Stable cardiovascular state';
    }
  }

  /**
   * Clear history (e.g., on user change)
   */
  clearHistory(): void {
    this.scanHistory = [];
    this.currentAdaptationWindow = null;
    this.lastAnalysis = null;
  }

  /**
   * Get last analysis result
   */
  getLastAnalysis(): PhysiologicalIntelligenceResult | null {
    return this.lastAnalysis;
  }
}

// Singleton instance
export const physiologicalIntelligenceService = new PhysiologicalIntelligenceService();
