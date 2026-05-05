/**
 * AcuVital One — Synthetic ML Training Validation Service
 * 
 * Validates training runs against the ML Training Specification
 * Ensures compliance with regulator-grade requirements
 */

import {
  SyntheticDataPreconditions,
  SyntheticDataType,
  SyntheticDataIntent,
  ModelArchitecture,
  CurriculumPhase,
  BatchCompositionRules,
  TrainingAuditArtifacts,
  PostTrainingValidation,
  PRECONDITION_THRESHOLDS,
  MODEL_TRAINING_SPECS,
  BATCH_COMPOSITION_RULES,
  CURRICULUM_STRATEGY,
  MONITORING_THRESHOLDS,
  EXPLICIT_RED_LINES,
  validatePreconditions,
  validateSyntheticUsage,
} from './SyntheticMLTrainingSpec';

// ============================================================================
// TRAINING RUN CONFIGURATION
// ============================================================================

export interface TrainingRunConfig {
  runId: string;
  modelArchitecture: ModelArchitecture;
  totalEpochs: number;
  realDatasetSize: number;
  syntheticDatasetSize: number;
  syntheticTypes: SyntheticDataType[];
  intent: SyntheticDataIntent;
  subgroupsWithRealData: string[];
  subgroupsWithSyntheticOnly: string[];
  labelsFromRealData: boolean;
  createdAt: Date;
  createdBy: string;
}

export interface TrainingRunValidationResult {
  runId: string;
  passed: boolean;
  preconditionsValidation: {
    passed: boolean;
    violations: string[];
  };
  ratioValidation: {
    passed: boolean;
    syntheticRatio: number;
    maxAllowed: number;
    violations: string[];
  };
  redLineValidation: {
    passed: boolean;
    violations: string[];
  };
  curriculumValidation: {
    passed: boolean;
    phases: Array<{
      phase: CurriculumPhase;
      epochRange: [number, number];
      syntheticAllowed: boolean;
    }>;
  };
  warnings: string[];
  validatedAt: Date;
}

// ============================================================================
// VALIDATION SERVICE
// ============================================================================

export class SyntheticMLTrainingValidation {
  /**
   * Validate a training run configuration before execution
   */
  static validateTrainingRun(
    config: TrainingRunConfig,
    preconditions: SyntheticDataPreconditions
  ): TrainingRunValidationResult {
    const result: TrainingRunValidationResult = {
      runId: config.runId,
      passed: true,
      preconditionsValidation: { passed: true, violations: [] },
      ratioValidation: { passed: true, syntheticRatio: 0, maxAllowed: 0, violations: [] },
      redLineValidation: { passed: true, violations: [] },
      curriculumValidation: { passed: true, phases: [] },
      warnings: [],
      validatedAt: new Date(),
    };

    // 1. Validate preconditions
    const preconditionResult = validatePreconditions(preconditions);
    result.preconditionsValidation = {
      passed: preconditionResult.passed,
      violations: preconditionResult.violations,
    };
    if (!preconditionResult.passed) {
      result.passed = false;
    }

    // 2. Validate synthetic ratio
    const syntheticRatio = config.syntheticDatasetSize / 
      (config.realDatasetSize + config.syntheticDatasetSize);
    const spec = MODEL_TRAINING_SPECS[config.modelArchitecture];
    const maxAllowed = spec.syntheticRatioRules.fineTuning.max;

    result.ratioValidation = {
      passed: syntheticRatio <= maxAllowed,
      syntheticRatio,
      maxAllowed,
      violations: syntheticRatio > maxAllowed 
        ? [`Synthetic ratio ${(syntheticRatio * 100).toFixed(1)}% exceeds maximum ${(maxAllowed * 100)}%`]
        : [],
    };
    if (!result.ratioValidation.passed) {
      result.passed = false;
    }

    // 3. Validate red lines
    const redLineViolations: string[] = [];
    
    // Check sole source
    if (config.realDatasetSize === 0) {
      redLineViolations.push(EXPLICIT_RED_LINES.syntheticAsSoleSource.rule);
    }
    
    // Check synthetic-only subgroups
    if (config.subgroupsWithSyntheticOnly.length > 0) {
      redLineViolations.push(
        `${EXPLICIT_RED_LINES.syntheticOnlySubgroup.rule}: ${config.subgroupsWithSyntheticOnly.join(', ')}`
      );
    }
    
    // Check label anchoring
    if (!config.labelsFromRealData) {
      redLineViolations.push(EXPLICIT_RED_LINES.syntheticLabelsWithoutAnchors.rule);
    }

    result.redLineValidation = {
      passed: redLineViolations.length === 0,
      violations: redLineViolations,
    };
    if (!result.redLineValidation.passed) {
      result.passed = false;
    }

    // 4. Build curriculum phases
    let epochOffset = 0;
    for (const phase of CURRICULUM_STRATEGY) {
      const phaseEpochs = Math.floor(config.totalEpochs * phase.durationEpochsRatio);
      result.curriculumValidation.phases.push({
        phase: phase.phase,
        epochRange: [epochOffset, epochOffset + phaseEpochs - 1],
        syntheticAllowed: phase.syntheticAllowed,
      });
      epochOffset += phaseEpochs;
    }

    // Add warnings
    if (syntheticRatio > 0.40) {
      result.warnings.push('Synthetic ratio above 40% - monitor for overfitting');
    }
    if (config.syntheticTypes.length > 3) {
      result.warnings.push('Using many synthetic types - ensure diversity is controlled');
    }

    return result;
  }

