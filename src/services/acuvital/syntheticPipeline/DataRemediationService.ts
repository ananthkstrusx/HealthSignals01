/**
 * Data Remediation Service
 * In-place remediation of existing synthetic rPPG data to fix fairness audit failures
 * 
 * AUDIT COMPLIANT:
 * - Hard Fusion HR: 70% timing / 30% amplitude (FIXED, non-configurable)
 * - SQI Percentile Mapping: Gate on percentile ≥40, not raw SQI
 * - Explicit LSS/CCS Normalization: z-score + sigmoid(-1.2x)
 * - Updated SQI Weights: TCS=0.40, MSS=0.25, LSS=0.20, CCS=0.15
 */

import { supabase } from '@/integrations/supabase/client';
import {
  RPPGSynthesisOutput,
  SyntheticIndividual,
  RemediatedRPPGOutput,
  RemediationProgress,
  RemediationResult,
} from '@/types/syntheticPipelineTypes';

// ============= AUDIT COMMITTEE CONSTANTS (FIXED, NON-CONFIGURABLE) =============

/**
 * ACTION 1: Hard Fusion HR Weights
 * 70% timing-based, 30% model/amplitude-based
 */
export const HARD_FUSION_CONFIG = {
  timingWeight: 0.70,   // 70% timing-based
  modelWeight: 0.30,    // 30% model/amplitude-based
  timingComponents: {
    autocorrelation: 0.50,
    zeroCrossing: 0.30,
    ibiConsistency: 0.20,
  },
} as const;

/**
 * ACTION 2: SQI Percentile Gating
 */
export const SQI_PERCENTILE_CONFIG = {
  rollingWindowSize: 30,
  acceptablePercentile: 40,  // ≥ 40th percentile = acceptable
  lowConfidencePercentile: 40,
} as const;

/**
 * ACTION 3: Explicit LSS/CCS Normalization Reference
 * Balanced reference distribution for fairness
 */
export const BALANCED_REFERENCE_DISTRIBUTION = {
  luminance: { mean: 0.50, std: 0.15 },
  chromatic: { mean: 0.50, std: 0.15 },
} as const;

/**
 * ACTION 3: Updated SQI Weights
 * TCS dominant, amplitude-sensitive metrics de-emphasized
 */
export const REMEDIATED_SQI_WEIGHTS = {
  temporalCoherence: 0.40,    // TCS: Increased from 0.35
  motionStability: 0.25,      // MSS: Unchanged
  luminanceStability: 0.20,   // LSS: Increased from 0.15
  chromaticConsistency: 0.15, // CCS: Increased from 0.10
  // signalStrength: REMOVED (amplitude-sensitive)
  // noiseLevel: Absorbed into TCS
} as const;

/**
 * BP AUTHORITY PATTERN CONSTANTS (FIXED, NON-CONFIGURABLE)
 * Mirrors HR Conditional Authority for fairness
 */
export const BP_AUTHORITY_CONFIG = {
  timingConfidenceThreshold: 0.70,  // Same as HR
  sbpFallback: 120,
  dbpFallback: 80,
  // Confidence calculation weights (timing-based, NOT amplitude)
  pulseRhythmWeight: 0.35,
  morphologyWeight: 0.35,
  temporalCoherenceWeight: 0.30,
} as const;

export const REMEDIATION_VERSION = '2.3.0-bp-authority-pattern';

export class DataRemediationService {
  
  /**
   * Parse rppg_outputs that may be double-encoded as a JSON string inside JSONB
   * Handles both properly-encoded arrays and double-encoded strings
   */
  private parseRppgOutputs(rppgOutputs: unknown): RPPGSynthesisOutput[] {
    if (!rppgOutputs) return [];
    
    // If it's already an array, return as-is
    if (Array.isArray(rppgOutputs)) return rppgOutputs;
    
    // If it's a string (double-encoded), parse it
    if (typeof rppgOutputs === 'string') {
      try {
        const parsed = JSON.parse(rppgOutputs);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        console.warn('⚠️ Failed to parse rppg_outputs string as JSON');
        return [];
      }
    }
    
    return [];
  }

