/**
 * Mode Collapse Detection Module
 * 
 * LOVABLE PROMPTS — TRUE MODE COLLAPSE FIX
 * 
 * PROMPT A — GENERATOR SYSTEM GUARDRAIL (MANDATORY)
 * Phenotype labels must CAUSALLY influence signal generation.
 * It is INVALID for different phenotype subgroups to produce
 * statistically indistinguishable signals or error distributions.
 * If phenotype-conditioned signals collapse to identical distributions,
 * the synthetic dataset is INVALID and must be regenerated.
 * 
 * PROMPT C — ANTI-SYMMETRY CONSTRAINT
 * Subgroup means must differ by ≥ ε (phenotype-specific)
 * Subgroup variances must differ by ≥ δ
 * Residual distributions must NOT be identical across subgroups
 * Perfect symmetry across phenotype groups is PROHIBITED.
 * 
 * PROMPT E — PRE-FAIRNESS SEPARABILITY CHECK (EARLY ABORT)
 * Before running fairness:
 * - Compute feature centroids per phenotype
 * - Compute variance profiles per phenotype
 * - Abort fairness if centroids identical, variances identical, or residuals overlap perfectly
 * - Return: SYNTHETIC_GENERATION_LIMITATION: MODE_COLLAPSE_PRECHECK
 */

import {
  ModeCollapseResult,
  ModeCollapseIndicators,
  SubgroupMetricsForCollapse,
  SYNTHETIC_FAIRNESS_THRESHOLDS,
} from '@/types/syntheticFairnessTypes';
import { SubgroupMetrics, FitzpatrickType } from '@/types/syntheticPipelineTypes';
import { FairnessValidationInput } from './FairnessValidationService';

/**
 * PROMPT C: Anti-Symmetry Thresholds - STRENGTHENED
 * Subgroups must differ by at least these amounts
 * INCREASED thresholds to detect mode collapse earlier
 */
const ANTI_SYMMETRY_THRESHOLDS = {
  meanDifferenceEpsilon: 0.05,      // Subgroup means must differ by ≥ 5% (was 3%)
  varianceDifferencesDelta: 0.03,   // Subgroup variances must differ by ≥ 3% (was 2%)
  residualOverlapMax: 0.80,         // Residual distributions must overlap < 80% (was 85%)
  centroidMinDistance: 0.02,        // Minimum centroid distance ≥ 2% (was 1%)
};

/**
 * Subgroup Separability Check Result
 * PROMPT E: Pre-fairness gate to detect mode collapse EARLY
 */
export interface SubgroupSeparabilityResult {
  passed: boolean;
  betweenGroupVariance: number;
  withinGroupVariance: number;
  separabilityRatio: number; // Must be > 1.0 for validity
  centroidDistances: Record<string, number>;
  varianceHomogeneity?: number; // 0 = diverse variances (good), 1 = identical (bad)
  failureReason: 'MODE_COLLAPSE_PRECHECK' | null;
  details: string;
}

export class ModeCollapseDetector {
  private readonly varianceThreshold: number;
  private readonly symmetryThreshold: number;
  private readonly collapseScoreThreshold: number;
  private readonly minSeparabilityRatio: number;

  constructor(config?: { 
    varianceThreshold?: number; 
    symmetryThreshold?: number; 
    collapseScoreThreshold?: number; 
    minSeparabilityRatio?: number 
  }) {
    this.varianceThreshold = config?.varianceThreshold ?? SYNTHETIC_FAIRNESS_THRESHOLDS.varianceThreshold;
    this.symmetryThreshold = config?.symmetryThreshold ?? SYNTHETIC_FAIRNESS_THRESHOLDS.symmetryThreshold;
    this.collapseScoreThreshold = config?.collapseScoreThreshold ?? SYNTHETIC_FAIRNESS_THRESHOLDS.collapseScoreThreshold;
    this.minSeparabilityRatio = config?.minSeparabilityRatio ?? 1.2;
  }

  // ============= PROMPT E: SUBGROUP SEPARABILITY CHECK (EARLY ABORT) =============
  
