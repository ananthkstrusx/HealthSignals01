/**
 * Fairness Auto-Remediation Service
 * Orchestrates automatic regeneration and validation to ensure HR delta ≤ 3%
 * 
 * Memory-optimized: Uses compression and sample capping to prevent crashes
 */

import { createRPPGSynthesisService } from './RPPGSynthesisService';
import { createFairnessValidationService, FairnessValidationInput } from './FairnessValidationService';
import {
  SyntheticIndividual,
  ECGGroundTruth,
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FairnessReport,
  FitzpatrickType,
} from '@/types/syntheticPipelineTypes';

// Memory optimization constants
const MAX_VALIDATION_SAMPLES = 10000; // Statistically sufficient for fairness audit
const SAMPLE_EVERY_N = 10; // Only keep every Nth sample for validation

export interface RemediationProgress {
  step: 'regenerating' | 'auditing' | 'complete' | 'failed';
  percent: number;
  message: string;
}

export interface RemediationResult {
  success: boolean;
  hrErrorDelta: number;
  arrhythmiaRecallDelta: number;
  sqiDelta: number;
  report: FairnessReport;
  totalRecordsProcessed: number;
  passedThreshold: boolean;
}

export class FairnessAutoRemediationService {
  private rppgService = createRPPGSynthesisService();
  private fairnessService = createFairnessValidationService();
  private threshold = 0.03; // 3% max delta

  /**
   * Compress rPPG data for storage (downsample signals 10x)
   * Reduces memory footprint by ~90%
   */
  private compressForStorage(rppg: RPPGSynthesisOutput): RPPGSynthesisOutput {
    const downsample = (arr: number[]) => arr.filter((_, i) => i % 10 === 0);
    return {
      ...rppg,
      rgbSignal: {
        red: downsample(rppg.rgbSignal.red),
        green: downsample(rppg.rgbSignal.green),
        blue: downsample(rppg.rgbSignal.blue),
      },
      cheekSignal: downsample(rppg.cheekSignal),
      foreheadSignal: downsample(rppg.foreheadSignal),
    };
  }

  /**
   * Create lightweight validation sample (only essential data for HR estimation)
   */
  private createLightweightSample(
    individual: SyntheticIndividual,
    rppg: RPPGSynthesisOutput,
    labels: ECGDerivedLabels
  ): FairnessValidationInput {
    // Only store compressed green signal (sufficient for HR estimation)
    const compressedGreen = rppg.rgbSignal.green.filter((_, i) => i % 10 === 0);
    
    return {
      individual,
      rppg: {
        ...rppg,
        rgbSignal: {
          red: [], // Empty - not needed for validation
          green: compressedGreen,
          blue: [], // Empty - not needed for validation
        },
        cheekSignal: [], // Empty - not needed for validation
        foreheadSignal: [], // Empty - not needed for validation
      },
      labels,
    };
  }