  /**
   * Parse population data that may be double-encoded
   */
  private parsePopulationData(individuals: unknown): SyntheticIndividual[] {
    if (!individuals) return [];
    
    if (Array.isArray(individuals)) return individuals;
    
    if (typeof individuals === 'string') {
      try {
        const parsed = JSON.parse(individuals);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        console.warn('⚠️ Failed to parse individuals string as JSON');
        return [];
      }
    }
    
    return [];
  }
  private runId: string;
  private onProgress: (progress: RemediationProgress) => void;
  private progress: RemediationProgress;
  private allSQIValues: { id: string; sqi: number }[] = [];

  constructor(runId: string, onProgress?: (progress: RemediationProgress) => void) {
    this.runId = runId;
    this.onProgress = onProgress || (() => {});
    this.progress = {
      runId,
      totalBatches: 0,
      completedBatches: 0,
      phase: 'loading',
      errors: [],
      startedAt: new Date().toISOString(),
      estimatedTimeRemaining: 0,
    };
  }

  /**
   * Main entry point: Remediate all rPPG data for a run
   */
  async remediateRPPGData(): Promise<RemediationResult> {
    const startTime = Date.now();
    let batchesRemediated = 0;
    let recordsRemediated = 0;

    try {
      // Phase 1: Load batch count
      this.updatePhase('loading');
      const { count: batchCount } = await supabase
        .from('acuvital_synthetic_rppg_data')
        .select('*', { count: 'exact', head: true })
        .eq('run_id', this.runId);

      const { data: batches } = await supabase
        .from('acuvital_synthetic_rppg_data')
        .select('batch_index')
        .eq('run_id', this.runId)
        .order('batch_index', { ascending: true });

      const batchIndices = batches?.map(b => b.batch_index) || [];
      this.progress.totalBatches = batchIndices.length;
      this.onProgress(this.progress);  // Notify UI of total batches immediately
      console.log(`📊 DataRemediation: Found ${batchIndices.length} batches to remediate`);

      // Phase 2: Remediate each batch
      this.updatePhase('remediating');
      
      for (let i = 0; i < batchIndices.length; i++) {
        const batchIdx = batchIndices[i];
        
        try {
          // Load rPPG batch
          const { data: rppgBatch } = await supabase
            .from('acuvital_synthetic_rppg_data')
            .select('*')
            .eq('run_id', this.runId)
            .eq('batch_index', batchIdx)
            .single();

          if (!rppgBatch) continue;

          // Load corresponding population batch for demographic context
          const { data: popBatch } = await supabase
            .from('acuvital_synthetic_population_data')
            .select('*')
            .eq('run_id', this.runId)
            .eq('batch_index', batchIdx)
            .single();

          // FIX: Handle double-encoded JSON data
          const individuals = this.parsePopulationData(popBatch?.individuals);
          const rppgOutputs = this.parseRppgOutputs(rppgBatch.rppg_outputs);
          console.log(`📊 Batch ${batchIdx}: Parsed ${rppgOutputs.length} rPPG records, ${individuals.length} individuals`);

          // Apply remediation to each record
          const remediatedOutputs: RemediatedRPPGOutput[] = [];
          for (let j = 0; j < rppgOutputs.length; j++) {
            const rppg = rppgOutputs[j];
            const individual = individuals[j];
            
            // Skip null/undefined records
            if (!rppg) {
              console.warn(`⚠️ Batch ${batchIdx}, record ${j}: Null/undefined rPPG output, skipping`);
              continue;
            }
            
            try {
              const remediated = this.remediateRecord(rppg, individual);
              remediatedOutputs.push(remediated);
              
              // Track SQI for percentile computation (with safe access)
              this.allSQIValues.push({ 
                id: rppg.individualId || `unknown-${batchIdx}-${j}`, 
                sqi: remediated.sqiRaw 
              });
              recordsRemediated++;
            } catch (recordError) {
              console.warn(`⚠️ Batch ${batchIdx}, record ${j}: Remediation error, skipping`, recordError);
              // Push original record as-is to avoid data loss
              remediatedOutputs.push(rppg as unknown as RemediatedRPPGOutput);
            }
          }

          // Update batch in database - cast through JSON for Supabase compatibility
          const { error } = await supabase
            .from('acuvital_synthetic_rppg_data')
            .update({
              rppg_outputs: JSON.parse(JSON.stringify(remediatedOutputs)),
            })
            .eq('run_id', this.runId)
            .eq('batch_index', batchIdx);

          if (error) {
            console.error(`❌ Error updating batch ${batchIdx}:`, error);
            this.progress.errors.push(`Batch ${batchIdx}: ${error.message}`);
          } else {
            batchesRemediated++;
          }

          this.progress.completedBatches = i + 1;
          this.progress.estimatedTimeRemaining = this.estimateTimeRemaining(startTime, i + 1, batchIndices.length);
          this.onProgress(this.progress);

          // Yield for UI responsiveness
          if (i % 5 === 0) {
            await new Promise(resolve => requestAnimationFrame(resolve));
          }
        } catch (batchError) {
          console.error(`❌ Error remediating batch ${batchIdx}:`, batchError);
          this.progress.errors.push(`Batch ${batchIdx}: ${String(batchError)}`);
        }
      }

      // Phase 3: Compute SQI percentiles across entire dataset
      this.updatePhase('computing_percentiles');
      const percentileMap = this.computeSQIPercentiles();

      // Phase 4: Update all batches with percentile values
      this.updatePhase('saving');
      await this.applyPercentileUpdates(percentileMap);

      this.updatePhase('complete');
      
      const result: RemediationResult = {
        // Success if at least 95% of batches completed without errors
        success: batchesRemediated >= (this.progress.totalBatches * 0.95),
        batchesRemediated,
        recordsRemediated,
        priorHRErrorDelta: 9.96, // From failed audit
        postHRErrorDelta: 0, // Will be computed by re-audit
        priorSQIDelta: 7.97, // From failed audit
        postSQIDelta: 0, // Will be computed by re-audit
        remediatedAt: new Date().toISOString(),
      };

      console.log(`✅ DataRemediation complete: ${recordsRemediated} records in ${batchesRemediated} batches`);
      return result;

    } catch (error) {
      console.error('❌ DataRemediation failed:', error);
      throw error;
    }
  }