  /**
   * Evaluate subgroup separability BEFORE fairness evaluation
   * 
   * PROMPT E: Before running fairness:
   * - Compute feature centroids per phenotype
   * - Compute variance profiles per phenotype
   * - Abort fairness if centroids/variances identical or residuals overlap perfectly
   */
  checkSubgroupSeparability(
    data: FairnessValidationInput[],
    phenotypeField: string = 'fitzpatrick'
  ): SubgroupSeparabilityResult {
    if (data.length < 10) {
      return {
        passed: false,
        betweenGroupVariance: 0,
        withinGroupVariance: 0,
        separabilityRatio: 0,
        centroidDistances: {},
        varianceHomogeneity: 1,
        failureReason: 'MODE_COLLAPSE_PRECHECK',
        details: 'Insufficient data for separability check',
      };
    }

    // Group data by phenotype
    const groups = new Map<string, { hrErrors: number[]; sqiValues: number[]; snrValues: number[] }>();
    
    for (const record of data) {
      const phenotypeValue = (record.individual as any)[phenotypeField] || 'unknown';
      if (!groups.has(phenotypeValue)) {
        groups.set(phenotypeValue, { hrErrors: [], sqiValues: [], snrValues: [] });
      }
      
      const group = groups.get(phenotypeValue)!;
      
      // Extract signal features
      const hrFromRPPG = record.rppg?.sqi ?? 0;
      const groundTruthHR = record.labels?.rollingHR ?? 0;
      const hrError = groundTruthHR > 0 ? Math.abs(hrFromRPPG - groundTruthHR) / groundTruthHR : 0;
      
      group.hrErrors.push(hrError);
      group.sqiValues.push(record.rppg?.sqi ?? 0);
      group.snrValues.push(record.rppg?.snr ?? 0);
    }

    // Calculate centroids and variances
    const centroids: Record<string, { hr: number; sqi: number; snr: number }> = {};
    const withinGroupVariances: number[] = [];
    const subgroupVariances: number[] = [];
    
    for (const [phenotype, group] of groups) {
      if (group.hrErrors.length < 3) continue;
      
      const hrMean = this.mean(group.hrErrors);
      const sqiMean = this.mean(group.sqiValues);
      const snrMean = this.mean(group.snrValues);
      
      centroids[phenotype] = { hr: hrMean, sqi: sqiMean, snr: snrMean };
      
      // Within-group variance
      const hrVar = this.localVariance(group.hrErrors);
      const sqiVar = this.localVariance(group.sqiValues);
      withinGroupVariances.push((hrVar + sqiVar) / 2);
      subgroupVariances.push(hrVar);
    }

    // PROMPT C: Check if subgroup variances are different (anti-symmetry)
    const varianceHomogeneity = this.calculateVarianceHomogeneity(subgroupVariances);

    // Calculate between-group variance (centroid spread)
    const allHrCentroids = Object.values(centroids).map(c => c.hr);
    const allSqiCentroids = Object.values(centroids).map(c => c.sqi);
    
    const betweenGroupHR = this.localVariance(allHrCentroids);
    const betweenGroupSQI = this.localVariance(allSqiCentroids);
    const betweenGroupVariance = (betweenGroupHR + betweenGroupSQI) / 2;
    
    // Average within-group variance
    const withinGroupVariance = withinGroupVariances.length > 0 
      ? this.mean(withinGroupVariances) 
      : 0.0001;
    
    // Separability ratio: between / within (should be > 1)
    const separabilityRatio = withinGroupVariance > 0 
      ? betweenGroupVariance / withinGroupVariance 
      : 0;

    // Calculate centroid distances from global mean
    const globalHrMean = this.mean(allHrCentroids);
    const centroidDistances: Record<string, number> = {};
    for (const [phenotype, centroid] of Object.entries(centroids)) {
      centroidDistances[phenotype] = Math.abs(centroid.hr - globalHrMean);
    }

    // PROMPT C: Check anti-symmetry constraint
    const centroidsIdentical = this.checkCentroidsIdentical(centroidDistances);
    const variancesIdentical = varianceHomogeneity > 0.95;
    
    // Check if separability is sufficient AND anti-symmetry holds
    const passed = separabilityRatio >= this.minSeparabilityRatio && 
                   !centroidsIdentical && 
                   !variancesIdentical;
    
    // ENHANCED: Build detailed failure classification
    const failureDetails: string[] = [];
    if (!passed) {
      if (separabilityRatio < this.minSeparabilityRatio) {
        failureDetails.push(`Separability ratio ${separabilityRatio.toFixed(2)} < ${this.minSeparabilityRatio} threshold`);
      }
      if (centroidsIdentical) {
        failureDetails.push('Subgroup centroids are identical (phenotype not affecting signal means)');
      }
      if (variancesIdentical) {
        failureDetails.push('Subgroup variances are identical (phenotype not affecting signal spread)');
      }
    }
    
    return {
      passed,
      betweenGroupVariance,
      withinGroupVariance,
      separabilityRatio,
      centroidDistances,
      varianceHomogeneity,
      failureReason: passed ? null : 'MODE_COLLAPSE_PRECHECK',
      details: passed 
        ? `Subgroup separability OK: ratio=${separabilityRatio.toFixed(2)} (threshold: ${this.minSeparabilityRatio}), variance homogeneity=${(varianceHomogeneity * 100).toFixed(1)}%`
        : `SYNTHETIC_GENERATION_LIMITATION: ${failureDetails.join('; ')}. Regenerate with strengthened phenotype→signal coupling.`,
    };
  }

