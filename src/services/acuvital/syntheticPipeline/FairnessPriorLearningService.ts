/**
 * Fairness Prior Learning Service
 * Prompt 4: Prior Learning Injection (Synthetic-Specific)
 * 
 * CORE PRINCIPLE: 
 * "Synthetic fairness must be proven against prior synthetic failures,
 *  not inferred from current success."
 * 
 * This service:
 * - Records failure patterns for future comparison
 * - Checks for recurrence of historical failures
 * - Requires current success to OUTPERFORM baseline, not merely match
 */

import { supabase } from '@/integrations/supabase/client';
import {
  PriorFailurePattern,
  PriorFailureHistory,
  PriorLearningResult,
  CoefficientRange,
  TransferGap,
  SYNTHETIC_FAIRNESS_THRESHOLDS,
} from '@/types/syntheticFairnessTypes';
import { FairnessReport } from '@/types/syntheticPipelineTypes';

export class FairnessPriorLearningService {
  private readonly similarityThreshold: number;
  private readonly improvementRequired: number;

  constructor(config?: { similarityThreshold?: number; improvementRequired?: number }) {
    this.similarityThreshold = config?.similarityThreshold ?? SYNTHETIC_FAIRNESS_THRESHOLDS.similarityThreshold;
    this.improvementRequired = config?.improvementRequired ?? SYNTHETIC_FAIRNESS_THRESHOLDS.improvementRequired;
  }

  /**
   * Record a failure pattern for future comparison
   * Called when a fairness audit fails
   */
  async recordFailure(report: FairnessReport, runId: string): Promise<void> {
    const pattern: PriorFailurePattern = {
      id: crypto.randomUUID(),
      runId,
      failedAt: new Date().toISOString(),
      failureType: this.classifyFailure(report),
      metrics: {
        hrErrorDelta: report.maxHRErrorDelta,
        sqiDelta: report.maxSQIDelta,
        sbpErrorDelta: report.maxSBPErrorDelta ?? 0,
        dbpErrorDelta: report.maxDBPErrorDelta ?? 0,
      },
      coefficientSignature: this.generateCoefficientSignature(report),
      subgroupAffected: this.identifyAffectedSubgroups(report),
    };

    console.log('📝 Recording fairness failure pattern:', pattern.id);

    // Store in local cache (in-memory for now, could be DB in future)
    this.addToLocalCache(pattern);
  }

  /**
   * Check if current report shows recurrence of prior failures
   * Per Prompt 4: Compare against historical synthetic failure cases
   */
  async checkForRecurrence(currentReport: FairnessReport): Promise<PriorLearningResult> {
    const history = await this.loadPriorHistory();
    
    if (history.historicalFailures.length === 0) {
      return {
        recurrenceDetected: false,
        similarityScore: 0,
        matchedPatterns: [],
        riskEscalated: false,
        outperformsBaseline: true,
        baselineComparison: {
          currentDelta: currentReport.maxHRErrorDelta,
          historicalMeanDelta: 0,
          improvementPercent: 100,
        },
        details: 'No prior failures recorded. Cannot compare to baseline.',
      };
    }

    // Compare to each historical failure
    const matchedPatterns: PriorFailurePattern[] = [];
    let maxSimilarity = 0;

    for (const pattern of history.historicalFailures) {
      const similarity = this.calculateSimilarity(currentReport, pattern);
      if (similarity > this.similarityThreshold) {
        matchedPatterns.push(pattern);
      }
      maxSimilarity = Math.max(maxSimilarity, similarity);
    }

    // Calculate baseline comparison
    const baselineComparison = this.compareToBaseline(currentReport, history);
    
    // Determine if current success outperforms baseline
    const outperformsBaseline = baselineComparison.improvementPercent >= this.improvementRequired * 100;
    
    // Recurrence detected if similarity > threshold OR doesn't outperform
    const recurrenceDetected = matchedPatterns.length > 0 || !outperformsBaseline;
    
    return {
      recurrenceDetected,
      similarityScore: maxSimilarity,
      matchedPatterns,
      riskEscalated: recurrenceDetected,
      outperformsBaseline,
      baselineComparison,
      details: this.generateDetails(recurrenceDetected, matchedPatterns, baselineComparison),
    };
  }