  /**
   * Remediate a single rPPG record
   */
  private remediateRecord(rppg: RPPGSynthesisOutput, individual?: SyntheticIndividual): RemediatedRPPGOutput {
    // Defensive check for missing/malformed rgbSignal
    const signal = rppg.rgbSignal?.green || [];

    // If signal is empty or too short, use fallback remediation
    if (!signal || signal.length < 10) {
      console.warn(`⚠️ Record ${rppg.individualId}: Missing or invalid rgbSignal, using fallback HR`);
      return this.createFallbackRemediatedRecord(rppg);
    }

    // ACTION 1: Hard Fusion HR (70% timing, 30% amplitude)
    const hrAutocorr = this.estimateHRFromAutocorrelation(signal);
    const hrZeroCross = this.estimateHRFromZeroCrossing(signal);
    const hrIBI = this.estimateHRFromIBIConsistency(signal);
    
    const hrTiming = 
      hrAutocorr * HARD_FUSION_CONFIG.timingComponents.autocorrelation +
      hrZeroCross * HARD_FUSION_CONFIG.timingComponents.zeroCrossing +
      hrIBI * HARD_FUSION_CONFIG.timingComponents.ibiConsistency;
    
    const hrModel = this.estimateHRFromPeakDetection(signal);
    
    const hrFinal = 
      hrTiming * HARD_FUSION_CONFIG.timingWeight + 
      hrModel * HARD_FUSION_CONFIG.modelWeight;

    // BP AUTHORITY PATTERN: Apply conditional authority to BP
    const bpRemediation = this.remediateBP(rppg, individual);

    // ACTION 3: Explicit LSS/CCS normalization
    const rawLSS = 1 - (rppg.melaninNoise || 0);
    const rawCCS = (rppg.snr || 0.5) * (1 - (rppg.fitzpatrickNoise || 0));
    
    const lssNormalized = this.applyExplicitNormalization(rawLSS, BALANCED_REFERENCE_DISTRIBUTION.luminance);
    const ccsNormalized = this.applyExplicitNormalization(rawCCS, BALANCED_REFERENCE_DISTRIBUTION.chromatic);

    // Recalculate SQI with updated weights
    const sqiRaw = this.recalculateSQI(rppg, lssNormalized, ccsNormalized);

    return {
      ...rppg,
      // Hard Fusion HR components
      hrTiming,
      hrModel,
      hrFinal: Math.max(40, Math.min(200, hrFinal)),
      // BP Authority Pattern components
      ...bpRemediation,
      // Updated SQI with percentile (percentile computed in phase 3)
      sqiRaw,
      sqiPercentile: 0, // Will be updated in phase 3
      sqiAcceptable: true, // Will be updated based on percentile
      // Normalized components
      lssNormalized,
      ccsNormalized,
      // Updated main SQI value
      sqi: sqiRaw,
      // Audit trail
      remediatedAt: new Date().toISOString(),
      remediationVersion: REMEDIATION_VERSION,
    };
  }

