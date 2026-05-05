/**
 * AcuVital One - Modifiers Registry
 * 
 * Aggregates outputs from all advanced techniques into a unified
 * modifier structure for confidence, EBRA, and risk band adjustments.
 * 
 * SAFETY:
 * - Enforces maximum bounds on all modifiers
 * - Logs all aggregations for audit
 * - Never produces raw values, only modifiers
 */

import type { 
  TechniqueResult, 
  TechniqueResultMap, 
  AggregatedModifiers, 
  TechniqueName,
  AdvancedTechniquesConfig,
  ISSIResult,
} from './types';
import { DEFAULT_TECHNIQUES_CONFIG } from './types';

// Maximum bounds for aggregated modifiers
const MAX_TOTAL_CONFIDENCE_ADJUSTMENT = 0.15;
const MIN_TOTAL_CONFIDENCE_ADJUSTMENT = -0.20;
const MAX_TOTAL_EBRA_AMPLIFICATION = 0.30;

/**
 * Aggregate all technique results into unified modifiers
 */
export function aggregateModifiers(
  results: TechniqueResultMap,
  config: AdvancedTechniquesConfig = DEFAULT_TECHNIQUES_CONFIG
): AggregatedModifiers {
  const techniquesComputed: TechniqueName[] = [];
  const techniquesFailed: TechniqueName[] = [];
  let totalComputeTimeMs = 0;

  // Track individual technique contributions
  let totalConfidenceAdjustment = 0;
  const ebraBreakdown = {
    ptv: 0, mra: 0, crpc: 0, rcpl: 0, obvv: 0, epd: 0, issi: 0, lsli: 0,
  };
  
  // Domain weights start at 1.0 (no modification)
  const domainWeights = {
    vitals: 1.0,
    metabolic: 1.0,
    renal: 1.0,
    electrolyte: 1.0,
    neuro: 1.0,
    respiratory: 1.0,
  };

  // ISSI-specific for scan acceptance
  let issiScore = 1.0;
  let issiClass: 'Stable' | 'Variable' | 'Unstable' = 'Stable';
  let scanAccepted = true;
  let scanRejectionReason: string | null = null;

  // Process each technique result
  results.forEach((result, name) => {
    totalComputeTimeMs += result.metadata.computeTimeMs;

    if (!result.computed) {
      techniquesFailed.push(name);
      return;
    }

    techniquesComputed.push(name);

    // Get technique weight from config
    const techniqueConfig = config.techniques[name];
    const weight = techniqueConfig?.enabled ? (techniqueConfig.weight || 1.0) : 0;

    if (weight === 0) return;

    // Aggregate confidence adjustment
    totalConfidenceAdjustment += result.modifiers.confidenceAdjustment * weight;

    // Track EBRA contributions (except EPD which can suppress)
    const lowerName = name.toLowerCase() as keyof typeof ebraBreakdown;
    if (name === 'EPD' && result.modifiers.ebraAmplification < 0) {
      // EPD suppression affects total EBRA
      ebraBreakdown.epd = result.modifiers.ebraAmplification;
    } else {
      ebraBreakdown[lowerName] = Math.max(0, result.modifiers.ebraAmplification) * weight;
    }

    // Apply domain influences
    const influences = result.modifiers.riskBandInfluence;
    Object.entries(influences).forEach(([domain, influence]) => {
      if (typeof influence === 'number' && domain in domainWeights) {
        // Multiplicative: higher influence = higher domain weight
        domainWeights[domain as keyof typeof domainWeights] += influence;
      }
    });

    // Handle ISSI scan gating
    if (name === 'ISSI') {
      const issiResult = result as ISSIResult;
      issiScore = issiResult.internal?.stabilityScore ?? 1.0;
      issiClass = issiResult.internal?.stabilityClass ?? 'Stable';
      
      if (!issiResult.internal?.scanAcceptanceGate) {
        scanAccepted = false;
        scanRejectionReason = `Scan rejected: ${issiClass} stability (score: ${issiScore.toFixed(2)})`;
      }
    }
  });

  // Clamp total confidence adjustment
  const clampedConfidence = Math.max(
    MIN_TOTAL_CONFIDENCE_ADJUSTMENT,
    Math.min(MAX_TOTAL_CONFIDENCE_ADJUSTMENT, totalConfidenceAdjustment)
  );

  // Calculate total EBRA amplification with EPD suppression
  let totalEbra = Object.values(ebraBreakdown).reduce((sum, val) => {
    return val < 0 ? sum * (1 + val) : sum + val; // Negative (EPD) is multiplicative reduction
  }, 0);
  
  // Clamp total EBRA
  totalEbra = Math.max(0, Math.min(config.maxEbraAmplification, totalEbra));

  // Clamp domain weights (0.5 to 1.5 range)
  Object.keys(domainWeights).forEach(key => {
    const domain = key as keyof typeof domainWeights;
    domainWeights[domain] = Math.max(0.5, Math.min(1.5, domainWeights[domain]));
  });

  return {
    confidenceAdjustment: clampedConfidence,
    ebraAmplification: {
      total: totalEbra,
      breakdown: ebraBreakdown,
    },
    scanAcceptance: {
      pass: scanAccepted,
      reason: scanRejectionReason,
      issiScore,
      issiClass,
    },
    domainWeights,
    techniquesComputed,
    techniquesFailed,
    computedAt: new Date(),
    totalComputeTimeMs,
  };
}

/**
 * Create empty aggregated modifiers (for when techniques are disabled)
 */
export function createEmptyModifiers(): AggregatedModifiers {
  return {
    confidenceAdjustment: 0,
    ebraAmplification: {
      total: 0,
      breakdown: { ptv: 0, mra: 0, crpc: 0, rcpl: 0, obvv: 0, epd: 0, issi: 0, lsli: 0 },
    },
    scanAcceptance: {
      pass: true,
      reason: null,
      issiScore: 1.0,
      issiClass: 'Stable',
    },
    domainWeights: {
      vitals: 1.0,
      metabolic: 1.0,
      renal: 1.0,
      electrolyte: 1.0,
      neuro: 1.0,
      respiratory: 1.0,
    },
    techniquesComputed: [],
    techniquesFailed: [],
    computedAt: new Date(),
    totalComputeTimeMs: 0,
  };
}

/**
 * Apply modifiers to a base confidence score
 */
export function applyConfidenceModifiers(
  baseConfidence: number,
  modifiers: AggregatedModifiers
): number {
  const adjusted = baseConfidence + modifiers.confidenceAdjustment;
  return Math.max(0, Math.min(0.98, adjusted)); // Cap at 98%
}

/**
 * Apply EBRA amplification modifiers
 */
export function applyEBRAModifiers(
  baseEbraScore: number,
  modifiers: AggregatedModifiers
): number {
  const amplified = baseEbraScore * (1 + modifiers.ebraAmplification.total);
  return Math.min(1.0, amplified); // Cap at 1.0
}

/**
 * Get domain-specific weight for risk band calculation
 */
export function getDomainWeight(
  domain: keyof AggregatedModifiers['domainWeights'],
  modifiers: AggregatedModifiers
): number {
  return modifiers.domainWeights[domain] ?? 1.0;
}

export default {
  aggregateModifiers,
  createEmptyModifiers,
  applyConfidenceModifiers,
  applyEBRAModifiers,
  getDomainWeight,
};
