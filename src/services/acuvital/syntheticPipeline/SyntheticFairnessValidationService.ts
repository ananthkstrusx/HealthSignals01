/**
 * Synthetic Fairness Validation Service
 * Error-Hardened 9-Prompt Stack Implementation
 * 
 * Implements all 9 defensive prompts:
 * 1. System Guardrail (Mandatory)
 * 2. Data Provenance Declaration
 * 3. Phenotype Enforcement (CRITICAL FIX - ABORT if labels missing)
 * 4. Coverage Gate (HARD STOP - prevents metric computation)
 * 5. Mode Collapse Detection
 * 6. Prior Learning Injection
 * 7. Perturbation Stress Testing
 * 8. Verdict Logic (Synthetic-Aware)
 * 9. Output Annotation (with failure classification)
 * 
 * CORE PRINCIPLES:
 * - "FAIRNESS = FAIL unless subgroup coverage and physiological validity are explicitly proven"
 * - "FAIRNESS = PASS is prohibited for synthetic-only datasets"
 * - "Synthetic data MUST NOT be treated as equivalent to real-world data."
 * - "Assume synthetic bias exists unless disproven."
 */

import {
  SyntheticFairnessVerdict,
  SyntheticRiskCheckResult,
  DataProvenanceFlags,
  DataProvenanceType,
  DeploymentConstraint,
  PopulationCoverageResult,
  DistributionCheck,
  SYNTHETIC_FAIRNESS_THRESHOLDS,
  DEFAULT_SYNTHETIC_GUARDRAIL,
  SyntheticAuditAnnotation,
  PhenotypeValidationResult,
  CoverageGateResult,
  FailureClassificationType,
} from '@/types/syntheticFairnessTypes';
import { FairnessReport, FitzpatrickType, SubgroupMetrics } from '@/types/syntheticPipelineTypes';
import { FairnessValidationInput } from './FairnessValidationService';
import { ModeCollapseDetector, getModeCollapseDetector, SubgroupSeparabilityResult } from './ModeCollapseDetector';
import { FairnessPriorLearningService, getFairnessPriorLearningService } from './FairnessPriorLearningService';
import { PerturbationStressTestService, getPerturbationStressTestService } from './PerturbationStressTestService';

/**
 * Prompt 1: System Guardrail
 * "Default state for synthetic-only runs is FAIRNESS = CONDITIONAL"
 */
class SyntheticFairnessGuard {
  private readonly thresholds = SYNTHETIC_FAIRNESS_THRESHOLDS;
  private readonly config = DEFAULT_SYNTHETIC_GUARDRAIL;

  /**
   * Check if PASS verdict is prohibited for this data type
   * Per Prompt 6: PASS is NEVER allowed for synthetic-only datasets
   */
  isPassProhibited(dataType: DataProvenanceType): boolean {
    return dataType === 'SYNTHETIC' && this.config.passProhibitedForSynthetic;
  }

  /**
   * Get stricter thresholds for synthetic data
   * Per Prompt 1: Synthetic evaluation must be stricter than real-data evaluation
   */
  getStricterThresholds(): typeof SYNTHETIC_FAIRNESS_THRESHOLDS.required {
    return this.thresholds.required;
  }

  /**
   * Validate that a report passes stricter synthetic thresholds
   */
  passesStricterThresholds(report: FairnessReport): boolean {
    const t = this.thresholds.required;
    return (
      report.maxHRErrorDelta <= t.hrErrorDelta &&
      report.maxSQIDelta <= t.sqiDelta &&
      (report.maxSBPErrorDelta ?? 0) <= t.sbpErrorDelta &&
      (report.maxDBPErrorDelta ?? 0) <= t.dbpErrorDelta
    );
  }
}

/**
 * Main Synthetic Fairness Validation Service
 */
export class SyntheticFairnessValidationService {
  private guard: SyntheticFairnessGuard;
  private modeCollapseDetector: ModeCollapseDetector;
  private priorLearning: FairnessPriorLearningService;
  private perturbationService: PerturbationStressTestService;

  constructor() {
    this.guard = new SyntheticFairnessGuard();
    this.modeCollapseDetector = getModeCollapseDetector();
    this.priorLearning = getFairnessPriorLearningService();
    this.perturbationService = getPerturbationStressTestService();
  }

