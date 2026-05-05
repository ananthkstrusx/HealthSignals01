/**
 * Perturbation Stress Test Service
 * Prompt 5: Synthetic Residual Stress Test
 * 
 * CORE PRINCIPLE:
 * \"Zero-movement under perturbation = bad, not good.\"
 * 
 * If coefficients remain unchanged under perturbation:
 * - Flag as OVER_CONSTRAINED
 * - Mark fairness as AT RISK
 * 
 * This catches illusory accuracy from over-regularized models.
 */

import {
  PerturbationTestResult,
  PerturbationTestConfig,
  SYNTHETIC_FAIRNESS_THRESHOLDS,
} from '@/types/syntheticFairnessTypes';
import { FairnessValidationInput } from './FairnessValidationService';
import { SubgroupMetrics, FitzpatrickType } from '@/types/syntheticPipelineTypes';

const DEFAULT_CONFIG: PerturbationTestConfig = {
  noiseInjectionLevel: 0.1,        // 10% noise
  motionArtifactIntensity: 0.15,   // 15% motion
  illuminationVariance: 0.2,        // 20% illumination change
  bmiPerturbationRange: 0.1,        // 10% BMI shift
  vascularPerturbationRange: 0.1,   // 10% vascular parameter shift
};

export class PerturbationStressTestService {
  private config: PerturbationTestConfig;
  private changeThreshold: number;

  constructor(config?: Partial<PerturbationTestConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.changeThreshold = SYNTHETIC_FAIRNESS_THRESHOLDS.changeThreshold;
  }

  /**
   * Run perturbation tests on synthetic data
   * Per Prompt 5: Introduce adversarial perturbations and check stability
   */
  runPerturbationTests(
    data: FairnessValidationInput[],
    calculateMetrics: (data: FairnessValidationInput[]) => Record<FitzpatrickType, SubgroupMetrics>
  ): PerturbationTestResult {
    console.log('🔬 Running perturbation stress tests...');

    // Get baseline metrics
    const baselineMetrics = calculateMetrics(data);
    
    // Run perturbation tests
    const noisePerturbedData = this.applyNoisePerturbation(data);
    const motionPerturbedData = this.applyMotionPerturbation(data);
    const illuminationPerturbedData = this.applyIlluminationPerturbation(data);

    // Calculate metrics after perturbation
    const noiseMetrics = calculateMetrics(noisePerturbedData);
    const motionMetrics = calculateMetrics(motionPerturbedData);
    const illuminationMetrics = calculateMetrics(illuminationPerturbedData);

    // Calculate changes
    const noiseChange = this.calculateMetricChange(baselineMetrics, noiseMetrics);
    const motionChange = this.calculateMetricChange(baselineMetrics, motionMetrics);
    const illuminationChange = this.calculateMetricChange(baselineMetrics, illuminationMetrics);

    const actualChange = (noiseChange + motionChange + illuminationChange) / 3;
    const coefficientsChanged = actualChange >= this.changeThreshold;
    
    // Check per-subgroup stability
    const subgroupStability = this.checkSubgroupStability(
      baselineMetrics,
      noiseMetrics,
      motionMetrics,
      illuminationMetrics
    );

    // Determine robustness level
    const robustnessLevel = this.determineRobustnessLevel(
      coefficientsChanged,
      actualChange,
      subgroupStability
    );

    // CRITICAL: If unchanged under perturbation = over-constrained (bad)
    const isOverConstrained = !coefficientsChanged && actualChange < this.changeThreshold * 0.5;

    return {
      testsPassed: coefficientsChanged && !isOverConstrained,
      robustnessLevel,
      coefficientsChanged,
      changeThreshold: this.changeThreshold,
      actualChange,
      subgroupStability,
      isOverConstrained,
      details: this.generateDetails(coefficientsChanged, actualChange, isOverConstrained, robustnessLevel),
    };
  }

  /**
   * Quick check without full data - uses existing metrics
   */
  quickPerturbationCheck(
    baselineMetrics: Record<FitzpatrickType, SubgroupMetrics>
  ): PerturbationTestResult {
    // Simulate perturbation by checking variance in existing metrics
    const hrErrors = Object.values(baselineMetrics).map(m => m.hrError);
    const sqiValues = Object.values(baselineMetrics).map(m => m.sqi);
    
    const hrVariance = this.calculateVariance(hrErrors);
    const sqiVariance = this.calculateVariance(sqiValues);
    
    // Low variance = potentially over-constrained
    const isOverConstrained = hrVariance < 0.0001 && sqiVariance < 0.0001;
    const actualChange = Math.sqrt(hrVariance + sqiVariance);
    const coefficientsChanged = actualChange >= this.changeThreshold;

    const robustnessLevel = isOverConstrained 
      ? 'OVER_CONSTRAINED' 
      : coefficientsChanged ? 'ROBUST' : 'FRAGILE';

    const subgroupStability: Record<string, { stableUnderNoise: boolean; stableUnderMotion: boolean; stableUnderIllumination: boolean }> = {};
    for (const type of Object.keys(baselineMetrics)) {
      subgroupStability[type] = {
        stableUnderNoise: true,
        stableUnderMotion: true,
        stableUnderIllumination: true,
      };
    }

    return {
      testsPassed: !isOverConstrained,
      robustnessLevel,
      coefficientsChanged,
      changeThreshold: this.changeThreshold,
      actualChange,
      subgroupStability,
      isOverConstrained,
      details: isOverConstrained 
        ? 'WARNING: Metrics show near-zero variance, suggesting over-regularization.'
        : 'Quick check passed. Full perturbation test recommended for validation.',
    };
  }

