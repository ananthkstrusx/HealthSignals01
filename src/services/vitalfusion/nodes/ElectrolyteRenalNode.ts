/**
 * Electrolyte and Renal Proxy Node (rPPG-GATED)
 * Estimates electrolyte balance and renal function with hydration gate
 * 
 * INTEGRATED: SpectraSense 2.0 PEFs with:
 * - 6-month validity window for all parameters
 * - Tier-based output (1, 1.5, 2, 3)
 * - Timestamps on all outputs
 * - NO population fallback for missing lab baselines
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  computeHydrationGatedConfidence 
} from './SignalConfidenceCalculator';
import { 
  nodeConfidenceThresholds, 
  hydrationGateThreshold, 
  electrolyteBands, 
  renalBands 
} from './nodeConfig';

// SpectraSense 2.0 imports
import { 
  PEF_Sodium, 
  PEF_Potassium,
  PEF_Hydration 
} from '../spectraSense/pef/electrolytePEF';
import { 
  PEF_Creatinine, 
  PEF_Urea, 
  PEF_eGFR 
} from '../spectraSense/pef/renalPEF';
import { getDaysSinceBaseline } from '../spectraSense/baselineGovernor';
import { 
  SpectraSenseOutput, 
  OutputTier,
  RiskBand 
} from '../spectraSense/pefRegistry';
import { secureLog } from '@/utils/secureLogger';

// Lab Governance v1.1.0 imports
import { 
  applyLabGovernance, 
  UnifiedLabContext, 
  LabAnchoredParameter,
  LabGovernanceResult 
} from '../spectraSense/labGovernance';

export interface ElectrolyteRenalInput {
  perfusionIndex: number;
  hrv: { rmssd: number; lfHf: number };
  rr: number;
  pulseAmplitude: number;
  spo2: number;
  spo2Variability: number;
  hr: number;
  fatigue?: number;
  sqiGlobal: number;
  sqiPerRoi: Record<string, number>;
}

// SpectraSense 2.0 enhanced output
export interface SpectraSenseElectrolyteOutput {
  tier: OutputTier;
  value: number | null;
  riskBand: RiskBand | 'low' | 'normal' | 'high' | 'elevated';
  confidence: number;
  measuredAt?: string;
  baselineMeasured?: string;
  advisory?: string;
  warning?: string;
  message?: string;
  isEstimate: boolean;
}

export interface ElectrolyteRenalOutput {
  hydrationIndex: SpectraSenseElectrolyteOutput;
  electrolytes: {
    sodium: SpectraSenseElectrolyteOutput;
    potassium: SpectraSenseElectrolyteOutput;
    chloride: SpectraSenseElectrolyteOutput;
    calcium?: SpectraSenseElectrolyteOutput;
    magnesium?: SpectraSenseElectrolyteOutput;
  };
  renal: {
    creatinineRisk: SpectraSenseElectrolyteOutput;
    ureaRisk: SpectraSenseElectrolyteOutput;
    egfrEstimate?: SpectraSenseElectrolyteOutput;
  };
  gateStatus: 'passed' | 'marginal' | 'failed';
  // Lab Governance v1.1.0 results
  governance?: {
    electrolytes: {
      sodium: LabGovernanceResult;
      potassium: LabGovernanceResult;
      chloride: LabGovernanceResult;
      calcium: LabGovernanceResult;
      magnesium: LabGovernanceResult;
    };
    renal: {
      creatinine: LabGovernanceResult;
      bun: LabGovernanceResult;
      egfr: LabGovernanceResult;
    };
  };
  // Legacy compatibility
  hydrationIndexLegacy?: { value: number; confidence: number };
}

export class ElectrolyteRenalNode implements ProcessingNode<ElectrolyteRenalInput, ElectrolyteRenalOutput> {
  name = 'ElectrolyteRenalNode';
  version = '3.0.0'; // SpectraSense 2.0 integration

  async process(input: ElectrolyteRenalInput, context: NodeContext): Promise<NodeResult<ElectrolyteRenalOutput>> {
    const startTime = performance.now();
    const now = new Date().toISOString();
    
    secureLog.log('🧂 ElectrolyteRenalNode: Starting SpectraSense 2.0 processing');
    
    const isDiabetic = context.calibrationState?.isDiabetic ?? false;
    
    // STEP 1: Compute Hydration Index (MANDATORY GATE)
    const hydrationValue = this.computeHydrationValue(input);
    const hydrationGatePassed = hydrationValue >= 55;
    const gateStatus = this.evaluateGate(input.sqiGlobal * (hydrationValue / 100));
    
    secureLog.log(`🧂 Hydration: ${hydrationValue}%, gate: ${gateStatus}`);
    
    // Base PEF input
    const pefInput = {
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      hydrationIndex: hydrationValue,
      sqiGlobal: input.sqiGlobal,
      spo2: input.spo2,
      spo2Variability: input.spo2Variability,
      pulseAmplitude: input.pulseAmplitude,
      rr: input.rr,
    };
    
    // ════════════════════════════════════════════════════════════════════════
    // HYDRATION - Always Tier 1 (signal-derived)
    // ════════════════════════════════════════════════════════════════════════
    const hydrationResult = PEF_Hydration(pefInput, {
      userId: context.userId ?? '',
      isDiabetic,
      hasLabBaseline: true, // Hydration doesn't need lab
      baselineAge: null,
      baselineValue: null,
      baselineSource: null,
      timestamp: now,
      hydrationGatePassed: true,
    });
    
    // ════════════════════════════════════════════════════════════════════════
    // SODIUM - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const sodiumLabAnchor = context.calibrationState?.labAnchors?.sodium;
    const sodiumBaseline = context.calibrationState?.baselines?.sodiumBaseline;
    const hasSodiumLab = !!(sodiumLabAnchor || sodiumBaseline);
    
    const sodiumContext = {
      userId: context.userId ?? '',
      isDiabetic,
      hasLabBaseline: hasSodiumLab,
      baselineAge: getDaysSinceBaseline(
        sodiumLabAnchor?.date || context.calibrationState?.lastCalibrationDate
      ),
      baselineValue: sodiumBaseline ?? null,
      baselineSource: hasSodiumLab ? 'DIAGNOSTIC_MEASURED' as const : null,
      timestamp: now,
      calibrationBaseline: sodiumBaseline,
      // CRITICAL: Create labAnchor from baselines if labAnchors.sodium is missing
      labAnchor: sodiumLabAnchor ? {
        value: sodiumLabAnchor.value,
        date: sodiumLabAnchor.date ?? now,
      } : sodiumBaseline ? {
        value: sodiumBaseline,
        date: context.calibrationState?.lastCalibrationDate ?? now,
      } : undefined,
      hydrationGatePassed,
    };
    
    const sodiumResult = PEF_Sodium(pefInput, sodiumContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // POTASSIUM - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const potassiumLabAnchor = context.calibrationState?.labAnchors?.potassium;
    const potassiumBaseline = context.calibrationState?.baselines?.potassiumBaseline;
    const hasPotassiumLab = !!(potassiumLabAnchor || potassiumBaseline);
    
    const potassiumContext = {
      ...sodiumContext,
      hasLabBaseline: hasPotassiumLab,
      baselineAge: getDaysSinceBaseline(
        potassiumLabAnchor?.date || context.calibrationState?.lastCalibrationDate
      ),
      baselineValue: potassiumBaseline ?? null,
      calibrationBaseline: potassiumBaseline,
      labAnchor: potassiumLabAnchor ? {
        value: potassiumLabAnchor.value,
        date: potassiumLabAnchor.date ?? now,
      } : potassiumBaseline ? {
        value: potassiumBaseline,
        date: context.calibrationState?.lastCalibrationDate ?? now,
      } : undefined,
    };
    
    const potassiumResult = PEF_Potassium(pefInput, potassiumContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // CHLORIDE - Derived from sodium (follows sodium, Na - 38)
    // ════════════════════════════════════════════════════════════════════════
    const chlorideResult = this.computeChlorideFromSodium(sodiumResult, context, now);
    
    // ════════════════════════════════════════════════════════════════════════
    // CREATININE - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const creatinineLabAnchor = context.calibrationState?.labAnchors?.creatinine;
    const creatinineBaseline = context.calibrationState?.baselines?.creatinineBaseline;
    const hasCreatinineLab = !!(creatinineLabAnchor || creatinineBaseline);
    
    const creatinineContext = {
      ...sodiumContext,
      hasLabBaseline: hasCreatinineLab,
      baselineAge: getDaysSinceBaseline(
        creatinineLabAnchor?.date || context.calibrationState?.lastCalibrationDate
      ),
      baselineValue: creatinineBaseline ?? null,
      calibrationBaseline: creatinineBaseline,
      labAnchor: creatinineLabAnchor ? {
        value: creatinineLabAnchor.value,
        date: creatinineLabAnchor.date ?? now,
      } : creatinineBaseline ? {
        value: creatinineBaseline,
        date: context.calibrationState?.lastCalibrationDate ?? now,
      } : undefined,
      demographics: context.calibrationState?.demographics,
    };
    
    const creatinineResult = PEF_Creatinine(pefInput, creatinineContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // UREA - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const ureaLabAnchor = context.calibrationState?.labAnchors?.urea;
    const ureaBaseline = context.calibrationState?.baselines?.ureaBaseline;
    const hasUreaLab = !!(ureaLabAnchor || ureaBaseline);
    
    const ureaContext = {
      ...creatinineContext,
      hasLabBaseline: hasUreaLab,
      baselineAge: getDaysSinceBaseline(
        ureaLabAnchor?.date || context.calibrationState?.lastCalibrationDate
      ),
      baselineValue: ureaBaseline ?? null,
      calibrationBaseline: ureaBaseline,
      labAnchor: ureaLabAnchor ? {
        value: ureaLabAnchor.value,
        date: ureaLabAnchor.date ?? now,
      } : ureaBaseline ? {
        value: ureaBaseline,
        date: context.calibrationState?.lastCalibrationDate ?? now,
      } : undefined,
    };
    
    const ureaResult = PEF_Urea(pefInput, ureaContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // eGFR - Computed from creatinine when Tier 1/1.5
    // ════════════════════════════════════════════════════════════════════════
    const egfrResult = PEF_eGFR(creatinineResult, creatinineContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // LAB GOVERNANCE v1.1.0 - Apply unified lab baseline and risk governance
    // ════════════════════════════════════════════════════════════════════════
    const labGovernanceContext: UnifiedLabContext = {
      userId: context.userId ?? '',
      calibrationState: context.calibrationState,
      isDiabetic,
      timestamp: now,
    };
    
    // Build rPPG signals input for risk stratification
    const rppgSignals = {
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      hydrationIndex: hydrationValue,
      spo2: input.spo2,
      spo2Variability: input.spo2Variability,
      sqiGlobal: input.sqiGlobal,
    };
    
    // Apply lab governance to electrolyte parameters
    const sodiumGovernance = applyLabGovernance('NA', labGovernanceContext, rppgSignals);
    const potassiumGovernance = applyLabGovernance('K', labGovernanceContext, rppgSignals);
    const chlorideGovernance = applyLabGovernance('CL', labGovernanceContext, rppgSignals);
    const calciumGovernance = applyLabGovernance('CA', labGovernanceContext, rppgSignals);
    const magnesiumGovernance = applyLabGovernance('MG', labGovernanceContext, rppgSignals);
    
    // Apply lab governance to renal parameters
    const creatinineGovernance = applyLabGovernance('CREATININE', labGovernanceContext, rppgSignals);
    const bunGovernance = applyLabGovernance('BUN', labGovernanceContext, rppgSignals);
    const egfrGovernance = applyLabGovernance('EGFR', labGovernanceContext, rppgSignals);
    
    secureLog.log('🔬 Lab Governance applied to electrolyte/renal parameters', {
      sodiumTier: sodiumGovernance.displayTier,
      potassiumTier: potassiumGovernance.displayTier,
      creatinineTier: creatinineGovernance.displayTier,
      egfrTier: egfrGovernance.displayTier,
    });
    
    // Compute overall confidence
    const baseConfidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: this.computeSignalStability(input),
      physiologicConsistency: this.checkPhysiologicConsistency(input),
      crossRoiAgreement: this.computeCrossFeatureAgreement(input),
    });
    
    const confidence = computeHydrationGatedConfidence(
      baseConfidence,
      hydrationValue,
      input.sqiGlobal
    );
    
    const processingTimeMs = performance.now() - startTime;
    
    secureLog.log(`🧂 ElectrolyteRenalNode: Complete - Na Tier ${sodiumResult.tier}, K Tier ${potassiumResult.tier}, Creat Tier ${creatinineResult.tier}`);
    
    return {
      data: {
        hydrationIndex: this.mapToOutput(hydrationResult),
        electrolytes: {
          sodium: this.mapToOutput(sodiumResult),
          potassium: this.mapToOutput(potassiumResult),
          chloride: chlorideResult,
        },
        renal: {
          creatinineRisk: this.mapToOutput(creatinineResult),
          ureaRisk: this.mapToOutput(ureaResult),
          egfrEstimate: egfrResult ? this.mapToOutput(egfrResult) : undefined,
        },
        gateStatus,
        // Lab Governance v1.1.0 results
        governance: {
          electrolytes: {
            sodium: sodiumGovernance,
            potassium: potassiumGovernance,
            chloride: chlorideGovernance,
            calcium: calciumGovernance,
            magnesium: magnesiumGovernance,
          },
          renal: {
            creatinine: creatinineGovernance,
            bun: bunGovernance,
            egfr: egfrGovernance,
          },
        },
        // Legacy compatibility
        hydrationIndexLegacy: { value: hydrationValue, confidence },
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: gateStatus === 'failed' || confidence < nodeConfidenceThresholds.electrolyteRenal,
        suppressionReason: gateStatus === 'failed' 
          ? 'Hydration gate failed - insufficient signal quality for electrolyte estimation'
          : undefined,
        spectraSenseVersion: '2.0.0',
        tiers: {
          sodium: sodiumResult.tier,
          potassium: potassiumResult.tier,
          creatinine: creatinineResult.tier,
          urea: ureaResult.tier,
          egfr: egfrResult?.tier ?? null,
        },
      },
    };
  }

  private mapToOutput(result: SpectraSenseOutput<number>): SpectraSenseElectrolyteOutput {
    return {
      tier: result.tier,
      value: result.value,
      riskBand: result.riskBand,
      confidence: result.confidence,
      measuredAt: 'measuredAt' in result ? result.measuredAt : ('assessedAt' in result ? result.assessedAt : undefined),
      baselineMeasured: 'baselineMeasured' in result ? result.baselineMeasured : undefined,
      advisory: 'advisory' in result ? result.advisory : undefined,
      warning: 'warning' in result ? result.warning : undefined,
      message: 'message' in result ? result.message : undefined,
      isEstimate: result.isEstimate,
    };
  }

  private computeChlorideFromSodium(
    sodiumResult: SpectraSenseOutput<number>,
    context: NodeContext,
    now: string
  ): SpectraSenseElectrolyteOutput {
    // Chloride follows sodium (Na - 38 ± 2)
    if (sodiumResult.tier === 3 || sodiumResult.value === null) {
      return {
        tier: 3,
        value: null,
        riskBand: 'moderate',
        confidence: 0.50,
        measuredAt: now,
        message: 'Lab baseline required for numeric estimate',
        isEstimate: true,
      };
    }
    
    const chlorideValue = Math.round(sodiumResult.value - 38);
    const clampedChloride = Math.max(96, Math.min(110, chlorideValue));
    const riskBand = clampedChloride < 98 ? 'low' : clampedChloride > 106 ? 'high' : 'normal';
    
    return {
      tier: sodiumResult.tier,
      value: clampedChloride,
      riskBand,
      confidence: sodiumResult.confidence * 0.9,
      measuredAt: 'measuredAt' in sodiumResult ? sodiumResult.measuredAt : now,
      baselineMeasured: 'baselineMeasured' in sodiumResult ? sodiumResult.baselineMeasured : undefined,
      advisory: 'advisory' in sodiumResult ? sodiumResult.advisory : undefined,
      warning: 'warning' in sodiumResult ? sodiumResult.warning : undefined,
      isEstimate: true,
    };
  }

  private computeHydrationValue(input: ElectrolyteRenalInput): number {
    const HYDRATION_BASELINE = 75;
    const HYDRATION_FLOOR = 55; // SpectraSense floor
    const HYDRATION_CEILING = 95;
    
    let hydration = HYDRATION_BASELINE;
    
    // Perfusion contribution (max ±4 points)
    const perfusionEffect = clamp(-4, 4, (input.perfusionIndex - 0.5) * 8);
    hydration += perfusionEffect;
    
    // HRV contribution (max ±3 points)
    const hrvEffect = clamp(-3, 3, (input.hrv.rmssd - 40) / 60 * 3);
    hydration += hrvEffect;
    
    // RR contribution (max ±2 points)
    const rrNormalized = Math.abs(input.rr - 16) < 4 ? 1 : -0.5;
    const rrEffect = clamp(-2, 2, rrNormalized);
    hydration += rrEffect;
    
    // Pulse amplitude contribution (max ±2 points)
    const pulseEffect = clamp(-2, 2, (input.pulseAmplitude - 0.7) * 3);
    hydration += pulseEffect;
    
    // HR contribution (max ±1 point)
    const hrEffect = clamp(-1, 1, (75 - input.hr) * 0.04);
    hydration += hrEffect;
    
    // SpO2 bonus
    if (input.spo2 >= 97) {
      hydration += 6;
    } else if (input.spo2 >= 95) {
      hydration += 4;
    } else if (input.spo2 >= 93) {
      hydration += 2;
    }
    
    return clamp(HYDRATION_FLOOR, HYDRATION_CEILING, Math.round(hydration));
  }

  getRequiredInputs(): string[] {
    return ['perfusionIndex', 'hrv', 'rr', 'pulseAmplitude', 'spo2', 'spo2Variability', 'hr', 'sqiGlobal', 'sqiPerRoi'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.electrolyteRenal;
  }

  private evaluateGate(hydrationConfidence: number): 'passed' | 'marginal' | 'failed' {
    if (hydrationConfidence >= hydrationGateThreshold) {
      return 'passed';
    } else if (hydrationConfidence >= hydrationGateThreshold * 0.7) {
      return 'marginal';
    }
    return 'failed';
  }

  private computeSignalStability(input: ElectrolyteRenalInput): number {
    return clamp(0, 1, input.perfusionIndex * 0.4 + input.sqiGlobal * 0.6);
  }

  private checkPhysiologicConsistency(input: ElectrolyteRenalInput): number {
    const hrConsistent = input.hr > 50 && input.hr < 120;
    const spo2Consistent = input.spo2 > 90 && input.spo2 < 100;
    const rrConsistent = input.rr > 8 && input.rr < 25;
    
    let score = 0;
    if (hrConsistent) score += 0.33;
    if (spo2Consistent) score += 0.34;
    if (rrConsistent) score += 0.33;
    
    return score;
  }

  private computeCrossFeatureAgreement(input: ElectrolyteRenalInput): number {
    const roiValues = Object.values(input.sqiPerRoi);
    if (roiValues.length < 2) return input.sqiGlobal;
    
    const mean = roiValues.reduce((a, b) => a + b, 0) / roiValues.length;
    const variance = roiValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / roiValues.length;
    const cv = variance > 0 ? Math.sqrt(variance) / mean : 0;
    
    return clamp(0, 1, 1 - cv);
  }

  private checkHydrationConsistency(input: ElectrolyteRenalInput): number {
    const perfusionOk = input.perfusionIndex > 0.3 && input.perfusionIndex < 1.5;
    const hrvOk = input.hrv.rmssd > 10 && input.hrv.rmssd < 150;
    const rrOk = input.rr > 8 && input.rr < 25;
    
    let score = 0;
    if (perfusionOk) score += 0.4;
    if (hrvOk) score += 0.35;
    if (rrOk) score += 0.25;
    
    return score;
  }
}