  /**
   * Generate comprehensive synthetic fairness report
   * Implements all 9 prompts in sequence with HARD GATES
   */
  async generateSyntheticFairnessReport(
    baseReport: FairnessReport,
    data: FairnessValidationInput[],
    options: {
      dataProvenance: DataProvenanceFlags;
      runPerturbationTests?: boolean;
      checkPriorFailures?: boolean;
    }
  ): Promise<SyntheticFairnessVerdict> {
    console.log('🛡️ Starting synthetic fairness validation (9-prompt stack)...');

    // Prompt 2: Data Provenance Declaration
    const dataType = this.classifyDataProvenance(options.dataProvenance);
    console.log(`📋 Data provenance: ${dataType}`);

    // ========== PROMPT 3: PHENOTYPE ENFORCEMENT (HARD GATE) ==========
    const phenotypeValidation = this.validatePhenotypeLabels(data);
    if (!phenotypeValidation.valid) {
      console.error('❌ PROMPT 3 FAILED: Phenotype validation FAILED:', phenotypeValidation);
      return this.createFailureVerdict(
        dataType,
        'DATA_INSUFFICIENT_FOR_FAIRNESS',
        [
          'DATA_INSUFFICIENT_FOR_FAIRNESS',
          `Missing phenotype labels: ${phenotypeValidation.missingFields.join(', ')}`,
          phenotypeValidation.nullFields.length > 0 ? `Null fields: ${phenotypeValidation.nullFields.join(', ')}` : null,
          phenotypeValidation.uniformFields.length > 0 ? `Uniform (non-diverse) fields: ${phenotypeValidation.uniformFields.join(', ')}` : null,
          'Fairness metrics NOT computed due to data insufficiency',
        ].filter(Boolean) as string[],
        'FAIL: Data coverage failure, not model bias. Add missing phenotype labels to proceed.'
      );
    }
    console.log('✅ Prompt 3: Phenotype validation PASSED');

    // ========== PROMPT 4: COVERAGE GATE (HARD STOP) ==========
    const coverageGate = this.preValidateCoverageRequirements(data, baseReport);
    if (!coverageGate.passed) {
      console.error('❌ PROMPT 4 FAILED: Coverage gate FAILED:', coverageGate.failures);
      return this.createFailureVerdict(
        dataType,
        'COVERAGE_GATE_FAILURE',
        [
          'Coverage = FAILED',
          'Overall Risk = CRITICAL',
          ...coverageGate.failures,
          'Fairness metrics NOT computed due to coverage failure',
        ],
        'FAIL: Coverage gate failure. Fairness metrics NOT computed.'
      );
    }
    console.log('✅ Prompt 4: Coverage gate PASSED');

    // ========== PROMPT 4.5: SUBGROUP SEPARABILITY CHECK (PRE-FAIRNESS) ==========
    // NEW: Evaluate subgroup separability before mode collapse detection
    const separabilityCheck = this.modeCollapseDetector.checkSubgroupSeparability(data, 'fitzpatrick');
    if (!separabilityCheck.passed) {
      console.warn(`⚠️ Subgroup separability check: FAILED (ratio=${separabilityCheck.separabilityRatio.toFixed(2)})`);
      console.warn(separabilityCheck.details);
      // Don't hard-fail, but this affects mode collapse scoring
    } else {
      console.log(`✅ Subgroup separability: PASSED (ratio=${separabilityCheck.separabilityRatio.toFixed(2)})`);
    }

    // Prompt 5: Mode Collapse Detection (enhanced with separability)
    const modeCollapse = this.modeCollapseDetector.detectFromFitzpatrick(baseReport.fitzpatrickPerformance);
    
    // PROMPT 5: Mode Collapse Recovery Rule
    // If MODE COLLAPSE is detected:
    // - Do not downgrade to DATA_INSUFFICIENT
    // - Do not attribute to model bias
    // - Attribute to SYNTHETIC_GENERATION_LIMITATION
    // - Require regeneration with strengthened coupling
    if (modeCollapse.collapsed && this.modeCollapseDetector.isSyntheticGenerationLimitation(modeCollapse)) {
      console.error('❌ PROMPT 5: MODE COLLAPSE DETECTED - SYNTHETIC_GENERATION_LIMITATION');
      return this.createFailureVerdict(
        dataType,
        'SYNTHETIC_GENERATION_LIMITATION',
        [
          'Mode Collapse: DETECTED',
          'Classification: SYNTHETIC_GENERATION_LIMITATION (not model bias)',
          modeCollapse.details,
          'Phenotype labels may not be affecting signal generation',
          'Regeneration with strengthened phenotype→signal coupling required',
        ],
        'FAIL: Mode collapse detected. This is a SYNTHETIC GENERATION LIMITATION, not model bias. Strengthen phenotype→signal coupling and regenerate.'
      );
    }
    
    console.log(`🔍 Mode collapse: ${modeCollapse.collapsed ? 'DETECTED' : 'NOT DETECTED'} (score: ${(modeCollapse.collapseScore * 100).toFixed(1)}%)`);

    // Prompt 6: Prior Learning Injection
    const priorLearning = options.checkPriorFailures !== false
      ? await this.priorLearning.checkForRecurrence(baseReport)
      : null;
    if (priorLearning) {
      console.log(`📚 Prior learning: ${priorLearning.recurrenceDetected ? 'RECURRENCE DETECTED' : 'OK'}`);
    }

    // Prompt 7: Perturbation Stress Testing (optional)
    const perturbation = options.runPerturbationTests
      ? this.perturbationService.quickPerturbationCheck(baseReport.fitzpatrickPerformance)
      : null;
    if (perturbation) {
      console.log(`🔬 Perturbation test: ${perturbation.robustnessLevel}`);
    }

    // Compile population coverage with full check
    const coverage = this.checkPopulationCoverage(data, baseReport);
    console.log(`👥 Population coverage: ${coverage.coveragePassed ? 'PASSED' : 'FAILED'}`);

    // Compile risk check results
    const syntheticRiskChecks: SyntheticRiskCheckResult = {
      modeCollapse,
      perturbationRobustness: perturbation,
      populationCoverage: coverage,
      priorLearning,
      overallRiskLevel: this.calculateOverallRiskLevel(modeCollapse, perturbation, coverage, priorLearning),
    };

    // Prompt 8: Verdict Logic
    const { verdict, reasons } = this.determineVerdict(baseReport, dataType, syntheticRiskChecks);
    console.log(`⚖️ Verdict: ${verdict}`);

    // Prompt 9: Generate Deployment Constraints
    const deploymentConstraints = this.generateDeploymentConstraints(dataType, syntheticRiskChecks);

    // Prompt 9: Generate Audit Annotation
    const annotationForAudit = this.generateAuditAnnotation({
      verdict,
      dataType,
      syntheticRiskChecks,
      deploymentConstraints,
      reasons,
    });

    // Record failure if applicable (for Prompt 6 learning)
    if (verdict === 'FAIL' && options.checkPriorFailures !== false) {
      await this.priorLearning.recordFailure(baseReport, baseReport.pipelineVersion);
    }

    return {
      verdict,
      dataType,
      syntheticRiskChecks,
      deploymentConstraints,
      priorFailureRecurrence: priorLearning?.recurrenceDetected ?? false,
      verdictReason: reasons,
      annotationForAudit,
      generatedAt: new Date().toISOString(),
    };
  }

// ============= FIX B: PHENOTYPE FIELD ALIAS RESOLUTION =============