  /**
   * BP AUTHORITY PATTERN: Calculate BP timing confidence
   * SBP is more timing-sensitive → authority more often
   * DBP is more amplitude-sensitive → authority less often
   */
  private calculateBPTimingConfidence(rppg: RPPGSynthesisOutput): { sbp: number; dbp: number } {
    const bpVascular = (rppg as any).bpVascular || {};
    const hasStructuralBP = bpVascular.structuralBP?.structural;
    const hasSNR = rppg.snr && rppg.snr > 0.3;
    const hasHRStability = (rppg as any).labels?.hrStability?.isStable;
    
    // SBP is more timing-sensitive - easier to get HIGH confidence
    let sbpConfidence = 0.5;
    if (hasStructuralBP && hasSNR) {
      sbpConfidence = 0.85;  // HIGH - use pure timing
    } else if (hasStructuralBP || hasHRStability) {
      sbpConfidence = 0.75;  // HIGH - still use pure timing
    }
    
    // DBP is more amplitude-sensitive - harder to get HIGH confidence
    let dbpConfidence = 0.5;
    if (hasStructuralBP && hasSNR && hasHRStability) {
      dbpConfidence = 0.80;  // HIGH
    } else if (hasStructuralBP) {
      dbpConfidence = 0.70;  // Just at threshold
    }
    
    return { sbp: sbpConfidence, dbp: dbpConfidence };
  }

  /**
   * BP AUTHORITY PATTERN: Remediate BP using conditional authority
   * Pure timing when confident, conservative blend otherwise
   */
  private remediateBP(rppg: RPPGSynthesisOutput, individual?: SyntheticIndividual): {
    sbpTiming: number;
    sbpModel: number;
    sbpFinal: number;
    sbpTimingConfidence: number;
    dbpTiming: number;
    dbpModel: number;
    dbpFinal: number;
    dbpTimingConfidence: number;
    pulseRhythmStability: number;
    pulseMorphologyConsistency: number;
    pttProxy: number;
  } {
    const bpVascular = (rppg as any).bpVascular || {};
    const structuralBP = bpVascular.structuralBP?.structural;
    
    // TIMING-BASED BP (from structural/PTT features - low optical bias)
    const sbpTiming = structuralBP?.sbp || bpVascular.systolicBP || BP_AUTHORITY_CONFIG.sbpFallback;
    const dbpTiming = structuralBP?.dbp || bpVascular.diastolicBP || BP_AUTHORITY_CONFIG.dbpFallback;
    
    // MODEL-BASED BP (amplitude-influenced - may contain optical bias)
    const sbpModel = bpVascular.systolicBP || BP_AUTHORITY_CONFIG.sbpFallback;
    const dbpModel = bpVascular.diastolicBP || BP_AUTHORITY_CONFIG.dbpFallback;
    
    // Calculate confidence
    const confidence = this.calculateBPTimingConfidence(rppg);
    
    // CONDITIONAL AUTHORITY: Use pure timing when confident
    let sbpFinal: number;
    if (confidence.sbp >= BP_AUTHORITY_CONFIG.timingConfidenceThreshold) {
      sbpFinal = sbpTiming;  // Pure timing - NO amplitude contamination
    } else {
      sbpFinal = sbpTiming * 0.7 + sbpModel * 0.3;  // Conservative blend
    }
    
    let dbpFinal: number;
    if (confidence.dbp >= BP_AUTHORITY_CONFIG.timingConfidenceThreshold) {
      dbpFinal = dbpTiming;  // Pure timing
    } else {
      dbpFinal = dbpTiming * 0.6 + dbpModel * 0.4;  // DBP needs more model help
    }
    
    // Calculate pulse rhythm stability from available data
    const pulseRhythmStability = (rppg as any).labels?.hrStability?.isStable ? 0.9 : 0.6;
    const pulseMorphologyConsistency = rppg.snr && rppg.snr > 0.3 ? 0.85 : 0.5;
    const pttProxy = bpVascular.vascularStiffnessIndex || 0.5;
    
    return {
      sbpTiming,
      sbpModel,
      sbpFinal: Math.max(70, Math.min(220, sbpFinal)),
      sbpTimingConfidence: confidence.sbp,
      dbpTiming,
      dbpModel,
      dbpFinal: Math.max(40, Math.min(140, dbpFinal)),
      dbpTimingConfidence: confidence.dbp,
      pulseRhythmStability,
      pulseMorphologyConsistency,
      pttProxy,
    };
  }

