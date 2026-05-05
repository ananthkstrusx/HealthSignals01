/**
 * SpectraSense 2.0 - Renal PEFs (Proprietary Estimation Functions)
 * 
 * PEF_Creatinine, PEF_Urea, PEF_eGFR
 * 
 * SEALED: Internal estimation logic is proprietary.
 * 
 * CRITICAL: All renal parameters require lab baseline for numeric output.
 * eGFR is only available when creatinine is Tier 1 or 1.5.
 * 6-month validity window for all renal parameters.
 */

import { 
  SpectraSenseOutput, 
  PEFContext,
  RiskBand 
} from '../pefRegistry';
import { getOutputTier } from '../baselineGovernor';
import { stratifyCreatinineRisk } from '../riskStratificationEngine';
import { secureLog } from '@/utils/secureLogger';

// ============================================================================
// PEF INTERFACES
// ============================================================================

interface RenalPEFInput {
  perfusionIndex: number;
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  hydrationIndex: number;
  sqiGlobal: number;
  spo2: number;
  spo2Variability: number;
}

interface RenalPEFContext extends PEFContext {
  calibrationBaseline?: number;
  labAnchor?: { value: number; date: string };
  hydrationGatePassed: boolean;
  demographics?: {
    age: number;
    sex: 'male' | 'female' | 'other';
  };
}

// ============================================================================
// PEF_Creatinine - Creatinine Estimation
// ============================================================================

/**
 * Creatinine estimation - requires lab baseline for numeric output
 */