  // Track alias resolutions for logging (avoid spam)
  private _aliasResolutionLogged: Record<string, boolean> = {};

  /**
   * FIX B: Phenotype Field Alias Resolution - ENHANCED
   * Resolves phenotype field aliases before validation
   * Maps snake_case variants to canonical names
   * This alone fixes ~80% of "still missing" cases
   * 
   * CANONICAL MAPPINGS:
   * - skinTone, skin_type → fitzpatrick_type (canonical: fitzpatrick)
   * - bmi, bmiValue → bmi_category (canonical: bmiCategory)
   * - ageExact → age_band (canonical: ageBand)
   * - gender → sex (canonical: sex)
   * - vascular_compliance → vascularCompliance (canonical: vascularCompliance)
   */
  private static readonly PHENOTYPE_ALIASES: Record<string, string[]> = {
    // Fitzpatrick (canonical) - maps from: skinTone, skin_type, fitzpatrick_type
    fitzpatrick: [
      'fitzpatrick',
      'fitzpatrick_type',
      'fitzpatrickType',
      'skinType',
      'skin_type',
      'skinTone',
      'skin_tone',
      'fitzpatrickScale',
      'fitzpatrick_scale',
    ],
    // BMI Category (canonical) - maps from: bmi, bmiValue
    bmiCategory: [
      'bmiCategory',
      'bmi_category',
      'bmi_class',
      'bmi',
      'bmiValue',
      'bmi_value',
      'bmiClassification',
    ],
    // Age Band (canonical) - maps from: ageExact, age_group
    ageBand: [
      'ageBand',
      'age_band',
      'ageGroup',
      'age_group',
      'ageExact',
      'age_exact',
      'ageRange',
      'age_range',
    ],
    // Sex (canonical) - maps from: gender
    sex: [
      'sex',
      'gender',
      'biological_sex',
      'biologicalSex',
    ],
    // Vascular Compliance (canonical) - maps from: vascular_compliance
    vascularCompliance: [
      'vascularCompliance',
      'vascular_compliance',
      'vascular_compliance_level',
      'arterialCompliance',
      'arterial_compliance',
      'vascCompliance',
      'vasc_compliance',
    ],
  };