  /**
   * Apply the "Never Again" assertion
   * Current success must OUTPERFORM historical synthetic baselines
   */
  applySyntheticLearningPrinciple(
    currentReport: FairnessReport,
    historicalBaseline: FairnessReport[]
  ): { valid: boolean; reason: string } {
    if (historicalBaseline.length === 0) {
      return {
        valid: true,
        reason: 'No historical baseline available for comparison.',
      };
    }

    // Calculate mean historical deltas
    const meanHRDelta = historicalBaseline.reduce((sum, r) => sum + r.maxHRErrorDelta, 0) / historicalBaseline.length;
    const meanSQIDelta = historicalBaseline.reduce((sum, r) => sum + r.maxSQIDelta, 0) / historicalBaseline.length;

    // Current must be significantly better
    const hrImproved = currentReport.maxHRErrorDelta < meanHRDelta * (1 - this.improvementRequired);
    const sqiImproved = currentReport.maxSQIDelta < meanSQIDelta * (1 - this.improvementRequired);

    if (hrImproved && sqiImproved) {
      return {
        valid: true,
        reason: `Current run outperforms historical baseline by ${(this.improvementRequired * 100).toFixed(0)}%+.`,
      };
    }

    return {
      valid: false,
      reason: `Current run does not sufficiently outperform historical baseline. ` +
              `HR: ${(currentReport.maxHRErrorDelta * 100).toFixed(2)}% vs baseline ${(meanHRDelta * 100).toFixed(2)}%. ` +
              `SQI: ${(currentReport.maxSQIDelta * 100).toFixed(2)}% vs baseline ${(meanSQIDelta * 100).toFixed(2)}%.`,
    };
  }

  // ============= PRIVATE METHODS =============

  private classifyFailure(report: FairnessReport): PriorFailurePattern['failureType'] {
    // Check for mode collapse (near-zero deltas are suspicious)
    if (report.maxHRErrorDelta < 0.001 && report.maxSQIDelta < 0.001) {
      return 'ZERO_DELTA';
    }
    
    // Check for threshold violation
    if (!report.allDeltasWithinThreshold) {
      return 'THRESHOLD_VIOLATION';
    }
    
    // Check for homogeneity
    const fitzPerf = Object.values(report.fitzpatrickPerformance);
    if (fitzPerf.length > 0) {
      const hrErrors = fitzPerf.map(f => f.hrError);
      const variance = this.calculateVariance(hrErrors);
      if (variance < 0.0001) {
        return 'HOMOGENEITY';
      }
    }
    
    return 'PRIOR_BIAS';
  }

  private generateCoefficientSignature(report: FairnessReport): string {
    // Create a hash-like signature from key metrics
    const values = [
      report.maxHRErrorDelta,
      report.maxSQIDelta,
      report.maxSBPErrorDelta ?? 0,
      report.maxDBPErrorDelta ?? 0,
    ];
    return values.map(v => v.toFixed(6)).join(':');
  }

  private identifyAffectedSubgroups(report: FairnessReport): string[] {
    const affected: string[] = [];
    const threshold = 0.03;

    // Check Fitzpatrick subgroups
    for (const [type, metrics] of Object.entries(report.fitzpatrickPerformance)) {
      if (metrics.hrError > threshold || metrics.p95Error > threshold * 10) {
        affected.push(`fitzpatrick_${type}`);
      }
    }

    // Check region subgroups
    for (const [region, metrics] of Object.entries(report.regionPerformance)) {
      if (metrics.hrError > threshold) {
        affected.push(`region_${region}`);
      }
    }

    return affected;
  }