  // ============= PERTURBATION METHODS =============

  private applyNoisePerturbation(data: FairnessValidationInput[]): FairnessValidationInput[] {
    return data.map(item => ({
      ...item,
      rppg: {
        ...item.rppg,
        snr: item.rppg.snr * (1 - this.config.noiseInjectionLevel * (Math.random() - 0.5)),
        sqi: Math.max(0, Math.min(1, item.rppg.sqi * (1 - this.config.noiseInjectionLevel * Math.random()))),
      },
    }));
  }

  private applyMotionPerturbation(data: FairnessValidationInput[]): FairnessValidationInput[] {
    return data.map(item => ({
      ...item,
      rppg: {
        ...item.rppg,
        // Simulate motion artifact by reducing SQI
        sqi: Math.max(0, Math.min(1, item.rppg.sqi * (1 - this.config.motionArtifactIntensity))),
      },
    }));
  }

  private applyIlluminationPerturbation(data: FairnessValidationInput[]): FairnessValidationInput[] {
    return data.map(item => ({
      ...item,
      rppg: {
        ...item.rppg,
        // Simulate illumination change
        melaninNoise: item.rppg.melaninNoise * (1 + this.config.illuminationVariance * (Math.random() - 0.5)),
        fitzpatrickNoise: item.rppg.fitzpatrickNoise * (1 + this.config.illuminationVariance * (Math.random() - 0.5)),
      },
    }));
  }

  // ============= ANALYSIS METHODS =============

  private calculateMetricChange(
    baseline: Record<FitzpatrickType, SubgroupMetrics>,
    perturbed: Record<FitzpatrickType, SubgroupMetrics>
  ): number {
    let totalChange = 0;
    let count = 0;

    for (const type of Object.keys(baseline) as FitzpatrickType[]) {
      if (baseline[type].count > 0 && perturbed[type].count > 0) {
        const hrChange = Math.abs(baseline[type].hrError - perturbed[type].hrError);
        const sqiChange = Math.abs(baseline[type].sqi - perturbed[type].sqi);
        totalChange += (hrChange + sqiChange) / 2;
        count++;
      }
    }

    return count > 0 ? totalChange / count : 0;
  }

  private checkSubgroupStability(
    baseline: Record<FitzpatrickType, SubgroupMetrics>,
    noiseMetrics: Record<FitzpatrickType, SubgroupMetrics>,
    motionMetrics: Record<FitzpatrickType, SubgroupMetrics>,
    illuminationMetrics: Record<FitzpatrickType, SubgroupMetrics>
  ): Record<string, { stableUnderNoise: boolean; stableUnderMotion: boolean; stableUnderIllumination: boolean }> {
    const result: Record<string, { stableUnderNoise: boolean; stableUnderMotion: boolean; stableUnderIllumination: boolean }> = {};

    for (const type of Object.keys(baseline) as FitzpatrickType[]) {
      if (baseline[type].count > 0) {
        result[type] = {
          stableUnderNoise: Math.abs(baseline[type].hrError - noiseMetrics[type].hrError) < 0.1,
          stableUnderMotion: Math.abs(baseline[type].hrError - motionMetrics[type].hrError) < 0.1,
          stableUnderIllumination: Math.abs(baseline[type].hrError - illuminationMetrics[type].hrError) < 0.1,
        };
      }
    }

    return result;
  }

  private determineRobustnessLevel(
    coefficientsChanged: boolean,
    actualChange: number,
    subgroupStability: Record<string, { stableUnderNoise: boolean; stableUnderMotion: boolean; stableUnderIllumination: boolean }>
  ): PerturbationTestResult['robustnessLevel'] {
    // Count how many subgroups are stable across all perturbations
    const stableCount = Object.values(subgroupStability).filter(
      s => s.stableUnderNoise && s.stableUnderMotion && s.stableUnderIllumination
    ).length;
    
    const totalCount = Object.keys(subgroupStability).length;
    const stabilityRatio = totalCount > 0 ? stableCount / totalCount : 0;

    if (!coefficientsChanged && actualChange < this.changeThreshold * 0.5) {
      return 'OVER_CONSTRAINED';
    }

    if (stabilityRatio > 0.8 && coefficientsChanged) {
      return 'ROBUST';
    }

    if (stabilityRatio > 0.5) {
      return 'PARTIAL';
    }

    return 'FRAGILE';
  }

  private generateDetails(
    coefficientsChanged: boolean,
    actualChange: number,
    isOverConstrained: boolean,
    robustnessLevel: PerturbationTestResult['robustnessLevel']
  ): string {
    const parts: string[] = [];

    if (isOverConstrained) {
      parts.push('⚠️ OVER-CONSTRAINED: Coefficients unchanged under perturbation.');
      parts.push('This suggests over-regularization and potential fairness masking.');
    } else if (coefficientsChanged) {
      parts.push(`✅ Coefficients respond to perturbation (change: ${(actualChange * 100).toFixed(2)}%).`);
    } else {
      parts.push(`⚠️ Insufficient coefficient change (${(actualChange * 100).toFixed(2)}% < ${(this.changeThreshold * 100).toFixed(2)}% threshold).`);
    }

    parts.push(`Robustness level: ${robustnessLevel}`);

    return parts.join(' ');
  }

  private calculateVariance(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }
}

// Singleton instance
let perturbationServiceInstance: PerturbationStressTestService | null = null;

export function getPerturbationStressTestService(): PerturbationStressTestService {
  if (!perturbationServiceInstance) {
    perturbationServiceInstance = new PerturbationStressTestService();
  }
  return perturbationServiceInstance;
}