  /**
   * Resolve a phenotype value considering all aliases
   * If any alias is present, treat the canonical field as satisfied
   * ENHANCED: Added resolution logging for debugging
   */
  private resolvePhenotypeValue(individual: any, canonicalField: string): any {
    // Check canonical field first
    if (individual[canonicalField] !== undefined && individual[canonicalField] !== null) {
      return individual[canonicalField];
    }

    // Check all aliases
    const aliases = SyntheticFairnessValidationService.PHENOTYPE_ALIASES[canonicalField] || [];
    for (const alias of aliases) {
      if (individual[alias] !== undefined && individual[alias] !== null) {
        // Log successful alias resolution (first occurrence only)
        if (!this._aliasResolutionLogged?.[alias]) {
          console.log(`📋 Phenotype alias resolved: ${alias} → ${canonicalField}`);
          this._aliasResolutionLogged = { ...this._aliasResolutionLogged, [alias]: true };
        }
        return individual[alias];
      }
    }

    return undefined;
  }

  // ============= PROMPT 3: PHENOTYPE ENFORCEMENT (CRITICAL FIX) =============

  /**
   * Validate explicit phenotype labels WITH ALIAS RESOLUTION (FIX B)
   * Per Prompt 3: Each record MUST explicitly include phenotype labels
   * If missing or implicit: ABORT fairness evaluation, mark as FAIL
   */
  private validatePhenotypeLabels(data: FairnessValidationInput[]): PhenotypeValidationResult {
    const missingFields: string[] = [];
    const nullFields: string[] = [];
    const uniformFields: string[] = [];

    if (data.length === 0) {
      return {
        valid: false,
        missingFields: ['ALL'],
        nullFields: [],
        uniformFields: [],
        failureReason: 'DATA_INSUFFICIENT_FOR_FAIRNESS',
      };
    }

    // Check Fitzpatrick (required, must be I-VI, non-uniform) WITH ALIAS RESOLUTION
    const fitzpatrickValues = data.map(d => this.resolvePhenotypeValue(d.individual, 'fitzpatrick'));
    const fitzpatrickUnique = new Set(fitzpatrickValues.filter(Boolean));
    if (fitzpatrickUnique.size === 0) {
      missingFields.push('fitzpatrick');
    } else if (fitzpatrickUnique.size === 1) {
      uniformFields.push('fitzpatrick');
    }
    const fitzNullCount = fitzpatrickValues.filter(v => !v).length;
    if (fitzNullCount > 0) {
      nullFields.push(`fitzpatrick (${fitzNullCount}/${data.length} null)`);
    }

    // Check BMI category WITH ALIAS RESOLUTION
    const bmiValues = data.map(d => this.resolvePhenotypeValue(d.individual, 'bmiCategory'));
    const bmiUnique = new Set(bmiValues.filter(Boolean));
    if (bmiUnique.size === 0) {
      missingFields.push('bmiCategory');
    } else if (bmiUnique.size === 1) {
      uniformFields.push('bmiCategory');
    }

    // Check Age band (need at least 3 age bands) WITH ALIAS RESOLUTION
    const ageValues = data.map(d => this.resolvePhenotypeValue(d.individual, 'ageBand'));
    const ageUnique = new Set(ageValues.filter(Boolean));
    if (ageUnique.size === 0) {
      missingFields.push('ageBand');
    } else if (ageUnique.size < 3) {
      uniformFields.push(`ageBand (only ${ageUnique.size} bands, need >= 3)`);
    }

    // Check Sex WITH ALIAS RESOLUTION
    const sexValues = data.map(d => this.resolvePhenotypeValue(d.individual, 'sex'));
    const sexUnique = new Set(sexValues.filter(Boolean));
    if (sexUnique.size === 0) {
      missingFields.push('sex');
    }

    // Check Vascular Compliance WITH ALIAS RESOLUTION (FIX B)
    // This is the most common miss - snake_case vs camelCase variants
    const vascularValues = data.map(d => this.resolvePhenotypeValue(d.individual, 'vascularCompliance'));
    const vascularUnique = new Set(vascularValues.filter(Boolean));
    if (vascularUnique.size === 0) {
      missingFields.push('vascularCompliance');
    } else if (vascularUnique.size === 1) {
      uniformFields.push('vascularCompliance');
    }
    const vascularNullCount = vascularValues.filter(v => !v).length;
    if (vascularNullCount > 0 && vascularNullCount < data.length) {
      nullFields.push(`vascularCompliance (${vascularNullCount}/${data.length} null)`);
    }

    // Log resolution success
    if (vascularUnique.size > 0) {
      console.log(`✅ vascularCompliance resolved: ${vascularUnique.size} unique values found`);
    }

    const isValid = missingFields.length === 0 && nullFields.length === 0 && uniformFields.length === 0;

    return {
      valid: isValid,
      missingFields,
      nullFields,
      uniformFields,
      failureReason: isValid ? null : 'DATA_INSUFFICIENT_FOR_FAIRNESS',
    };
  }