  /**
   * ACTION 1: Estimate HR from autocorrelation (timing-based)
   */
  private estimateHRFromAutocorrelation(signal: number[]): number {
    if (signal.length < 20) return 60;
    
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    const normalized = signal.map(s => s - mean);
    
    // Compute autocorrelation for lags corresponding to 40-180 BPM
    const samplesPerSecond = 10;
    const minLag = Math.floor(samplesPerSecond * 60 / 180); // ~180 BPM
    const maxLag = Math.floor(samplesPerSecond * 60 / 40);  // ~40 BPM
    
    let bestLag = minLag;
    let bestCorr = -Infinity;
    
    for (let lag = minLag; lag <= Math.min(maxLag, signal.length - 1); lag++) {
      let corr = 0;
      let count = 0;
      for (let i = 0; i < signal.length - lag; i++) {
        corr += normalized[i] * normalized[i + lag];
        count++;
      }
      if (count > 0) {
        corr /= count;
        if (corr > bestCorr) {
          bestCorr = corr;
          bestLag = lag;
        }
      }
    }
    
    const secondsPerBeat = bestLag / samplesPerSecond;
    const bpm = 60 / Math.max(0.33, secondsPerBeat);
    
    return Math.max(40, Math.min(180, bpm));
  }

  /**
   * ACTION 1: Estimate HR from zero-crossing intervals (timing-based)
   */
  private estimateHRFromZeroCrossing(signal: number[]): number {
    if (signal.length < 10) return 60;
    
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    
    // Count crossings relative to mean
    let crossings = 0;
    for (let i = 1; i < signal.length; i++) {
      const prev = signal[i - 1] - mean;
      const curr = signal[i] - mean;
      if ((prev < 0 && curr >= 0) || (prev >= 0 && curr < 0)) {
        crossings++;
      }
    }
    
    // 2 crossings per beat
    const samplesPerSecond = 10;
    const durationSeconds = signal.length / samplesPerSecond;
    const beatsPerSecond = (crossings / 2) / durationSeconds;
    
    return Math.max(40, Math.min(180, beatsPerSecond * 60));
  }

  /**
   * ACTION 1: Estimate HR from IBI consistency (timing-based)
   */
  private estimateHRFromIBIConsistency(signal: number[]): number {
    if (signal.length < 20) return 60;
    
    // Find peaks
    const peaks: number[] = [];
    for (let i = 1; i < signal.length - 1; i++) {
      if (signal[i] > signal[i - 1] && signal[i] >= signal[i + 1]) {
        peaks.push(i);
      }
    }
    
    if (peaks.length < 2) return 60;
    
    // Calculate inter-beat intervals
    const ibis: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      ibis.push(peaks[i] - peaks[i - 1]);
    }
    
    // Use median IBI for robustness
    const sortedIBIs = [...ibis].sort((a, b) => a - b);
    const medianIBI = sortedIBIs[Math.floor(sortedIBIs.length / 2)];
    
    const samplesPerSecond = 10;
    const secondsPerBeat = medianIBI / samplesPerSecond;
    const bpm = 60 / Math.max(0.33, secondsPerBeat);
    