  /**
   * Validate batch composition during training
   */
  static validateBatchComposition(
    batchSize: number,
    realSamplesCount: number,
    syntheticSamplesCount: number,
    syntheticTypeDistribution: Record<SyntheticDataType, number>
  ): { valid: boolean; violations: string[] } {
    const violations: string[] = [];
    const rules = BATCH_COMPOSITION_RULES;

    // Check minimum real samples
    const realRatio = realSamplesCount / batchSize;
    if (realRatio < rules.minRealSamplesRatio) {
      violations.push(
        `Real samples ratio ${(realRatio * 100).toFixed(1)}% below minimum ${(rules.minRealSamplesRatio * 100)}%`
      );
    }

    // Check single synthetic type dominance
    for (const [type, count] of Object.entries(syntheticTypeDistribution)) {
      const ratio = count / batchSize;
      if (ratio > rules.maxSyntheticFromSingleType) {
        violations.push(
          `Synthetic type ${type} at ${(ratio * 100).toFixed(1)}% exceeds max ${(rules.maxSyntheticFromSingleType * 100)}%`
        );
      }
    }

    return {
      valid: violations.length === 0,
      violations,
    };
  }

  /**
   * Validate post-training results
   */
  static validatePostTrainingResults(
    results: PostTrainingValidation
  ): { passed: boolean; issues: string[] } {
    const issues: string[] = [];

    // Synthetic ablation test
    const ablationDegradation = 
      (results.syntheticAblationTest.performanceWithoutSynthetic - 
       results.syntheticAblationTest.performanceWithSynthetic) /
      results.syntheticAblationTest.performanceWithSynthetic;

    if (ablationDegradation > results.syntheticAblationTest.degradationThreshold) {
      issues.push(
        `Model too dependent on synthetic data (${(ablationDegradation * 100).toFixed(1)}% degradation)`
      );
    }

    // Fairness reconfirmation
    if (!results.fairnessReconfirmation.passed) {
      issues.push('Fairness reconfirmation failed after training');
      for (const [subgroup, delta] of Object.entries(results.fairnessReconfirmation.subgroupDeltas)) {
        if (delta > results.fairnessReconfirmation.maxDeltaThreshold) {
          issues.push(`Subgroup ${subgroup} delta ${(delta * 100).toFixed(1)}% exceeds threshold`);
        }
      }
    }

    return {
      passed: issues.length === 0,
      issues,
    };
  }