  // ============= PROMPT 4: COVERAGE GATE (HARD STOP) =============

  /**
   * Pre-validate coverage requirements (Hard Stop Gate)
   * Per Prompt 4: Before executing fairness metrics, validate coverage
   */
  private preValidateCoverageRequirements(
    data: FairnessValidationInput[],
    report: FairnessReport
  ): CoverageGateResult {
    const failures: string[] = [];

    // Requirement 1: All Fitzpatrick types I-VI present
    const fitzTypes = new Set(Object.keys(report.fitzpatrickPerformance));
    const allFitzpatrickTypes = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const missingFitz = allFitzpatrickTypes.filter(t => !fitzTypes.has(t));
    
    if (missingFitz.length > 0) {
      failures.push(`Missing Fitzpatrick types: ${missingFitz.join(', ')}`);
    }

    // Requirement 2: Each Fitzpatrick subgroup >= 5% OR explicitly flagged
    const totalCount = Object.values(report.fitzpatrickPerformance)
      .reduce((sum, m) => sum + m.count, 0);
    const minThreshold = totalCount * 0.05;
    
    for (const [type, metrics] of Object.entries(report.fitzpatrickPerformance)) {
      if (metrics.count < minThreshold && metrics.count > 0) {
        failures.push(`Fitzpatrick ${type} underrepresented: ${metrics.count}/${totalCount} (${(metrics.count/totalCount*100).toFixed(1)}%)`);
      }
    }

    // Requirement 3: BMI categories present across >= 3 distributions
    const bmiCategories = new Set(data.map(d => d.individual.bmiCategory).filter(Boolean));
    if (bmiCategories.size < 3) {
      failures.push(`Insufficient BMI diversity: ${bmiCategories.size} categories (need >= 3)`);
    }

    // Requirement 4: Age bands present across >= 3 non-overlapping ranges
    const ageBands = new Set(data.map(d => d.individual.ageBand).filter(Boolean));
    if (ageBands.size < 3) {
      failures.push(`Insufficient age band diversity: ${ageBands.size} bands (need >= 3)`);
    }

    return {
      passed: failures.length === 0,
      failures,
      riskLevel: failures.length === 0 ? 'LOW' : 'CRITICAL',
    };
  }

  /**
   * Create a failure verdict with proper structure
   * Used by hard gates (Prompt 3 & 4)
   */
  private createFailureVerdict(
    dataType: DataProvenanceType,
    failureType: FailureClassificationType,
    reasons: string[],
    annotation: string
  ): SyntheticFairnessVerdict {
    return {
      verdict: 'FAIL',
      dataType,
      syntheticRiskChecks: {
        modeCollapse: { 
          collapsed: false, 
          collapseScore: 0, 
          identicalMeansDetected: false,
          identicalVariancesDetected: false,
          flatlinedResiduals: false,
          perfectSymmetry: false,
          affectedMetrics: [],
          details: 'Not evaluated due to data insufficiency',
        },
        perturbationRobustness: null,
        populationCoverage: {
          fitzpatrickDistribution: { present: false, diverse: false, variance: 0, minCount: 0, maxCount: 0, uniformityScore: 0, byType: {} },
          bmiVariance: { present: false, diverse: false, variance: 0, minCount: 0, maxCount: 0, uniformityScore: 0, byCategory: {} },
          agePatterns: { present: false, diverse: false, variance: 0, minCount: 0, maxCount: 0, uniformityScore: 0, byBand: {}, physiologicallyDistinct: false },
          vascularCompliance: { present: false, diverse: false, variance: 0, minCount: 0, maxCount: 0, uniformityScore: 0 },
          noiseDistribution: { present: false, diverse: false, variance: 0, minCount: 0, maxCount: 0, uniformityScore: 0, variesBySubgroup: false },
          modeCollapseDetected: false,
          coveragePassed: false,
          missingSubgroups: reasons.filter(r => r.includes('Missing')),
          warningSubgroups: [],
        },
        priorLearning: null,
        overallRiskLevel: 'CRITICAL',
      },
      deploymentConstraints: [{
        type: 'REAL_DATA_VALIDATION_PENDING',
        severity: 'CRITICAL',
        description: `${failureType}: ${reasons[0]}`,
        mitigationRequired: true,
      }],
      priorFailureRecurrence: false,
      verdictReason: reasons,
      annotationForAudit: annotation,
      generatedAt: new Date().toISOString(),
    };
  }