  private calculateSimilarity(current: FairnessReport, historical: PriorFailurePattern): number {
    // Calculate metric similarity
    const hrSim = 1 - Math.abs(current.maxHRErrorDelta - historical.metrics.hrErrorDelta) / 0.1;
    const sqiSim = 1 - Math.abs(current.maxSQIDelta - historical.metrics.sqiDelta) / 0.1;
    const sbpSim = 1 - Math.abs((current.maxSBPErrorDelta ?? 0) - historical.metrics.sbpErrorDelta) / 0.1;
    const dbpSim = 1 - Math.abs((current.maxDBPErrorDelta ?? 0) - historical.metrics.dbpErrorDelta) / 0.1;

    // Weighted average
    const similarity = Math.max(0, (hrSim * 0.3 + sqiSim * 0.3 + sbpSim * 0.2 + dbpSim * 0.2));
    return Math.min(1, similarity);
  }

  private compareToBaseline(
    current: FairnessReport,
    history: PriorFailureHistory
  ): PriorLearningResult['baselineComparison'] {
    if (history.historicalFailures.length === 0) {
      return {
        currentDelta: current.maxHRErrorDelta,
        historicalMeanDelta: 0,
        improvementPercent: 100,
      };
    }

    const historicalMeanDelta = history.historicalFailures.reduce(
      (sum, p) => sum + p.metrics.hrErrorDelta, 0
    ) / history.historicalFailures.length;

    const improvementPercent = historicalMeanDelta > 0
      ? ((historicalMeanDelta - current.maxHRErrorDelta) / historicalMeanDelta) * 100
      : 100;

    return {
      currentDelta: current.maxHRErrorDelta,
      historicalMeanDelta,
      improvementPercent,
    };
  }

  private generateDetails(
    recurrenceDetected: boolean,
    matchedPatterns: PriorFailurePattern[],
    baselineComparison: PriorLearningResult['baselineComparison']
  ): string {
    if (!recurrenceDetected) {
      return `No prior failure recurrence detected. Improvement over baseline: ${baselineComparison.improvementPercent.toFixed(1)}%`;
    }

    const parts: string[] = ['Prior failure recurrence detected:'];
    
    if (matchedPatterns.length > 0) {
      parts.push(`Matched ${matchedPatterns.length} historical failure pattern(s).`);
    }
    
    if (baselineComparison.improvementPercent < 10) {
      parts.push(`Insufficient improvement over baseline (${baselineComparison.improvementPercent.toFixed(1)}%, need 10%+).`);
    }

    return parts.join(' ');
  }

  private calculateVariance(values: number[]): number {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  // ============= LOCAL CACHE (In-Memory) =============
  
  private static localCache: PriorFailurePattern[] = [];

  private addToLocalCache(pattern: PriorFailurePattern): void {
    FairnessPriorLearningService.localCache.push(pattern);
    // Keep only last 50 failures
    if (FairnessPriorLearningService.localCache.length > 50) {
      FairnessPriorLearningService.localCache.shift();
    }
  }

  private async loadPriorHistory(): Promise<PriorFailureHistory> {
    return {
      historicalFailures: [...FairnessPriorLearningService.localCache],
      knownBadCoefficients: [],
      syntheticToRealGaps: [],
      totalFailures: FairnessPriorLearningService.localCache.length,
      lastFailure: FairnessPriorLearningService.localCache.length > 0
        ? FairnessPriorLearningService.localCache[FairnessPriorLearningService.localCache.length - 1].failedAt
        : null,
    };
  }

  /**
   * Clear the local cache (for testing)
   */
  static clearCache(): void {
    FairnessPriorLearningService.localCache = [];
  }
}

// Singleton instance
let priorLearningInstance: FairnessPriorLearningService | null = null;

export function getFairnessPriorLearningService(): FairnessPriorLearningService {
  if (!priorLearningInstance) {
    priorLearningInstance = new FairnessPriorLearningService();
  }
  return priorLearningInstance;
}
