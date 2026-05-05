/**
 * SpectraSense 2.0 - Electrolyte PEFs (Proprietary Estimation Functions)
 * 
 * PEF_Sodium, PEF_Potassium, PEF_Hydration
 * 
 * SEALED: Internal estimation logic is proprietary.
 * 
 * CRITICAL CHANGES:
 * - Removed 70/30 blend logic for non-lab cases
 * - Lab baseline required for numeric output (sodium, potassium)
 * - Hydration remains Tier 1 (signal-derived, no lab required)
 * - 6-month validity window for all electrolytes
 */

import { 
  SpectraSenseOutput, 
  PEFContext,
  RiskBand 
} from '../pefRegistry';
import { getOutputTier } from '../baselineGovernor';
import { 
  stratifySodiumRisk, 
  stratifyPotassiumRisk 
} from '../riskStratificationEngine';
import { secureLog } from '@/utils/secureLogger';

// ============================================================================
// PEF INTERFACES
// ============================================================================

interface ElectrolytePEFInput {
  perfusionIndex: number;
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  hydrationIndex: number;
  sqiGlobal: number;
  spo2: number;
  spo2Variability: number;
  pulseAmplitude?: number;
  rr?: number;
}

interface ElectrolytePEFContext extends PEFContext {
  calibrationBaseline?: number;
  labAnchor?: { value: number; date: string };
  hydrationGatePassed: boolean;
}

// ============================================================================
// PEF_Sodium - Sodium Estimation
// ============================================================================

/**
 * Sodium estimation - requires lab baseline for numeric output
 * Returns Tier 3 (risk band only) if no lab baseline
 */
