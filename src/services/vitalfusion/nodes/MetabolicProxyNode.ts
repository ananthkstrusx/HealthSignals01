/**
 * Metabolic Proxy Node
 * Estimates glucose and HbA1c using SpectraSense 2.0 tier-based approach
 * 
 * INTEGRATED: SpectraSense 2.0 PEFs with:
 * - 6-month validity window for all parameters
 * - 24-hour validity for diabetic glucose
 * - Timestamps on all outputs
 * - Tier-based output (1, 1.5, 2, 3)
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  computeTemporalStability 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds, ewmaConfig } from './nodeConfig';

// SpectraSense 2.0 imports
import { 
  PEF_Glucose, 
  PEF_HbA1c, 
  PEF_Hemoglobin, 
  PEF_Cholesterol 
} from '../spectraSense/pef/metabolicPEF';
import { 
  getOutputTier, 
  getBaselineStatus,
  getDaysSinceBaseline 
} from '../spectraSense/baselineGovernor';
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

export interface MetabolicProxyInput {
  perfusionIndex: number;
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  temperatureOffset: number;
  sqiGlobal: number;
  historicalGlucose?: number[];
  hydrationIndex?: number;
  spo2?: number;
  spo2Variability?: number;
}

// SpectraSense 2.0 enhanced output
export interface SpectraSenseMetabolicOutput {
  tier: OutputTier;
  value: number | null;
  riskBand: RiskBand;
  confidence: number;
  measuredAt?: string;
  baselineMeasured?: string;
  advisory?: string;
  warning?: string;
  message?: string;
  isEstimate: boolean;
}

export interface MetabolicProxyOutput {
  glucose: SpectraSenseMetabolicOutput;
  hbA1c: SpectraSenseMetabolicOutput;
  hemoglobin?: SpectraSenseMetabolicOutput;
  cholesterol?: SpectraSenseMetabolicOutput;
  fastingState: 'unknown' | 'fasting' | 'postprandial';
  // Lab Governance v1.1.0 results
  governance?: {
    glucose: LabGovernanceResult;
    hba1c: LabGovernanceResult;
    hemoglobin: LabGovernanceResult;
    cholesterol: LabGovernanceResult;
  };
  // Legacy compatibility
  glucoseLegacy?: { value: number; range: [number, number]; confidence: number };
  hbA1cLegacy?: { value: number; ewmaTrend: number; confidence: number };
}

export class MetabolicProxyNode implements ProcessingNode<MetabolicProxyInput, MetabolicProxyOutput> {
  name = 'MetabolicProxyNode';
  version = '3.0.0'; // SpectraSense 2.0 integration

  private glucoseHistory: number[] = [];

  async process(input: MetabolicProxyInput, context: NodeContext): Promise<NodeResult<MetabolicProxyOutput>> {
    const startTime = performance.now();
    const now = new Date().toISOString();
    
    secureLog.log('🍬 MetabolicProxyNode: Starting SpectraSense 2.0 processing');
    
    // Determine fasting state from context
    const fastingState = this.determineFastingState(context);
    
    // Check diabetic status from calibration context
    const isDiabetic = context.calibrationState?.isDiabetic ?? false;
    
    // Build PEF context
    const pefContext = {
      userId: context.userId ?? '',
      isDiabetic,
      hasLabBaseline: !!(
        context.calibrationState?.hasLabCalibration ||
        context.calibrationState?.labAnchors?.glucose ||
        (context.calibrationState?.calibrationConfidence ?? 0) >= 0.85
      ),
      baselineAge: getDaysSinceBaseline(context.calibrationState?.labAnchors?.glucose?.date ?? context.calibrationState?.lastCalibrationDate),
      baselineValue: context.calibrationState?.baselines?.glucoseBaseline ?? null,
      baselineSource: context.calibrationState?.hasLabCalibration ? 'DIAGNOSTIC_MEASURED' as const : null,
      timestamp: now,
      calibrationBaseline: context.calibrationState?.baselines?.glucoseBaseline,
      labAnchor: context.calibrationState?.labAnchors?.glucose ? {
        value: context.calibrationState.labAnchors.glucose.value,
        date: context.calibrationState.labAnchors.glucose.date ?? now,
      } : undefined,
    };
    
    secureLog.log('🍬 PEF context:', { isDiabetic, hasLabBaseline: pefContext.hasLabBaseline, baselineAge: pefContext.baselineAge });
    
    // ════════════════════════════════════════════════════════════════════════
    // GLUCOSE - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const glucoseResult = PEF_Glucose({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      sqiGlobal: input.sqiGlobal,
      hydrationIndex: input.hydrationIndex ?? 75,
      spo2: input.spo2 ?? 97,
      spo2Variability: input.spo2Variability ?? 0.01,
    }, pefContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // HbA1c - SpectraSense 2.0 PEF
    // ════════════════════════════════════════════════════════════════════════
    const hba1cContext = {
      ...pefContext,
      hasLabBaseline: !!(
        context.calibrationState?.hasLabCalibration ||
        context.calibrationState?.labAnchors?.hbA1c ||
        context.calibrationState?.baselines?.hba1cBaseline
      ),
      calibrationBaseline: context.calibrationState?.baselines?.hba1cBaseline,
      labAnchor: context.calibrationState?.labAnchors?.hbA1c ? {
        value: context.calibrationState.labAnchors.hbA1c.value,
        date: context.calibrationState.labAnchors.hbA1c.date ?? now,
      } : undefined,
    };
    
    const hba1cResult = PEF_HbA1c({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      sqiGlobal: input.sqiGlobal,
      hydrationIndex: input.hydrationIndex ?? 75,
      spo2: input.spo2 ?? 97,
      spo2Variability: input.spo2Variability ?? 0.01,
    }, hba1cContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // HEMOGLOBIN - SpectraSense 2.0 PEF (optional)
    // ════════════════════════════════════════════════════════════════════════
    const hemoglobinContext = {
      ...pefContext,
      hasLabBaseline: !!(
        context.calibrationState?.labAnchors?.hemoglobin ||
        context.calibrationState?.baselines?.hemoglobinBaseline
      ),
      calibrationBaseline: context.calibrationState?.baselines?.hemoglobinBaseline,
      labAnchor: context.calibrationState?.labAnchors?.hemoglobin ? {
        value: context.calibrationState.labAnchors.hemoglobin.value,
        date: context.calibrationState.labAnchors.hemoglobin.date ?? now,
      } : undefined,
    };
    
    const hemoglobinResult = PEF_Hemoglobin({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      sqiGlobal: input.sqiGlobal,
      hydrationIndex: input.hydrationIndex ?? 75,
      spo2: input.spo2 ?? 97,
      spo2Variability: input.spo2Variability ?? 0.01,
    }, hemoglobinContext);
    
    // ════════════════════════════════════════════════════════════════════════
    // CHOLESTEROL - SpectraSense 2.0 PEF (optional)
    // ════════════════════════════════════════════════════════════════════════
    const cholesterolContext = {
      ...pefContext,
      hasLabBaseline: !!(
        context.calibrationState?.labAnchors?.cholesterol ||
        context.calibrationState?.baselines?.cholesterolBaseline
      ),
      calibrationBaseline: context.calibrationState?.baselines?.cholesterolBaseline,
      labAnchor: context.calibrationState?.labAnchors?.cholesterol ? {
        value: context.calibrationState.labAnchors.cholesterol.value,
        date: context.calibrationState.labAnchors.cholesterol.date ?? now,
      } : undefined,
    };
    
    const cholesterolResult = PEF_Cholesterol({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      sqiGlobal: input.sqiGlobal,
      hydrationIndex: input.hydrationIndex ?? 75,
      spo2: input.spo2 ?? 97,
      spo2Variability: input.spo2Variability ?? 0.01,
    }, cholesterolContext);
    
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
      hydrationIndex: input.hydrationIndex ?? 75,
      spo2: input.spo2 ?? 97,
      spo2Variability: input.spo2Variability ?? 0.01,
      sqiGlobal: input.sqiGlobal,
    };
    
    // Apply lab governance to metabolic parameters
    const glucoseGovernance = applyLabGovernance('GLUCOSE', labGovernanceContext, rppgSignals);
    const hba1cGovernance = applyLabGovernance('HBA1C', labGovernanceContext, rppgSignals);
    const hemoglobinGovernance = applyLabGovernance('HB', labGovernanceContext, rppgSignals);
    const cholesterolGovernance = applyLabGovernance('CHOLESTEROL', labGovernanceContext, rppgSignals);
    
    secureLog.log('🔬 Lab Governance applied to metabolic parameters', {
      glucoseTier: glucoseGovernance.displayTier,
      hba1cTier: hba1cGovernance.displayTier,
      hemoglobinTier: hemoglobinGovernance.displayTier,
      cholesterolTier: cholesterolGovernance.displayTier,
    });
    
    // Update glucose history for trend tracking
    if (glucoseResult.value !== null) {
      this.glucoseHistory.push(glucoseResult.value);
      if (this.glucoseHistory.length > 100) {
        this.glucoseHistory = this.glucoseHistory.slice(-100);
      }
    }
    
    // Compute overall confidence
    const trendConsistency = computeTemporalStability(this.glucoseHistory);
    const rppgStability = clamp(0, 1, input.sqiGlobal);
    
    const confidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: trendConsistency,
      physiologicConsistency: glucoseResult.value && hba1cResult.value 
        ? this.checkPhysiologicConsistency(glucoseResult.value, hba1cResult.value) 
        : 0.5,
      crossRoiAgreement: rppgStability,
    });
    
    const processingTimeMs = performance.now() - startTime;
    
    secureLog.log(`🍬 MetabolicProxyNode: Complete - Glucose Tier ${glucoseResult.tier}, HbA1c Tier ${hba1cResult.tier}`);
    
    return {
      data: {
        glucose: this.mapToOutput(glucoseResult),
        hbA1c: this.mapToOutput(hba1cResult),
        hemoglobin: this.mapToOutput(hemoglobinResult),
        cholesterol: this.mapToOutput(cholesterolResult),
        fastingState,
        // Lab Governance v1.1.0 results
        governance: {
          glucose: glucoseGovernance,
          hba1c: hba1cGovernance,
          hemoglobin: hemoglobinGovernance,
          cholesterol: cholesterolGovernance,
        },
        // Legacy compatibility
        glucoseLegacy: glucoseResult.value !== null ? {
          value: glucoseResult.value,
          range: [
            clamp(50, 400, glucoseResult.value - 10),
            clamp(50, 400, glucoseResult.value + 10),
          ],
          confidence: glucoseResult.confidence,
        } : undefined,
        hbA1cLegacy: hba1cResult.value !== null ? {
          value: hba1cResult.value,
          ewmaTrend: 0,
          confidence: hba1cResult.confidence,
        } : undefined,
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: confidence < nodeConfidenceThresholds.metabolicProxy,
        suppressionReason: confidence < nodeConfidenceThresholds.metabolicProxy 
          ? 'Insufficient signal quality for metabolic estimation' 
          : undefined,
        spectraSenseVersion: '2.0.0',
        tiers: {
          glucose: glucoseResult.tier,
          hba1c: hba1cResult.tier,
          hemoglobin: hemoglobinResult.tier,
          cholesterol: cholesterolResult.tier,
        },
      },
    };
  }

  private mapToOutput(result: SpectraSenseOutput<number>): SpectraSenseMetabolicOutput {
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

  getRequiredInputs(): string[] {
    return ['perfusionIndex', 'hr', 'hrv', 'temperatureOffset', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.metabolicProxy;
  }

  private determineFastingState(context: NodeContext): 'unknown' | 'fasting' | 'postprandial' {
    const hour = new Date(context.timestamp).getHours();
    if (hour >= 5 && hour <= 9) {
      return 'fasting';
    }
    return 'unknown';
  }

  private checkPhysiologicConsistency(glucose: number, hbA1c: number): number {
    const expectedHbA1c = (glucose + 46.7) / 28.7;
    const difference = Math.abs(hbA1c - expectedHbA1c);
    return clamp(0, 1, 1 - difference / 2);
  }
}