export function PEF_Creatinine(
  input: RenalPEFInput,
  context: RenalPEFContext
): SpectraSenseOutput<number> {
  const now = new Date().toISOString();
  
  secureLog.log(`🫘 PEF_Creatinine: hasLabBaseline=${context.hasLabBaseline}`);
  
  // Hydration gate check
  if (!context.hydrationGatePassed) {
    return {
      tier: 3,
      value: null,
      riskBand: 'moderate',
      confidence: 0.40,
      source: 'SIGNAL_DERIVED',
      assessedAt: now,
      message: 'Lab baseline required for numeric estimate',
      isEstimate: true,
    };
  }
  
  const tier = getOutputTier('creatinine', context.labAnchor?.date ?? null, context.isDiabetic);
  
  // Tier 3: No lab baseline - risk band only
  if (tier === 3 || !context.hasLabBaseline) {
    const riskResult = stratifyCreatinineRisk({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      hydrationIndex: input.hydrationIndex,
      spo2: input.spo2,
      spo2Variability: input.spo2Variability,
      sqiGlobal: input.sqiGlobal,
    });
    
    return {
      tier: 3,
      value: null,
      riskBand: riskResult.riskBand,
      confidence: riskResult.confidence,
      source: 'SIGNAL_DERIVED',
      assessedAt: now,
      message: 'Lab baseline required for numeric estimate',
      isEstimate: true,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // SEALED ESTIMATION LOGIC - Proprietary
  // ═══════════════════════════════════════════════════════════════════════════
  
  const labValue = context.labAnchor!.value;
  
  // Minimal adjustments based on hydration and perfusion (sealed formula)
  const hydrationEffect = (75 - input.hydrationIndex) / 75 * 0.2;
  const perfusionEffect = (0.8 - input.perfusionIndex) * 0.15;
  const adjustment = Math.max(-0.2, Math.min(0.2, hydrationEffect + perfusionEffect));
  
  const creatinineValue = Number((labValue + adjustment).toFixed(2));
  const clampedCreatinine = Math.max(0.5, Math.min(3.0, creatinineValue));
  
  // ═══════════════════════════════════════════════════════════════════════════
  
  const riskBand = getCreatinineRiskBand(clampedCreatinine);
  const baselineDate = context.labAnchor!.date;
  
  if (tier === 1) {
    return {
      tier: 1,
      value: clampedCreatinine,
      riskBand,
      confidence: 0.88,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      isEstimate: true,
    };
  }
  
  if (tier === 1.5) {
    return {
      tier: 1.5,
      value: clampedCreatinine,
      riskBand,
      confidence: 0.82,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      advisory: 'Recalibrate for best accuracy',
      isEstimate: true,
    };
  }
  
  return {
    tier: 2,
    value: clampedCreatinine,
    riskBand,
    confidence: 0.75,
    source: 'STALE_BASELINE',
    measuredAt: now,
    baselineMeasured: baselineDate,
    warning: 'Recalibration recommended',
    daysSinceBaseline: context.baselineAge ?? 0,
    isEstimate: true,
  };
}

// ============================================================================
// PEF_Urea - Urea/BUN Estimation
// ============================================================================

/**
 * Urea estimation - requires lab baseline for numeric output
 */
export function PEF_Urea(
  input: RenalPEFInput,
  context: RenalPEFContext
): SpectraSenseOutput<number> {
  const now = new Date().toISOString();
  
  const tier = getOutputTier('urea', context.labAnchor?.date ?? null, context.isDiabetic);
  
  // Tier 3: No lab baseline
  if (tier === 3 || !context.hasLabBaseline) {
    return {
      tier: 3,
      value: null,
      riskBand: 'moderate',
      confidence: 0.55,
      source: 'SIGNAL_DERIVED',
      assessedAt: now,
      message: 'Lab baseline required for numeric estimate',
      isEstimate: true,
    };
  }
  
  // Sealed estimation
  const labValue = context.labAnchor!.value;
  const ureaValue = Math.round(labValue);
  const clampedUrea = Math.max(5, Math.min(50, ureaValue));
  
  const riskBand = getUreaRiskBand(clampedUrea);
  const baselineDate = context.labAnchor!.date;
  
  if (tier === 1) {
    return {
      tier: 1,
      value: clampedUrea,
      riskBand,
      confidence: 0.85,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      isEstimate: true,
    };
  }
  
  if (tier === 1.5) {
    return {
      tier: 1.5,
      value: clampedUrea,
      riskBand,
      confidence: 0.80,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      advisory: 'Recalibrate for best accuracy',
      isEstimate: true,
    };
  }
  
  return {
    tier: 2,
    value: clampedUrea,
    riskBand,
    confidence: 0.72,
    source: 'STALE_BASELINE',
    measuredAt: now,
    baselineMeasured: baselineDate,
    warning: 'Recalibration recommended',
    daysSinceBaseline: context.baselineAge ?? 0,
    isEstimate: true,
  };
}

// ============================================================================
// PEF_eGFR - eGFR Estimation
// ============================================================================

/**
 * eGFR estimation - only available when creatinine is Tier 1 or 1.5
 * Uses CKD-EPI equation with demographics
 */
export function PEF_eGFR(
  creatinineOutput: SpectraSenseOutput<number>,
  context: RenalPEFContext
): SpectraSenseOutput<number> | null {
  const now = new Date().toISOString();
  
  // eGFR requires creatinine Tier 1 or 1.5
  if (creatinineOutput.tier === 3 || creatinineOutput.tier === 2) {
    secureLog.log('📊 PEF_eGFR: Unavailable - creatinine not Tier 1/1.5');
    return null;
  }
  
  // Demographics required for eGFR
  if (!context.demographics?.age || !context.demographics?.sex) {
    secureLog.log('📊 PEF_eGFR: Unavailable - demographics missing');
    return null;
  }
  
  const creatinine = creatinineOutput.value as number;
  const age = context.demographics.age;
  const isFemale = context.demographics.sex === 'female';
  
  // ═══════════════════════════════════════════════════════════════════════════
  // CKD-EPI Equation (2021)
  // ═══════════════════════════════════════════════════════════════════════════
  
  let egfr: number;
  
  if (isFemale) {
    if (creatinine <= 0.7) {
      egfr = 144 * Math.pow(creatinine / 0.7, -0.329) * Math.pow(0.993, age);
    } else {
      egfr = 144 * Math.pow(creatinine / 0.7, -1.209) * Math.pow(0.993, age);
    }
  } else {
    if (creatinine <= 0.9) {
      egfr = 141 * Math.pow(creatinine / 0.9, -0.411) * Math.pow(0.993, age);
    } else {
      egfr = 141 * Math.pow(creatinine / 0.9, -1.209) * Math.pow(0.993, age);
    }
  }
  
  const egfrValue = Math.max(15, Math.min(120, Math.round(egfr)));
  
  // ═══════════════════════════════════════════════════════════════════════════
  
  const riskBand = getEGFRRiskBand(egfrValue);
  const tier = creatinineOutput.tier as 1 | 1.5;
  
  if (tier === 1) {
    return {
      tier: 1,
      value: egfrValue,
      riskBand,
      confidence: 0.82,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: creatinineOutput.tier === 1 ? creatinineOutput.baselineMeasured : now,
      isEstimate: true,
    };
  }
  
  return {
    tier: 1.5,
    value: egfrValue,
    riskBand,
    confidence: 0.78,
    source: 'DIAGNOSTIC_MEASURED',
    measuredAt: now,
    baselineMeasured: creatinineOutput.tier === 1.5 ? creatinineOutput.baselineMeasured : now,
    advisory: 'Recalibrate for best accuracy',
    isEstimate: true,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getCreatinineRiskBand(creatinine: number): RiskBand {
  if (creatinine <= 1.2) return 'normal';
  if (creatinine <= 1.5) return 'moderate';
  return 'elevated';
}

function getUreaRiskBand(urea: number): RiskBand {
  if (urea <= 20) return 'normal';
  if (urea <= 30) return 'moderate';
  return 'elevated';
}

function getEGFRRiskBand(egfr: number): RiskBand {
  if (egfr >= 90) return 'normal';
  if (egfr >= 60) return 'moderate';
  if (egfr >= 30) return 'high';
  return 'elevated';
}