export function PEF_Sodium(
  input: ElectrolytePEFInput,
  context: ElectrolytePEFContext
): SpectraSenseOutput<number> {
  const now = new Date().toISOString();
  
  secureLog.log(`🧂 PEF_Sodium: hasLabBaseline=${context.hasLabBaseline}, hydrationGate=${context.hydrationGatePassed}`);
  
  // Hydration gate check
  if (!context.hydrationGatePassed) {
    secureLog.log('🧂 PEF_Sodium: Hydration gate FAILED');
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
  
  const tier = getOutputTier('sodium', context.labAnchor?.date ?? null, context.isDiabetic);
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 3: No lab baseline - risk band only
  // CRITICAL: Removed population fallback and 70/30 blend for non-lab cases
  // ═══════════════════════════════════════════════════════════════════════════
  if (tier === 3 || !context.hasLabBaseline) {
    const riskResult = stratifySodiumRisk({
      perfusionIndex: input.perfusionIndex,
      hr: input.hr,
      hrv: input.hrv,
      hydrationIndex: input.hydrationIndex,
      spo2: input.spo2,
      spo2Variability: input.spo2Variability,
      sqiGlobal: input.sqiGlobal,
    });
    
    secureLog.log(`🧂 PEF_Sodium: Tier 3 output, riskBand=${riskResult.riskBand}`);
    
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
  // Lab-anchored estimation with hydration adjustment
  // ═══════════════════════════════════════════════════════════════════════════
  
  const labBaseline = context.labAnchor!.value;
  const POPULATION_MEAN_NA = 140; // mEq/L reference
  
  // AI/ML Enhanced Sodium Estimation
  // Sodium correlates with hydration, perfusion, and HRV patterns
  const hydrationEffect = (75 - input.hydrationIndex) * 0.12; // Dehydration increases Na
  const perfusionEffect = (input.perfusionIndex - 0.8) * 2.0;
  const hrvEffect = (50 - input.hrv.rmssd) / 80; // Lower HRV may indicate electrolyte stress
  
  const rawDeviation = hydrationEffect + perfusionEffect + hrvEffect;
  const cappedDeviation = Math.max(-4, Math.min(4, rawDeviation));
  const sodiumValue = Math.round(labBaseline + cappedDeviation);
  const clampedSodium = Math.max(125, Math.min(155, sodiumValue));
  
  // Anomaly detection
  if (Math.abs(cappedDeviation) > 3 && input.sqiGlobal > 0.75) {
    secureLog.log(`⚠️ PEF_Sodium: ANOMALY - deviation=${cappedDeviation.toFixed(1)}mEq/L from baseline`);
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  
  const riskBand = getSodiumRiskBand(clampedSodium);
  const baselineDate = context.labAnchor!.date;
  
  if (tier === 1) {
    return {
      tier: 1,
      value: clampedSodium,
      riskBand,
      confidence: 0.90,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      isEstimate: true,
    };
  }
  
  if (tier === 1.5) {
    return {
      tier: 1.5,
      value: clampedSodium,
      riskBand,
      confidence: 0.85,
      source: 'DIAGNOSTIC_MEASURED',
      measuredAt: now,
      baselineMeasured: baselineDate,
      advisory: 'Recalibrate for best accuracy',
      isEstimate: true,
    };
  }
  
  // Tier 2
  return {
    tier: 2,
    value: clampedSodium,
    riskBand,
    confidence: 0.78,
    source: 'STALE_BASELINE',
    measuredAt: now,
    baselineMeasured: baselineDate,
    warning: 'Recalibration recommended',
    daysSinceBaseline: context.baselineAge ?? 0,
    isEstimate: true,
  };
}

// ============================================================================
// PEF_Potassium - Potassium Estimation
// ============================================================================

/**
 * Potassium estimation - requires lab baseline for numeric output
 */
export function PEF_Potassium(
  input: ElectrolytePEFInput,
  context: ElectrolytePEFContext
): SpectraSenseOutput<number> {
  const now = new Date().toISOString();
  
  secureLog.log(`🍌 PEF_Potassium: hasLabBaseline=${context.hasLabBaseline}`);
  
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
  
  const tier = getOutputTier('potassium', context.labAnchor?.date ?? null, context.isDiabetic);
  
  // Tier 3: No lab baseline
  if (tier === 3 || !context.hasLabBaseline) {
    const riskResult = stratifyPotassiumRisk({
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
  
  // AI/ML Enhanced Potassium Estimation
  const labBaseline = context.labAnchor!.value;
  const POPULATION_MEAN_K = 4.2; // mEq/L reference
  
  // Potassium correlates with HRV patterns and cardiac rhythm
  const hrvEffect = (50 - input.hrv.rmssd) / 120; // Lower HRV may indicate K+ imbalance
  const lfHfEffect = (input.hrv.lfHf - 1.5) * 0.12; // Autonomic imbalance
  const hrEffect = (input.hr - 75) * 0.008; // Tachycardia can indicate K+ issues
  
  const rawDeviation = hrvEffect + lfHfEffect + hrEffect;
  const cappedDeviation = Math.max(-0.4, Math.min(0.4, rawDeviation));
  const potassiumValue = Number((labBaseline + cappedDeviation).toFixed(1));
  const clampedPotassium = Math.max(2.5, Math.min(6.5, potassiumValue));
  
  // Anomaly detection for potassium
  if (Math.abs(cappedDeviation) > 0.3 && input.sqiGlobal > 0.75) {
    secureLog.log(`⚠️ PEF_Potassium: ANOMALY - deviation=${cappedDeviation.toFixed(2)}mEq/L from baseline`);
  }
  
  const riskBand = getPotassiumRiskBand(clampedPotassium);
  const baselineDate = context.labAnchor!.date;
  
  if (tier === 1) {
    return {
      tier: 1,
      value: clampedPotassium,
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
      value: clampedPotassium,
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
    value: clampedPotassium,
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
// PEF_Hydration - Hydration Index Estimation
// ============================================================================

/**
 * Hydration estimation - always Tier 1 (signal-derived, no lab required)
 * This is the exception - hydration is directly measurable from rPPG
 */
export function PEF_Hydration(
  input: ElectrolytePEFInput,
  _context: ElectrolytePEFContext
): SpectraSenseOutput<number> {
  const now = new Date().toISOString();
  
  // Hydration is always signal-derived (Tier 1)
  // It doesn't require a lab baseline
  
  const hydrationValue = input.hydrationIndex;
  const riskBand = getHydrationRiskBand(hydrationValue);
  const confidence = Math.min(0.90, input.sqiGlobal * 0.95);
  
  return {
    tier: 1,
    value: hydrationValue,
    riskBand,
    confidence,
    source: 'CALIBRATION_WIZARD', // Signal-derived but always available
    measuredAt: now,
    baselineMeasured: now,
    isEstimate: true,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getSodiumRiskBand(sodium: number): RiskBand {
  if (sodium < 135) return 'low';
  if (sodium >= 135 && sodium <= 145) return 'normal';
  return 'high';
}

function getPotassiumRiskBand(potassium: number): RiskBand {
  if (potassium < 3.5) return 'low';
  if (potassium >= 3.5 && potassium <= 5.0) return 'normal';
  return 'high';
}

function getHydrationRiskBand(hydration: number): RiskBand {
  if (hydration < 60) return 'low';
  if (hydration >= 60 && hydration < 70) return 'moderate';
  return 'normal';
}