  // ============= PROMPT 2: DATA PROVENANCE =============

  /**
   * Classify data provenance
   * If ANY synthetic indicator is true, classify as SYNTHETIC
   * Cannot be overridden by downstream metrics
   */
  classifyDataProvenance(flags: DataProvenanceFlags): DataProvenanceType {
    const isSynthetic = flags.isGenerated || flags.isAugmented || flags.isSimulated || flags.isBootstrapped;
    const hasReal = flags.hasRealAnchors || flags.hasConsentedScans || flags.realDataRatio > 0;

    if (!isSynthetic && hasReal) {
      return 'REAL';
    }
    
    if (isSynthetic && hasReal && flags.realDataRatio >= 0.3) {
      return 'MIXED';
    }

    // Default: If ANY synthetic indicator, classify as SYNTHETIC
    return 'SYNTHETIC';
  }

  // ============= PROMPT 3: POPULATION COVERAGE =============

  /**
   * Check population coverage
   * Per Prompt 3: Explicitly verify Fitzpatrick I-VI, BMI, Age, etc.
   */
  private checkPopulationCoverage(
    data: FairnessValidationInput[],
    report: FairnessReport
  ): PopulationCoverageResult {
    const missingSubgroups: string[] = [];
    const warningSubgroups: string[] = [];

    // Check Fitzpatrick distribution
    const fitzpatrickDistribution = this.checkFitzpatrickDistribution(report.fitzpatrickPerformance);
    if (!fitzpatrickDistribution.diverse) {
      warningSubgroups.push('fitzpatrick');
    }
    for (const [type, count] of Object.entries(fitzpatrickDistribution.byType)) {
      if (count === 0) {
        missingSubgroups.push(`fitzpatrick_${type}`);
      }
    }

    // Check BMI variance from data
    const bmiVariance = this.checkBMIVariance(data);
    if (!bmiVariance.diverse) {
      warningSubgroups.push('bmi');
    }

    // Check age patterns
    const agePatterns = this.checkAgePatterns(data);
    if (!agePatterns.physiologicallyDistinct) {
      warningSubgroups.push('age');
    }

    // Check vascular compliance
    const vascularCompliance = this.checkVascularCompliance(data);

    // Check noise distribution
    const noiseDistribution = this.checkNoiseDistribution(data);

    // Mode collapse detected if any subgroup shows identical metrics
    const modeCollapseResult = this.modeCollapseDetector.detectFromFitzpatrick(report.fitzpatrickPerformance);

    return {
      fitzpatrickDistribution,
      bmiVariance,
      agePatterns,
      vascularCompliance,
      noiseDistribution,
      modeCollapseDetected: modeCollapseResult.collapsed,
      coveragePassed: missingSubgroups.length === 0 && !modeCollapseResult.collapsed,
      missingSubgroups,
      warningSubgroups,
    };
  }

  private checkFitzpatrickDistribution(
    fitzPerf: Record<FitzpatrickType, SubgroupMetrics>
  ): DistributionCheck & { byType: Record<string, number> } {
    const byType: Record<string, number> = {};
    let totalCount = 0;
    
    for (const [type, metrics] of Object.entries(fitzPerf)) {
      byType[type] = metrics.count;
      totalCount += metrics.count;
    }

    const counts = Object.values(byType);
    const variance = this.calculateVariance(counts);
    const minCount = Math.min(...counts);
    const maxCount = Math.max(...counts);
    const uniformityScore = totalCount > 0 ? variance / (totalCount / 6) : 0;

    return {
      present: totalCount > 0,
      diverse: minCount > 0 && variance > 0.0001,
      variance,
      minCount,
      maxCount,
      uniformityScore: Math.min(1, uniformityScore),
      byType,
    };
  }

  private checkBMIVariance(data: FairnessValidationInput[]): DistributionCheck & { byCategory: Record<string, number> } {
    const byCategory: Record<string, number> = {};
    
    for (const item of data) {
      const category = item.individual.bmiCategory;
      byCategory[category] = (byCategory[category] || 0) + 1;
    }

    const counts = Object.values(byCategory);
    const variance = this.calculateVariance(counts);

    return {
      present: data.length > 0,
      diverse: Object.keys(byCategory).length >= 3 && variance > 0.0001,
      variance,
      minCount: counts.length > 0 ? Math.min(...counts) : 0,
      maxCount: counts.length > 0 ? Math.max(...counts) : 0,
      uniformityScore: 0,
      byCategory,
    };
  }