  /**
   * Run full auto-remediation:
   * 1. Regenerate rPPG with aggressive compensation
   * 2. Run fairness audit
   * 3. Return pass/fail with metrics
   */
  async runAutoRemediation(
    individuals: SyntheticIndividual[],
    ecgData: ECGGroundTruth[],
    labels: ECGDerivedLabels[],
    onProgress: (progress: RemediationProgress) => void,
    saveRPPGBatch?: (batchIndex: number, rppgData: RPPGSynthesisOutput[]) => Promise<boolean>
  ): Promise<RemediationResult> {
    const totalRecords = Math.min(individuals.length, ecgData.length, labels.length);
    
    if (totalRecords === 0) {
      onProgress({
        step: 'failed',
        percent: 0,
        message: 'No data available for remediation'
      });
      
      return {
        success: false,
        hrErrorDelta: 0,
        arrhythmiaRecallDelta: 0,
        sqiDelta: 0,
        report: this.createEmptyReport(),
        totalRecordsProcessed: 0,
        passedThreshold: false,
      };
    }

    // Step 1: Regenerate rPPG data with fairness compensation
    onProgress({
      step: 'regenerating',
      percent: 0,
      message: 'Starting rPPG regeneration with fairness compensation...'
    });

    // Memory-optimized: Only store lightweight samples for validation
    const validationSamples: FairnessValidationInput[] = [];
    const batchSize = 100;
    let batchIndex = 0;
    let currentBatch: RPPGSynthesisOutput[] = [];
    let totalProcessed = 0;

    for (let i = 0; i < totalRecords; i++) {
      const individual = individuals[i];
      const ecg = ecgData[i];
      const label = labels[i];

      if (!individual || !ecg || !label) continue;

      // Generate with new compensation factors
      const rppg = this.rppgService.synthesizeRPPG(individual, ecg, label);
      currentBatch.push(rppg);
      totalProcessed++;

      // Collect lightweight sample for validation (capped and sampled)
      if (validationSamples.length < MAX_VALIDATION_SAMPLES && totalProcessed % SAMPLE_EVERY_N === 0) {
        validationSamples.push(this.createLightweightSample(individual, rppg, label));
      }

      // Save batch if provided
      if (saveRPPGBatch && currentBatch.length >= batchSize) {
        // Compress before saving to database
        const compressedBatch = currentBatch.map(r => this.compressForStorage(r));
        await saveRPPGBatch(batchIndex, compressedBatch);
        
        // Clear for GC
        currentBatch.length = 0;
        batchIndex++;
      }

      // Update progress every 100 records
      if ((i + 1) % 100 === 0 || i === totalRecords - 1) {
        const percent = Math.round((i + 1) / totalRecords * 50); // 0-50% for regeneration
        onProgress({
          step: 'regenerating',
          percent,
          message: `Regenerating rPPG: ${(i + 1).toLocaleString()} / ${totalRecords.toLocaleString()}`
        });
        
        // Yield for UI
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
    }

    // Save final batch
    if (saveRPPGBatch && currentBatch.length > 0) {
      const compressedBatch = currentBatch.map(r => this.compressForStorage(r));
      await saveRPPGBatch(batchIndex, compressedBatch);
      currentBatch.length = 0; // Clear for GC
    }

    // Step 2: Run Fairness Audit on sampled data
    onProgress({
      step: 'auditing',
      percent: 55,
      message: `Running Fairness Audit on ${validationSamples.length.toLocaleString()} samples...`
    });

    // Generate fairness report from lightweight samples
    onProgress({
      step: 'auditing',
      percent: 80,
      message: 'Computing fairness metrics...'
    });

    const report = this.fairnessService.generateFairnessReport(validationSamples);

    // Step 3: Return results
    const passedThreshold = report.allDeltasWithinThreshold;
    
    onProgress({
      step: 'complete',
      percent: 100,
      message: passedThreshold 
        ? `Fairness Audit PASSED - HR Delta: ${(report.maxHRErrorDelta * 100).toFixed(2)}%`
        : `Fairness Audit FAILED - HR Delta: ${(report.maxHRErrorDelta * 100).toFixed(2)}%`
    });

    return {
      success: true,
      hrErrorDelta: report.maxHRErrorDelta,
      arrhythmiaRecallDelta: report.maxArrhythmiaRecallDelta,
      sqiDelta: report.maxSQIDelta,
      report,
      totalRecordsProcessed: totalProcessed,
      passedThreshold,
    };
  }

  /**
   * Streaming mode remediation - processes data from database in batches
   * Memory-optimized with compression and sample capping
   */
  async runStreamingRemediation(
    loadPopulationBatch: (batchIndex: number) => Promise<SyntheticIndividual[]>,
    loadECGBatch: (batchIndex: number) => Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }>,
    totalBatches: number,
    onProgress: (progress: RemediationProgress) => void,
    saveRPPGBatch?: (batchIndex: number, rppgData: RPPGSynthesisOutput[]) => Promise<boolean>
  ): Promise<RemediationResult> {
    // Collect lightweight validation samples for fairness audit (capped)
    const validationSamples: FairnessValidationInput[] = [];
    let totalProcessed = 0;
    let rppgBatchIndex = 0;

    onProgress({
      step: 'regenerating',
      percent: 0,
      message: 'Starting streaming regeneration (memory-optimized)...'
    });

    for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
      try {
        const individuals = await loadPopulationBatch(batchIdx);
        const { ecgData, labels } = await loadECGBatch(batchIdx);

        if (individuals.length === 0 || ecgData.length === 0) continue;

        const batchLength = Math.min(individuals.length, ecgData.length, labels.length);
        const currentBatch: RPPGSynthesisOutput[] = [];

        for (let i = 0; i < batchLength; i++) {
          const individual = individuals[i];
          const ecg = ecgData[i];
          const label = labels[i];

          if (!individual || !ecg || !label) continue;

          const rppg = this.rppgService.synthesizeRPPG(individual, ecg, label);
          currentBatch.push(rppg);
          totalProcessed++;

          // Collect lightweight sample for validation (capped and sampled)
          if (validationSamples.length < MAX_VALIDATION_SAMPLES && totalProcessed % SAMPLE_EVERY_N === 0) {
            validationSamples.push(this.createLightweightSample(individual, rppg, label));
          }
        }

        // Compress and save batch
        if (saveRPPGBatch && currentBatch.length > 0) {
          const compressedBatch = currentBatch.map(r => this.compressForStorage(r));
          await saveRPPGBatch(rppgBatchIndex, compressedBatch);
          rppgBatchIndex++;
        }

        // Clear batch for GC
        currentBatch.length = 0;

        // Update progress
        const percent = Math.round((batchIdx + 1) / totalBatches * 50);
        onProgress({
          step: 'regenerating',
          percent,
          message: `Regenerating batch ${batchIdx + 1}/${totalBatches} (${totalProcessed.toLocaleString()} records, ${validationSamples.length.toLocaleString()} samples)`
        });

        await new Promise(resolve => requestAnimationFrame(resolve));
      } catch (error) {
        console.error(`Error processing batch ${batchIdx}:`, error);
        continue;
      }
    }