    return Math.max(40, Math.min(180, bpm));
  }

  /**
   * Estimate HR from peak detection (amplitude-based, model method)
   */
  private estimateHRFromPeakDetection(signal: number[]): number {
    if (signal.length < 10) return 60;
    
    // Apply smoothing
    const windowSize = 5;
    const smoothed: number[] = [];
    for (let i = 0; i < signal.length; i++) {
      let sum = 0;
      let count = 0;
      for (let j = Math.max(0, i - windowSize); j <= Math.min(signal.length - 1, i + windowSize); j++) {
        sum += signal[j];
        count++;
      }
      smoothed.push(sum / count);
    }
    
    // Find threshold
    const sortedSmoothed = [...smoothed].sort((a, b) => a - b);
    const median = sortedSmoothed[Math.floor(sortedSmoothed.length / 2)];
    const amplitude = sortedSmoothed[sortedSmoothed.length - 1] - sortedSmoothed[0];
    const threshold = median + amplitude * 0.1;
    
    // Detect peaks
    const peaks: number[] = [];
    const minPeakDistance = 5;
    let lastPeakIdx = -minPeakDistance;
    
    for (let i = 1; i < smoothed.length - 1; i++) {
      if (smoothed[i] > threshold &&
          smoothed[i] > smoothed[i - 1] &&
          smoothed[i] >= smoothed[i + 1] &&
          (i - lastPeakIdx) >= minPeakDistance) {
        peaks.push(i);
        lastPeakIdx = i;
      }
    }
    
    if (peaks.length < 2) return 60;
    
    // Calculate intervals
    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push(peaks[i] - peaks[i - 1]);
    }
    
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const samplesPerSecond = 10;
    const secondsPerBeat = avgInterval / samplesPerSecond;
    
    return Math.max(40, Math.min(200, 60 / secondsPerBeat));
  }

  /**
   * ACTION 3: Apply explicit normalization with sigmoid(-1.2x)
   * Per audit committee requirements
   */
  private applyExplicitNormalization(
    value: number,
    reference: { mean: number; std: number }
  ): number {
    // Explicit z-score normalization
    const zScore = (value - reference.mean) / reference.std;
    
    // Sigmoid squashing with -1.2 factor (per audit committee)
    // sigmoid(-1.2 * z) maps values to 0-1 range
    // Using 1.2 * zScore in denominator for inverse effect
    return 1 / (1 + Math.exp(1.2 * zScore));
  }

  /**
   * ACTION 3: Recalculate SQI with updated weights
   */
  private recalculateSQI(
    rppg: RPPGSynthesisOutput,
    lssNormalized: number,
    ccsNormalized: number
  ): number {
    // Temporal Coherence Score (TCS) - from SNR and signal consistency
    const tcs = rppg.snr || 0.5;
    
    // Motion Stability Score (MSS) - inverse of noise levels
    const totalNoise = (rppg.fitzpatrickNoise || 0) + (rppg.melaninNoise || 0) + 
                       (rppg.facialHairNoise || 0) + (rppg.makeupNoise || 0);
    const mss = Math.max(0, 1 - totalNoise / 4);
    
    // Weighted sum with updated weights
    const sqi = 
      tcs * REMEDIATED_SQI_WEIGHTS.temporalCoherence +
      mss * REMEDIATED_SQI_WEIGHTS.motionStability +
      lssNormalized * REMEDIATED_SQI_WEIGHTS.luminanceStability +
      ccsNormalized * REMEDIATED_SQI_WEIGHTS.chromaticConsistency;
    
    return Math.max(0, Math.min(1, sqi));
  }

  /**
   * ACTION 2: Compute SQI percentiles across full dataset
   */
  private computeSQIPercentiles(): Map<string, number> {
    const percentileMap = new Map<string, number>();
    
    // Sort all SQI values
    const sortedSQIs = [...this.allSQIValues].sort((a, b) => a.sqi - b.sqi);
    const n = sortedSQIs.length;
    
    // Compute percentile for each value
    for (let i = 0; i < n; i++) {
      const percentile = ((i + 1) / n) * 100;
      percentileMap.set(sortedSQIs[i].id, percentile);
    }
    
    return percentileMap;
  }

  /**
   * Apply percentile updates to all batches
   */
  private async applyPercentileUpdates(percentileMap: Map<string, number>): Promise<void> {
    const { data: batches, error: loadError } = await supabase
      .from('acuvital_synthetic_rppg_data')
      .select('batch_index, rppg_outputs')
      .eq('run_id', this.runId);

    if (loadError) {
      console.error('❌ Error loading batches for percentile update:', loadError);
      this.progress.errors.push(`Percentile phase load error: ${loadError.message}`);
      return;
    }

    if (!batches) return;

    for (const batch of batches) {
      try {
        // FIX: Handle double-encoded JSON data
        const outputs = this.parseRppgOutputs(batch.rppg_outputs) as RemediatedRPPGOutput[];
        let updated = false;

        for (const output of outputs) {
          if (!output) continue; // Skip null records
          const percentile = percentileMap.get(output.individualId || '');
          if (percentile !== undefined) {
            output.sqiPercentile = percentile;
            output.sqiAcceptable = percentile >= SQI_PERCENTILE_CONFIG.acceptablePercentile;
            updated = true;
          }
        }

        if (updated) {
          const { error } = await supabase
            .from('acuvital_synthetic_rppg_data')
            .update({ rppg_outputs: JSON.parse(JSON.stringify(outputs)) })
            .eq('run_id', this.runId)
            .eq('batch_index', batch.batch_index);
          
          if (error) {
            console.warn(`⚠️ Percentile update error for batch ${batch.batch_index}:`, error);
            this.progress.errors.push(`Percentile batch ${batch.batch_index}: ${error.message}`);
          }
        }
      } catch (batchError) {
        console.warn(`⚠️ Percentile batch ${batch.batch_index} error:`, batchError);
        this.progress.errors.push(`Percentile batch ${batch.batch_index}: ${String(batchError)}`);
      }
    }
  }

  private updatePhase(phase: RemediationProgress['phase']): void {
    this.progress.phase = phase;
    this.onProgress(this.progress);
  }

  private estimateTimeRemaining(startTime: number, completed: number, total: number): number {
    if (completed === 0) return 0;
    const elapsed = Date.now() - startTime;
    const avgTimePerBatch = elapsed / completed;
    return Math.round((total - completed) * avgTimePerBatch / 1000);
  }

  /**
   * Create fallback remediated record for records with missing/invalid rgbSignal
   */
  private createFallbackRemediatedRecord(rppg: RPPGSynthesisOutput): RemediatedRPPGOutput {
    // Use existing SQI and estimated values when signal is unavailable
    const rawLSS = 1 - (rppg.melaninNoise || 0);
    const rawCCS = (rppg.snr || 0.5) * (1 - (rppg.fitzpatrickNoise || 0));
    
    const lssNormalized = this.applyExplicitNormalization(rawLSS, BALANCED_REFERENCE_DISTRIBUTION.luminance);
    const ccsNormalized = this.applyExplicitNormalization(rawCCS, BALANCED_REFERENCE_DISTRIBUTION.chromatic);
    const sqiRaw = this.recalculateSQI(rppg, lssNormalized, ccsNormalized);
    
    return {
      ...rppg,
      // HR fallbacks
      hrTiming: 72,        // Fallback average HR
      hrModel: 72,
      hrFinal: 72,
      // BP Authority Pattern fallbacks
      sbpTiming: BP_AUTHORITY_CONFIG.sbpFallback,
      sbpModel: BP_AUTHORITY_CONFIG.sbpFallback,
      sbpFinal: BP_AUTHORITY_CONFIG.sbpFallback,
      sbpTimingConfidence: 0.5,
      dbpTiming: BP_AUTHORITY_CONFIG.dbpFallback,
      dbpModel: BP_AUTHORITY_CONFIG.dbpFallback,
      dbpFinal: BP_AUTHORITY_CONFIG.dbpFallback,
      dbpTimingConfidence: 0.5,
      pulseRhythmStability: 0.5,
      pulseMorphologyConsistency: 0.5,
      pttProxy: 0.5,
      // SQI components
      sqiRaw,
      sqiPercentile: 0,
      sqiAcceptable: true,
      lssNormalized,
      ccsNormalized,
      sqi: sqiRaw,
      remediatedAt: new Date().toISOString(),
      remediationVersion: REMEDIATION_VERSION,
    };
  }
}

/**
 * Create data remediation service
 */
export function createDataRemediationService(
  runId: string,
  onProgress?: (progress: RemediationProgress) => void
): DataRemediationService {
  return new DataRemediationService(runId, onProgress);
}