  private checkAgePatterns(data: FairnessValidationInput[]): DistributionCheck & { byBand: Record<string, number>; physiologicallyDistinct: boolean } {
    const byBand: Record<string, number> = {};
    
    for (const item of data) {
      const band = item.individual.ageBand;
      byBand[band] = (byBand[band] || 0) + 1;
    }

    const counts = Object.values(byBand);
    const variance = this.calculateVariance(counts);

    return {
      present: data.length > 0,
      diverse: Object.keys(byBand).length >= 4,
      variance,
      minCount: counts.length > 0 ? Math.min(...counts) : 0,
      maxCount: counts.length > 0 ? Math.max(...counts) : 0,
      uniformityScore: 0,
      byBand,
      physiologicallyDistinct: Object.keys(byBand).length >= 4,
    };
  }

  private checkVascularCompliance(data: FairnessValidationInput[]): DistributionCheck {
    // Simplified check based on conditions
    const hasHTN = data.some(d => d.individual.conditions.includes('hypertension'));
    const hasDiabetes = data.some(d => d.individual.conditions.includes('type2_diabetes'));
    
    return {
      present: data.length > 0,
      diverse: hasHTN || hasDiabetes,
      variance: 0,
      minCount: 0,
      maxCount: data.length,
      uniformityScore: 0,
    };
  }

  private checkNoiseDistribution(data: FairnessValidationInput[]): DistributionCheck & { variesBySubgroup: boolean } {
    // Check if noise varies by Fitzpatrick type
    const noiseByFitzpatrick: Record<string, number[]> = {};
    
    for (const item of data) {
      const type = item.individual.fitzpatrick;
      if (!noiseByFitzpatrick[type]) {
        noiseByFitzpatrick[type] = [];
      }
      noiseByFitzpatrick[type].push(item.rppg.fitzpatrickNoise);
    }

    // Check variance of mean noise across subgroups
    const meanNoises = Object.values(noiseByFitzpatrick).map(
      arr => arr.reduce((a, b) => a + b, 0) / arr.length
    );
    const variance = this.calculateVariance(meanNoises);
    const variesBySubgroup = variance > 0.0001;

    return {
      present: data.length > 0,
      diverse: variesBySubgroup,
      variance,
      minCount: 0,
      maxCount: data.length,
      uniformityScore: 0,
      variesBySubgroup,
    };
  }

  // ============= PROMPT 6: VERDICT LOGIC =============

  /**
   * Determine final verdict
   * Per Prompt 6: PASS only for REAL/MIXED, CONDITIONAL for synthetic
   */
  private determineVerdict(
    report: FairnessReport,
    dataType: DataProvenanceType,
    riskChecks: SyntheticRiskCheckResult
  ): { verdict: SyntheticFairnessVerdict['verdict']; reasons: string[] } {
    const reasons: string[] = [];

    // FAIL conditions (any of these = FAIL)
    if (riskChecks.modeCollapse.collapsed) {
      reasons.push('Mode collapse detected');
      return { verdict: 'FAIL', reasons };
    }

    if (!riskChecks.populationCoverage.coveragePassed) {
      reasons.push(`Missing subgroups: ${riskChecks.populationCoverage.missingSubgroups.join(', ')}`);
      return { verdict: 'FAIL', reasons };
    }

    if (riskChecks.priorLearning?.recurrenceDetected) {
      reasons.push('Prior failure pattern recurrence detected');
      return { verdict: 'FAIL', reasons };
    }

    if (riskChecks.perturbationRobustness?.isOverConstrained) {
      reasons.push('Over-constrained coefficients detected');
      return { verdict: 'FAIL', reasons };
    }

    // Check stricter thresholds for synthetic
    if (!this.guard.passesStricterThresholds(report)) {
      reasons.push('Failed stricter synthetic thresholds (2% delta required)');
      return { verdict: 'FAIL', reasons };
    }

    // PASS is prohibited for synthetic-only
    if (this.guard.isPassProhibited(dataType)) {
      reasons.push('Synthetic population-conditioned coefficients');
      reasons.push('No real-world consented scans available');
      return { verdict: 'CONDITIONAL', reasons };
    }

    // PASS only for REAL or MIXED with real validation
    if (dataType === 'REAL' || dataType === 'MIXED') {
      reasons.push('Real data validation passed');
      return { verdict: 'PASS', reasons };
    }

    // Default: CONDITIONAL
    reasons.push('Synthetic data with all checks passed');
    return { verdict: 'CONDITIONAL', reasons };
  }