  /**
   * PROMPT C: Calculate variance homogeneity (0 = diverse, 1 = identical)
   */
  private calculateVarianceHomogeneity(variances: number[]): number {
    if (variances.length < 2) return 1;
    const meanVar = this.mean(variances);
    if (meanVar === 0) return 1;
    const cv = Math.sqrt(this.localVariance(variances)) / meanVar;
    // Low CV = high homogeneity (bad)
    return Math.max(0, 1 - cv);
  }

  /**
   * PROMPT C: Check if all centroids are within ε of each other
   */
  private checkCentroidsIdentical(distances: Record<string, number>): boolean {
    const values = Object.values(distances);
    if (values.length < 2) return false;
    const maxDist = Math.max(...values);
    return maxDist < ANTI_SYMMETRY_THRESHOLDS.centroidMinDistance;
  }

  private mean(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  private localVariance(values: number[]): number {
    if (values.length < 2) return 0;
    const m = this.mean(values);
    return values.reduce((sum, v) => sum + Math.pow(v - m, 2), 0) / values.length;
  }

  /**
   * Detect if subgroups show artificial homogeneity
   */
  detectModeCollapse(
    subgroupMetrics: Record<string, SubgroupMetrics>
  ): ModeCollapseResult {
    const indicators = this.checkIndicators(subgroupMetrics);
    const collapseScore = this.calculateCollapseScore(indicators, subgroupMetrics);
    const affectedMetrics = this.identifyAffectedMetrics(subgroupMetrics);
    
    const collapsed = collapseScore > this.collapseScoreThreshold;
    
    return {
      ...indicators,
      collapseScore,
      collapsed,
      affectedMetrics,
      details: this.generateDetails(indicators, collapseScore, affectedMetrics),
    };
  }

  private checkIndicators(metrics: Record<string, SubgroupMetrics>): ModeCollapseIndicators {
    return {
      identicalMeansDetected: this.checkIdenticalMeans(metrics),
      identicalVariancesDetected: this.checkIdenticalVariances(metrics),
      flatlinedResiduals: this.checkFlatlinedResiduals(metrics),
      perfectSymmetry: this.checkPerfectSymmetry(metrics),
    };
  }

  private checkIdenticalMeans(metrics: Record<string, SubgroupMetrics>): boolean {
    const values = Object.values(metrics).filter(m => m.count > 0);
    if (values.length < 2) return false;

    const hrErrors = values.map(m => m.hrError);
    const hrVariance = this.calculateVariance(hrErrors);
    
    const sqiValues = values.map(m => m.sqi);
    const sqiVariance = this.calculateVariance(sqiValues);
    
    const sbpErrors = values.map(m => m.sbpError ?? 0);
    const sbpVariance = this.calculateVariance(sbpErrors);
    
    const hrIdentical = hrVariance < this.varianceThreshold;
    const sqiIdentical = sqiVariance < this.varianceThreshold;
    const bpIdentical = sbpVariance < this.varianceThreshold;
    
    return hrIdentical || sqiIdentical || bpIdentical;
  }

  private checkIdenticalVariances(metrics: Record<string, SubgroupMetrics>): boolean {
    const values = Object.values(metrics).filter(m => m.count > 0);
    if (values.length < 2) return false;

    const p95Errors = values.map(m => m.p95Error);
    const p95Variance = this.calculateVariance(p95Errors);
    
    return p95Variance < this.varianceThreshold;
  }

  private checkFlatlinedResiduals(metrics: Record<string, SubgroupMetrics>): boolean {
    const values = Object.values(metrics).filter(m => m.count > 0);
    if (values.length < 2) return false;

    const p95Errors = values.map(m => m.p95Error);
    const range = Math.max(...p95Errors) - Math.min(...p95Errors);
    
    return range < this.varianceThreshold * 10;
  }

  private checkPerfectSymmetry(metrics: Record<string, SubgroupMetrics>): boolean {
    const values = Object.values(metrics).filter(m => m.count > 0);
    if (values.length < 2) return false;

    const hrErrors = values.map(m => m.hrError);
    const meanHR = hrErrors.reduce((a, b) => a + b, 0) / hrErrors.length;
    
    const deviations = hrErrors.map(e => Math.abs(e - meanHR));
    const devVariance = this.calculateVariance(deviations);
    
    return devVariance < this.symmetryThreshold;
  }

  private calculateCollapseScore(
    indicators: ModeCollapseIndicators,
    metrics: Record<string, SubgroupMetrics>
  ): number {
    let score = 0;
    let weights = 0;

    if (indicators.identicalMeansDetected) {
      score += 0.35;
      weights += 0.35;
    }
    if (indicators.identicalVariancesDetected) {
      score += 0.25;
      weights += 0.25;
    }
    if (indicators.flatlinedResiduals) {
      score += 0.25;
      weights += 0.25;
    }
    if (indicators.perfectSymmetry) {
      score += 0.15;
      weights += 0.15;
    }

    const values = Object.values(metrics).filter(m => m.count > 0);
    if (values.length >= 2) {
      const hrErrors = values.map(m => m.hrError);
      const cv = this.calculateCoefficientOfVariation(hrErrors);
      if (cv < 0.05) {
        score += 0.2;
        weights += 0.2;
      }
    }

    return weights > 0 ? Math.min(1, score / Math.max(weights, 0.5)) : 0;
  }

  private identifyAffectedMetrics(metrics: Record<string, SubgroupMetrics>): string[] {
    const affected: string[] = [];
    const values = Object.values(metrics).filter(m => m.count > 0);
    
    if (values.length < 2) return affected;

    const hrErrors = values.map(m => m.hrError);
    const sqiValues = values.map(m => m.sqi);
    const sbpErrors = values.map(m => m.sbpError ?? 0);
    const dbpErrors = values.map(m => m.dbpError ?? 0);

    if (this.calculateVariance(hrErrors) < this.varianceThreshold) {
      affected.push('HR_ERROR');
    }
    if (this.calculateVariance(sqiValues) < this.varianceThreshold) {
      affected.push('SQI');
    }
    if (this.calculateVariance(sbpErrors) < this.varianceThreshold) {
      affected.push('SBP_ERROR');
    }
    if (this.calculateVariance(dbpErrors) < this.varianceThreshold) {
      affected.push('DBP_ERROR');
    }

    return affected;
  }

  private generateDetails(
    indicators: ModeCollapseIndicators,
    score: number,
    affected: string[]
  ): string {
    const issues: string[] = [];
    
    if (indicators.identicalMeansDetected) {
      issues.push('Subgroup means are artificially identical');
    }
    if (indicators.identicalVariancesDetected) {
      issues.push('Subgroup variances are artificially identical');
    }
    if (indicators.flatlinedResiduals) {
      issues.push('Residual patterns are flatlined across subgroups');
    }
    if (indicators.perfectSymmetry) {
      issues.push('Perfect symmetry detected (unnatural for real data)');
    }

    if (issues.length === 0) {
      return `Mode collapse not detected. Score: ${(score * 100).toFixed(1)}%`;
    }

    return `SYNTHETIC_GENERATION_LIMITATION: ${issues.join('; ')}. Affected metrics: ${affected.join(', ')}. Score: ${(score * 100).toFixed(1)}%. Regeneration with strengthened phenotype→signal coupling required.`;
  }

  isSyntheticGenerationLimitation(result: ModeCollapseResult): boolean {
    return result.collapsed && result.collapseScore > 0.5;
  }

  private calculateVariance(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  private calculateCoefficientOfVariation(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    if (mean === 0) return 0;
    const stdDev = Math.sqrt(this.calculateVariance(values));
    return stdDev / Math.abs(mean);
  }

  detectFromFitzpatrick(
    fitzpatrickPerformance: Record<FitzpatrickType, SubgroupMetrics>
  ): ModeCollapseResult {
    return this.detectModeCollapse(fitzpatrickPerformance as Record<string, SubgroupMetrics>);
  }
}

// Singleton instance
let modeCollapseDetectorInstance: ModeCollapseDetector | null = null;

export function getModeCollapseDetector(): ModeCollapseDetector {
  if (!modeCollapseDetectorInstance) {
    modeCollapseDetectorInstance = new ModeCollapseDetector();
  }
  return modeCollapseDetectorInstance;
}
