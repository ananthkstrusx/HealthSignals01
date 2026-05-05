/**
 * Circadian Rhythm Node
 * Computes circadian metrics from longitudinal rPPG data
 * 
 * STEP 0 FREEZE: During VitalFusion fix, this node returns timestamps + default dampening only
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult, 
  CircadianDampening,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  computeTemporalStability 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds, ewmaConfig } from './nodeConfig';

// ═══════════════════════════════════════════════════════════════════════════
// STEP 0: FROZEN MODE - Prevents downstream corruption during VitalFusion fix
// Set to false when Circadian Node is ready to be re-enabled
// ═══════════════════════════════════════════════════════════════════════════
const FROZEN_MODE = false;

export interface CircadianInput {
  currentHrv: { rmssd: number; lfHf: number };
  currentHr: number;
  currentRr: number;
  perfusionAmplitude: number;
  scanTimestamp: number;
  historicalData?: {
    timestamps: number[];
    hrvValues: number[];
    hrValues: number[];
    rrValues: number[];
    perfusionValues: number[];
  };
  sqiGlobal: number;
}

export interface CircadianOutput {
  circadianStabilityIndex: { value: number; confidence: number };
  sleepDebtScore: { value: number; confidence: number };
  autonomicPhaseAlignment: { value: number; confidence: number };
  chronotype: 'morning' | 'intermediate' | 'evening' | 'unknown';
  dampingFactors: CircadianDampening;
  currentPhase: 'peak' | 'trough' | 'ascending' | 'descending';
  frozen?: boolean;
  frozenAt?: string;
}

export class CircadianNode implements ProcessingNode<CircadianInput, CircadianOutput> {
  name = 'CircadianNode';
  version = '2.0.0';

  async process(input: CircadianInput, context: NodeContext): Promise<NodeResult<CircadianOutput>> {
    const startTime = performance.now();
    const now = new Date().toISOString();
    
    // ═══════════════════════════════════════════════════════════════════════
    // STEP 0: FROZEN MODE CHECK - Return timestamps + neutral dampening only
    // ═══════════════════════════════════════════════════════════════════════
    if (FROZEN_MODE) {
      return this.createFrozenOutput(input.scanTimestamp, startTime);
    }
    
    // Extract time of day for phase analysis
    const currentHour = new Date(input.scanTimestamp).getHours();
    
    // Compute circadian phase from time of day and physiological signals
    const currentPhase = this.determinePhase(currentHour, input.currentHrv, input.currentHr);
    
    // Compute circadian stability from historical data
    const stabilityIndex = this.computeStabilityIndex(input);
    
    // Estimate sleep debt from HRV patterns and time of day
    const sleepDebtScore = this.computeSleepDebtScore(input, currentHour);
    
    // Compute autonomic phase alignment
    const phaseAlignment = this.computePhaseAlignment(input, currentHour);
    
    // Estimate chronotype from historical patterns
    const chronotype = this.estimateChronotype(input);
    
    // Compute dampening factors based on circadian misalignment
    const dampingFactors = this.computeDampeningFactors(phaseAlignment.value, sleepDebtScore.value);
    
    // Compute confidence based on data availability
    const dataPoints = input.historicalData?.timestamps.length || 0;
    const hasMultipleDays = this.hasMultipleDays(input.historicalData?.timestamps || []);
    
    const confidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: hasMultipleDays ? 0.8 : 0.4,
      physiologicConsistency: phaseAlignment.value,
      crossRoiAgreement: input.sqiGlobal,
    }) * (dataPoints > 10 ? 1 : 0.6);
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        circadianStabilityIndex: { value: stabilityIndex, confidence: confidence * 0.85 },
        sleepDebtScore: { value: sleepDebtScore.value, confidence: sleepDebtScore.confidence * confidence },
        autonomicPhaseAlignment: { value: phaseAlignment.value, confidence: phaseAlignment.confidence * confidence },
        chronotype,
        dampingFactors,
        currentPhase,
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: confidence < nodeConfidenceThresholds.circadian,
        suppressionReason: dataPoints < 5 
          ? 'Insufficient historical data for circadian analysis' 
          : undefined,
      },
    };
  }
  
  /**
   * STEP 0: Create frozen output - timestamps + neutral dampening factors only
   */
  private createFrozenOutput(scanTimestamp: number, startTime: number): NodeResult<CircadianOutput> {
    const now = new Date().toISOString();
    const currentHour = new Date(scanTimestamp).getHours();
    
    // Neutral dampening factors that don't affect downstream calculations
    const neutralDampening: CircadianDampening = {
      stress: 1.0,
      cognitive: 1.0,
      cardiometabolic: 1.0,
    };
    
    return {
      data: {
        circadianStabilityIndex: { value: 0, confidence: 0 },
        sleepDebtScore: { value: 0, confidence: 0 },
        autonomicPhaseAlignment: { value: 0, confidence: 0 },
        chronotype: 'unknown',
        dampingFactors: neutralDampening,
        currentPhase: this.getPhaseFromHour(currentHour),
        frozen: true,
        frozenAt: now,
      },
      confidence: 0,
      uncertainty: 1,
      metadata: {
        processingTimeMs: performance.now() - startTime,
        signalQuality: 0,
        suppressed: true,
        suppressionReason: 'STEP0_FROZEN: Circadian Node frozen during VitalFusion fix',
      },
    };
  }
  
  /**
   * Simple phase determination from hour (used in frozen mode)
   */
  private getPhaseFromHour(hour: number): 'peak' | 'trough' | 'ascending' | 'descending' {
    if (hour >= 10 && hour < 14) return 'peak';
    if (hour >= 2 && hour < 6) return 'trough';
    if (hour >= 6 && hour < 10) return 'ascending';
    return 'descending';
  }

  getRequiredInputs(): string[] {
    return ['currentHrv', 'currentHr', 'currentRr', 'perfusionAmplitude', 'scanTimestamp', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.circadian;
  }

  private determinePhase(
    hour: number,
    hrv: { rmssd: number; lfHf: number },
    hr: number
  ): 'peak' | 'trough' | 'ascending' | 'descending' {
    // Based on typical circadian patterns:
    // Peak alertness: 10-12 and 16-18
    // Trough: 2-6 and 13-15 (post-lunch dip)
    // Ascending: 6-10
    // Descending: 18-2
    
    // Also consider HRV (higher RMSSD in rest periods)
    const restingHrv = hrv.rmssd > 50;
    const elevatedHr = hr > 75;
    
    if (hour >= 6 && hour < 10) {
      return restingHrv ? 'ascending' : 'ascending';
    } else if ((hour >= 10 && hour < 13) || (hour >= 16 && hour < 18)) {
      return elevatedHr ? 'peak' : 'ascending';
    } else if ((hour >= 13 && hour < 16)) {
      return restingHrv ? 'trough' : 'descending';
    } else if ((hour >= 2 && hour < 6)) {
      return 'trough';
    } else {
      return 'descending';
    }
  }

  private computeStabilityIndex(input: CircadianInput): number {
    if (!input.historicalData || input.historicalData.timestamps.length < 5) {
      return 0; // NO static fallback - 0 = no data
    }
    
    // Group readings by hour of day
    const hourlyHrv: Map<number, number[]> = new Map();
    
    for (let i = 0; i < input.historicalData.timestamps.length; i++) {
      const hour = new Date(input.historicalData.timestamps[i]).getHours();
      const hrv = input.historicalData.hrvValues[i];
      
      if (!hourlyHrv.has(hour)) {
        hourlyHrv.set(hour, []);
      }
      hourlyHrv.get(hour)!.push(hrv);
    }
    
    // Check consistency within each hour across days
    let totalConsistency = 0;
    let hourCount = 0;
    
    hourlyHrv.forEach((values) => {
      if (values.length > 1) {
        const stability = computeTemporalStability(values);
        totalConsistency += stability;
        hourCount++;
      }
    });
    
    const avgConsistency = hourCount > 0 ? totalConsistency / hourCount : 0.5;
    return clamp(0, 100, Math.round(avgConsistency * 100));
  }

  private computeSleepDebtScore(input: CircadianInput, currentHour: number): { value: number; confidence: number } {
    // POPULATION-LEVEL sleep debt estimation
    // Works for ALL users regardless of personal calibration
    // Uses physiological signals that apply universally
    
    // Population baseline: ~25 (moderate sleep debt is common)
    let sleepDebt = 25;
    let confidence = 0.6;
    
    // === Morning checks (6-10am) - HRV should be elevated after rest ===
    if (currentHour >= 6 && currentHour < 10) {
      // Population norms: Morning RMSSD should be > 45 for good recovery
      if (input.currentHrv.rmssd < 30) {
        sleepDebt += 30; // Severely low morning HRV = significant sleep debt
      } else if (input.currentHrv.rmssd < 45) {
        sleepDebt += 15; // Moderately low morning HRV
      } else if (input.currentHrv.rmssd > 60) {
        sleepDebt -= 10; // Good morning HRV = less sleep debt
      }
      confidence = 0.8; // Higher confidence in morning readings
    }
    
    // === Elevated resting HR suggests fatigue (population-adjusted) ===
    // Population norm: Resting HR typically 60-75 BPM
    if (input.currentHr > 85) {
      sleepDebt += (input.currentHr - 85) * 0.8; // Significant elevation
    } else if (input.currentHr > 75) {
      sleepDebt += (input.currentHr - 75) * 0.4; // Mild elevation
    }
    
    // === Low perfusion in morning suggests poor circulation from sleep debt ===
    if (currentHour < 12 && input.perfusionAmplitude < 0.4) {
      sleepDebt += 20; // Poor morning perfusion
    } else if (currentHour < 12 && input.perfusionAmplitude < 0.6) {
      sleepDebt += 10;
    }
    
    // === High LF/HF in morning suggests stress/poor recovery ===
    // Population norm: Morning LF/HF should be < 1.5 for good recovery
    if (currentHour < 12 && input.currentHrv.lfHf > 2.5) {
      sleepDebt += 15; // High sympathetic tone = poor recovery
    } else if (currentHour < 12 && input.currentHrv.lfHf > 2.0) {
      sleepDebt += 8;
    }
    
    // === Late night readings (11pm-5am) suggest sleep disruption ===
    if (currentHour >= 23 || currentHour < 5) {
      // Being awake during these hours suggests sleep debt
      sleepDebt += 10;
      confidence = 0.7;
    }
    
    return { value: clamp(0, 100, Math.round(sleepDebt)), confidence };
  }

  private computePhaseAlignment(input: CircadianInput, currentHour: number): { value: number; confidence: number } {
    // Check if current physiology matches expected phase
    
    // Expected patterns by time of day
    const expectedPatterns: Record<string, { hrRange: [number, number]; hrvMin: number; lfHfRange: [number, number] }> = {
      morning: { hrRange: [60, 75], hrvMin: 45, lfHfRange: [0.8, 1.5] },
      midday: { hrRange: [65, 85], hrvMin: 35, lfHfRange: [1.0, 2.0] },
      afternoon: { hrRange: [65, 80], hrvMin: 35, lfHfRange: [1.0, 2.0] },
      evening: { hrRange: [60, 75], hrvMin: 40, lfHfRange: [0.8, 1.5] },
      night: { hrRange: [55, 70], hrvMin: 50, lfHfRange: [0.5, 1.2] },
    };
    
    let period: string;
    if (currentHour >= 6 && currentHour < 10) period = 'morning';
    else if (currentHour >= 10 && currentHour < 14) period = 'midday';
    else if (currentHour >= 14 && currentHour < 18) period = 'afternoon';
    else if (currentHour >= 18 && currentHour < 22) period = 'evening';
    else period = 'night';
    
    const expected = expectedPatterns[period];
    
    let alignment = 0;
    
    // HR alignment
    if (input.currentHr >= expected.hrRange[0] && input.currentHr <= expected.hrRange[1]) {
      alignment += 0.35;
    } else {
      const hrDist = Math.min(
        Math.abs(input.currentHr - expected.hrRange[0]),
        Math.abs(input.currentHr - expected.hrRange[1])
      );
      alignment += Math.max(0, 0.35 - hrDist * 0.02);
    }
    
    // HRV alignment
    if (input.currentHrv.rmssd >= expected.hrvMin) {
      alignment += 0.35;
    } else {
      alignment += (input.currentHrv.rmssd / expected.hrvMin) * 0.35;
    }
    
    // LF/HF alignment
    if (input.currentHrv.lfHf >= expected.lfHfRange[0] && input.currentHrv.lfHf <= expected.lfHfRange[1]) {
      alignment += 0.30;
    } else {
      alignment += 0.15;
    }
    
    return { value: clamp(0, 1, alignment), confidence: 0.7 };
  }

  private estimateChronotype(input: CircadianInput): 'morning' | 'intermediate' | 'evening' | 'unknown' {
    if (!input.historicalData || input.historicalData.timestamps.length < 10) {
      return 'unknown';
    }
    
    // Analyze when HRV peaks occur
    const morningHrvs: number[] = [];
    const eveningHrvs: number[] = [];
    
    for (let i = 0; i < input.historicalData.timestamps.length; i++) {
      const hour = new Date(input.historicalData.timestamps[i]).getHours();
      const hrv = input.historicalData.hrvValues[i];
      
      if (hour >= 6 && hour < 10) {
        morningHrvs.push(hrv);
      } else if (hour >= 20 && hour < 24) {
        eveningHrvs.push(hrv);
      }
    }
    
    if (morningHrvs.length < 3 || eveningHrvs.length < 3) {
      return 'unknown';
    }
    
    const avgMorningHrv = morningHrvs.reduce((a, b) => a + b, 0) / morningHrvs.length;
    const avgEveningHrv = eveningHrvs.reduce((a, b) => a + b, 0) / eveningHrvs.length;
    
    // Higher morning HRV suggests morning chronotype
    if (avgMorningHrv > avgEveningHrv * 1.2) {
      return 'morning';
    } else if (avgEveningHrv > avgMorningHrv * 1.2) {
      return 'evening';
    }
    
    return 'intermediate';
  }

  private computeDampeningFactors(phaseAlignment: number, sleepDebt: number): CircadianDampening {
    // Lower alignment and higher sleep debt = more dampening
    const alignmentFactor = 0.5 + phaseAlignment * 0.5; // 0.5 to 1.0
    const sleepFactor = 1 - (sleepDebt / 200); // 0.5 to 1.0
    
    const baseDampening = alignmentFactor * sleepFactor;
    
    return {
      stress: clamp(0.5, 1, baseDampening * 0.9),
      cognitive: clamp(0.5, 1, baseDampening * 0.85),
      cardiometabolic: clamp(0.5, 1, baseDampening * 0.95),
    };
  }

  private hasMultipleDays(timestamps: number[]): boolean {
    if (timestamps.length < 2) return false;
    
    const days = new Set(
      timestamps.map(t => new Date(t).toDateString())
    );
    
    return days.size >= 2;
  }
}