    // Run audit on lightweight samples
    onProgress({
      step: 'auditing',
      percent: 60,
      message: `Running Fairness Audit on ${validationSamples.length.toLocaleString()} samples...`
    });

    const report = this.fairnessService.generateFairnessReport(validationSamples);

    onProgress({
      step: 'complete',
      percent: 100,
      message: report.allDeltasWithinThreshold
        ? `PASSED - HR Delta: ${(report.maxHRErrorDelta * 100).toFixed(2)}%`
        : `FAILED - HR Delta: ${(report.maxHRErrorDelta * 100).toFixed(2)}%`
    });

    return {
      success: true,
      hrErrorDelta: report.maxHRErrorDelta,
      arrhythmiaRecallDelta: report.maxArrhythmiaRecallDelta,
      sqiDelta: report.maxSQIDelta,
      report,
      totalRecordsProcessed: totalProcessed,
      passedThreshold: report.allDeltasWithinThreshold,
    };
  }

  private createEmptyReport(): FairnessReport {
    const emptyMetrics = { count: 0, hrError: 0, arrhythmiaRecall: 0, sqi: 0, p95Error: 0 };
    return {
      pipelineVersion: '1.2',
      generatedAt: new Date().toISOString(),
      fitzpatrickPerformance: {
        I: emptyMetrics, II: emptyMetrics, III: emptyMetrics,
        IV: emptyMetrics, V: emptyMetrics, VI: emptyMetrics,
      },
      regionPerformance: {
        US: emptyMetrics, India: emptyMetrics, SE_Asia: emptyMetrics,
        Middle_East: emptyMetrics, Israel: emptyMetrics, Mixed: emptyMetrics,
      },
      genderPerformance: { male: emptyMetrics, female: emptyMetrics },
      maxHRErrorDelta: 0,
      maxArrhythmiaRecallDelta: 0,
      maxSQIDelta: 0,
      allDeltasWithinThreshold: false,
      pipelineFailedOnViolation: true,
    };
  }
}

/**
 * Create fairness auto-remediation service
 */
export function createFairnessAutoRemediationService(): FairnessAutoRemediationService {
  return new FairnessAutoRemediationService();
}