  /**
   * Generate training audit artifacts
   */
  static generateAuditArtifacts(
    runId: string,
    config: TrainingRunConfig,
    syntheticSources: Array<{
      sourceId: string;
      sourceType: SyntheticDataType;
      recordCount: number;
      generatedAt: string;
      fairnessValidated: boolean;
    }>,
    trainingMetrics: {
      realOnlyPerformance: number;
      mixedPerformance: number;
      subgroupMetrics: Record<string, { sensitivity: number; specificity: number }>;
    }
  ): TrainingAuditArtifacts {
    const totalSynthetic = syntheticSources.reduce((sum, s) => sum + s.recordCount, 0);
    const totalReal = config.realDatasetSize;

    return {
      syntheticDataProvenanceReport: {
        sources: syntheticSources,
        totalSyntheticRecords: totalSynthetic,
        totalRealRecords: totalReal,
        syntheticRatio: totalSynthetic / (totalSynthetic + totalReal),
      },
      fairnessDeltaComparison: {
        realOnlyMetrics: {
          performance: trainingMetrics.realOnlyPerformance,
        },
        mixedDataMetrics: {
          performance: trainingMetrics.mixedPerformance,
        },
        syntheticImpact: {
          performanceChange: trainingMetrics.mixedPerformance - trainingMetrics.realOnlyPerformance,
        },
      },
      syntheticAblationResults: {
        baselinePerformance: trainingMetrics.realOnlyPerformance,
        withSyntheticPerformance: trainingMetrics.mixedPerformance,
        contribution: (trainingMetrics.mixedPerformance - trainingMetrics.realOnlyPerformance) / 
                      trainingMetrics.realOnlyPerformance,
      },
      subgroupSensitivityCurves: Object.entries(trainingMetrics.subgroupMetrics).map(
        ([subgroup, metrics]) => ({
          subgroup,
          sensitivityValues: [metrics.sensitivity],
          thresholds: [0.5],
        })
      ),
      trainingConfigLockfile: {
        modelArchitecture: config.modelArchitecture,
        syntheticTypes: config.syntheticTypes,
        batchComposition: BATCH_COMPOSITION_RULES,
        curriculumStrategy: CURRICULUM_STRATEGY,
        frozenAt: new Date().toISOString(),
        hash: this.generateConfigHash(config),
      },
    };
  }

  /**
   * Generate a hash for the training configuration
   */
  private static generateConfigHash(config: TrainingRunConfig): string {
    const configString = JSON.stringify({
      modelArchitecture: config.modelArchitecture,
      totalEpochs: config.totalEpochs,
      realDatasetSize: config.realDatasetSize,
      syntheticDatasetSize: config.syntheticDatasetSize,
      syntheticTypes: config.syntheticTypes.sort(),
      intent: config.intent,
    });
    
    // Simple hash function for demo purposes
    let hash = 0;
    for (let i = 0; i < configString.length; i++) {
      const char = configString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  /**
   * Check if a specific training epoch is in synthetic-allowed phase
   */
  static isEpochSyntheticAllowed(epoch: number, totalEpochs: number): boolean {
    let epochOffset = 0;
    for (const phase of CURRICULUM_STRATEGY) {
      const phaseEpochs = Math.floor(totalEpochs * phase.durationEpochsRatio);
      if (epoch >= epochOffset && epoch < epochOffset + phaseEpochs) {
        return phase.syntheticAllowed;
      }
      epochOffset += phaseEpochs;
    }
    return false;
  }

  /**
   * Get the current curriculum phase for an epoch
   */
  static getCurrentPhase(epoch: number, totalEpochs: number): CurriculumPhase {
    let epochOffset = 0;
    for (const phase of CURRICULUM_STRATEGY) {
      const phaseEpochs = Math.floor(totalEpochs * phase.durationEpochsRatio);
      if (epoch >= epochOffset && epoch < epochOffset + phaseEpochs) {
        return phase.phase;
      }
      epochOffset += phaseEpochs;
    }
    return 'consolidation'; // Default to consolidation if beyond range
  }
}

export default SyntheticMLTrainingValidation;