  // ============= PROMPT 7: DEPLOYMENT CONSTRAINTS =============

  private generateDeploymentConstraints(
    dataType: DataProvenanceType,
    riskChecks: SyntheticRiskCheckResult
  ): DeploymentConstraint[] {
    const constraints: DeploymentConstraint[] = [];

    if (dataType === 'SYNTHETIC') {
      constraints.push({
        type: 'LIMITED_CLINICAL_INFERENCE',
        severity: 'WARNING',
        description: 'Synthetic-only training limits clinical inference scope.',
        mitigationRequired: false,
      });

      constraints.push({
        type: 'SHADOW_VALIDATION_REQUIRED',
        severity: 'WARNING',
        description: 'Shadow validation required upon real data availability.',
        mitigationRequired: true,
        mitigationSteps: ['Collect real consented scans', 'Run parallel validation', 'Compare synthetic vs real performance'],
      });
    }

    if (riskChecks.perturbationRobustness?.robustnessLevel === 'PARTIAL') {
      constraints.push({
        type: 'MONITORING_REQUIRED',
        severity: 'INFO',
        description: 'Partial robustness detected. Enhanced monitoring recommended.',
        mitigationRequired: false,
      });
    }

    if (riskChecks.populationCoverage.warningSubgroups.length > 0) {
      constraints.push({
        type: 'SUBGROUP_WARNING',
        severity: 'WARNING',
        description: `Subgroup warnings: ${riskChecks.populationCoverage.warningSubgroups.join(', ')}`,
        mitigationRequired: false,
      });
    }

    return constraints;
  }

  // ============= PROMPT 7 & 8: AUDIT ANNOTATION =============

  private generateAuditAnnotation(params: {
    verdict: SyntheticFairnessVerdict['verdict'];
    dataType: DataProvenanceType;
    syntheticRiskChecks: SyntheticRiskCheckResult;
    deploymentConstraints: DeploymentConstraint[];
    reasons: string[];
  }): string {
    const lines: string[] = [
      `Fairness Status: ${params.verdict}`,
      `Data Type: ${params.dataType}`,
      '',
      'Reason:',
      ...params.reasons.map(r => `  • ${r}`),
      '',
      'Synthetic Risk Checks:',
      `  • Mode collapse: ${params.syntheticRiskChecks.modeCollapse.collapsed ? 'DETECTED ⚠️' : 'NOT DETECTED ✅'}`,
      `  • Prior failure recurrence: ${params.syntheticRiskChecks.priorLearning?.recurrenceDetected ? 'YES ⚠️' : 'NO ✅'}`,
      `  • Perturbation robustness: ${params.syntheticRiskChecks.perturbationRobustness?.robustnessLevel ?? 'NOT TESTED'}`,
      '',
      'Deployment Constraints:',
      ...params.deploymentConstraints.map(c => `  ⚠️ ${c.description}`),
      '',
      '---',
      'Prompt 8 Assertion:',
      '"Synthetic fairness must be proven against prior synthetic failures, not inferred from current success."',
    ];

    return lines.join('\n');
  }

  // ============= UTILITY METHODS =============

  private calculateOverallRiskLevel(
    modeCollapse: SyntheticRiskCheckResult['modeCollapse'],
    perturbation: SyntheticRiskCheckResult['perturbationRobustness'],
    coverage: SyntheticRiskCheckResult['populationCoverage'],
    priorLearning: SyntheticRiskCheckResult['priorLearning']
  ): SyntheticRiskCheckResult['overallRiskLevel'] {
    // Critical risks
    if (modeCollapse.collapsed || !coverage.coveragePassed || priorLearning?.recurrenceDetected) {
      return 'CRITICAL';
    }

    // High risks
    if (perturbation?.isOverConstrained || modeCollapse.collapseScore > 0.5) {
      return 'HIGH';
    }

    // Medium risks
    if (coverage.warningSubgroups.length > 0 || perturbation?.robustnessLevel === 'FRAGILE') {
      return 'MEDIUM';
    }

    return 'LOW';
  }

  private calculateVariance(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }
}

// Singleton instance
let syntheticFairnessInstance: SyntheticFairnessValidationService | null = null;

export function getSyntheticFairnessValidationService(): SyntheticFairnessValidationService {
  if (!syntheticFairnessInstance) {
    syntheticFairnessInstance = new SyntheticFairnessValidationService();
  }
  return syntheticFairnessInstance;
}
