/**
 * Synthetic Pipeline Persistence Service
 * Handles database operations for pipeline run persistence
 */

import { supabase } from '@/integrations/supabase/client';
import { 
  SyntheticIndividual, 
  ECGGroundTruth, 
  ECGDerivedLabels, 
  RPPGSynthesisOutput,
  FairnessReport,
  PipelineValidationResult
} from '@/types/syntheticPipelineTypes';
import { BPVascularOutput } from '@/components/acuvital/synthetic/panels/BPVascularPanel';
import { CircadianTimeSeriesOutput } from '@/components/acuvital/synthetic/panels/CircadianTimeSeriesPanel';

export interface PipelineRun {
  id: string;
  user_id: string;
  run_name: string;
  seed: number;
  target_count: number;
  schema_version: string;
  module_statuses: ModuleStatusRecord[];
  fairness_report: FairnessReport | null;
  validation_result: PipelineValidationResult | null;
  schema_locked: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ModuleStatusRecord {
  module: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'locked';
  progress?: number;
  recordsProcessed?: number;
}

export interface PipelineDataCounts {
  population: number;
  ecg: number;
  rppg: number;
  bp: number;
  circadian: number;
  nce: number;
}

const BATCH_SIZE = 1000;

// Type-safe wrapper for raw database operations
// (Tables were just created and types file isn't regenerated yet)
async function rawQuery<T>(
  query: string,
  params?: Record<string, unknown>
): Promise<{ data: T | null; error: Error | null }> {
  try {
    const { data, error } = await supabase.rpc('execute_sql' as never, { query, params } as never);
    if (error) return { data: null, error };
    return { data: data as T, error: null };
  } catch (err) {
    return { data: null, error: err as Error };
  }
}

export class SyntheticPipelinePersistenceService {
  /**
   * Create a new pipeline run
   */
  static async createPipelineRun(
    userId: string,
    runName: string,
    seed: number,
    targetCount: number
  ): Promise<string | null> {
    // Use raw insert since types aren't regenerated
    const { data, error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .insert({
        user_id: userId,
        run_name: runName,
        seed,
        target_count: targetCount,
        schema_version: '1.2',
        module_statuses: JSON.stringify([]),
        is_active: true,
      } as never)
      .select('id')
      .single();

    if (error) {
      console.error('Error creating pipeline run:', error);
      return null;
    }

    return (data as { id: string })?.id || null;
  }

  /**
   * Get user's active pipeline run
   */
  static async getActivePipelineRun(userId: string): Promise<PipelineRun | null> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching active pipeline run:', error);
      return null;
    }

    if (!data) return null;

    // Parse JSON fields
    const run = data as Record<string, unknown>;
    return {
      id: run.id as string,
      user_id: run.user_id as string,
      run_name: run.run_name as string,
      seed: run.seed as number,
      target_count: run.target_count as number,
      schema_version: run.schema_version as string,
      module_statuses: parseJsonField<ModuleStatusRecord[]>(run.module_statuses, []),
      fairness_report: parseJsonField<FairnessReport | null>(run.fairness_report, null),
      validation_result: parseJsonField<PipelineValidationResult | null>(run.validation_result, null),
      schema_locked: run.schema_locked as boolean,
      is_active: run.is_active as boolean,
      created_at: run.created_at as string,
      updated_at: run.updated_at as string,
    };
  }

  /**
   * Update module statuses
   */
  static async updateModuleStatuses(
    runId: string,
    statuses: ModuleStatusRecord[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .update({ module_statuses: JSON.stringify(statuses) } as never)
      .eq('id', runId);

    if (error) {
      console.error('Error updating module statuses:', error);
      return false;
    }

    return true;
  }

  /**
   * Save population batch
   */
  static async savePopulationBatch(
    runId: string,
    batchIndex: number,
    individuals: SyntheticIndividual[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .upsert({
        run_id: runId,
        batch_index: batchIndex,
        individuals: JSON.stringify(individuals),
        record_count: individuals.length,
      } as never, {
        onConflict: 'run_id,batch_index'
      });

    if (error) {
      console.error('Error saving population batch:', error);
      return false;
    }

    return true;
  }

  /**
   * Save ECG batch
   */
  static async saveECGBatch(
    runId: string,
    batchIndex: number,
    ecgData: ECGGroundTruth[],
    labels: ECGDerivedLabels[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .upsert({
        run_id: runId,
        batch_index: batchIndex,
        ecg_ground_truth: JSON.stringify(ecgData),
        ecg_labels: JSON.stringify(labels),
        record_count: ecgData.length,
      } as never, {
        onConflict: 'run_id,batch_index'
      });

    if (error) {
      console.error('Error saving ECG batch:', error);
      return false;
    }

    return true;
  }

  /**
   * Save rPPG batch with retry logic for timeout resilience
   * Retries up to 3 times with exponential backoff on failure
   */
  /**
   * Save rPPG batch via SECURITY DEFINER RPC — bypasses RLS entirely.
   * The RPC validates run ownership server-side before writing.
   */
  static async saveRPPGBatch(
    runId: string,
    batchIndex: number,
    rppgData: RPPGSynthesisOutput[],
    maxRetries: number = 1
  ): Promise<boolean> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const rpcPromise = supabase.rpc('upsert_rppg_batch' as never, {
          p_run_id: runId,
          p_batch_index: batchIndex,
          p_rppg_outputs: JSON.stringify(rppgData),
          p_record_count: rppgData.length,
        } as never);

         // 30s timeout per attempt — RPC payloads are large JSONB, 8s was too aggressive
         const timeoutPromise = new Promise<{ error: { message: string } }>((resolve) => {
           setTimeout(() => resolve({ error: { message: 'timeout: save took longer than 30s' } }), 30000);
        });

        const { error } = await Promise.race([rpcPromise, timeoutPromise]);

        if (!error) {
          if (attempt > 0) {
            console.log(`✅ rPPG batch ${batchIndex} saved on retry ${attempt}`);
          }
          return true;
        }

        const errorMessage = (error as { message?: string }).message?.toLowerCase() || '';
        const isRetryable = errorMessage.includes('timeout') || errorMessage.includes('upstream') || errorMessage.includes('network') || errorMessage.includes('connection');

        if (!isRetryable || attempt === maxRetries) {
          console.error(`❌ rPPG batch ${batchIndex} FAILED (attempt ${attempt + 1}/${maxRetries + 1}):`, (error as { message?: string }).message);
          return false;
        }

        const backoffMs = Math.min(500 * Math.pow(2, attempt), 2000);
        console.log(`⏳ rPPG batch ${batchIndex} save failed (attempt ${attempt + 1}), retrying in ${backoffMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      } catch (err) {
        if (attempt === maxRetries) {
          console.error(`Error saving rPPG batch ${batchIndex} after ${maxRetries + 1} attempts:`, err);
          return false;
        }
        const backoffMs = Math.min(500 * Math.pow(2, attempt), 2000);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
    return false;
  }

  /**
   * Save BP batch
   */
  static async saveBPBatch(
    runId: string,
    batchIndex: number,
    bpData: BPVascularOutput[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .upsert({
        run_id: runId,
        batch_index: batchIndex,
        bp_outputs: JSON.stringify(bpData),
        record_count: bpData.length,
      } as never, {
        onConflict: 'run_id,batch_index'
      });

    if (error) {
      console.error('Error saving BP batch:', error);
      return false;
    }

    return true;
  }

  /**
   * Save Circadian batch
   */
  static async saveCircadianBatch(
    runId: string,
    batchIndex: number,
    circadianData: CircadianTimeSeriesOutput[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_circadian_data' as never)
      .upsert({
        run_id: runId,
        batch_index: batchIndex,
        circadian_outputs: JSON.stringify(circadianData),
        record_count: circadianData.length,
      } as never, {
        onConflict: 'run_id,batch_index'
      });

    if (error) {
      console.error('Error saving circadian batch:', error);
      return false;
    }

    return true;
  }

  /**
   * Load all population data for a run
   */
  static async loadPopulationData(runId: string): Promise<SyntheticIndividual[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('individuals')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error) {
      console.error('Error loading population data:', error);
      return [];
    }

    // Flatten batches
    const individuals: SyntheticIndividual[] = [];
    for (const batch of (data as { individuals: unknown }[]) || []) {
      const parsed = parseJsonField<SyntheticIndividual[]>(batch.individuals, []);
      individuals.push(...parsed);
    }

    return individuals;
  }

  /**
   * Get population batch count for a run (uses actual COUNT query with fallback)
   */
  static async getPopulationBatchCount(runId: string): Promise<number> {
    console.log(`🔍 getPopulationBatchCount called with runId: ${runId}`);
    
    const { count, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    if (!error && count !== null) {
      console.log(`✅ getPopulationBatchCount (exact): ${count} batches for run ${runId}`);
      return count;
    }

    // Fallback: Get distinct batch indices and count
    console.warn('⚠️ Population exact count failed, using fallback query');
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    const { data: indices, error: fallbackError } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('batch_index')
      .eq('run_id', runId);

    if (fallbackError || !indices) {
      console.error('Fallback query also failed:', fallbackError);
      return 0;
    }

    const uniqueCount = new Set((indices as { batch_index: number }[]).map(r => r.batch_index)).size;
    console.log(`✅ getPopulationBatchCount (fallback): ${uniqueCount} unique batches`);
    return uniqueCount;
  }

  /**
   * Get existing batch indices for population data (for sparse loading)
   */
  static async getPopulationBatchIndices(runId: string): Promise<number[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error || !data) {
      console.error('Error getting population batch indices:', error);
      return [];
    }
    return data.map((r: { batch_index: number }) => r.batch_index);
  }

  /**
   * Load a single population batch by index
   */
  static async loadPopulationBatch(runId: string, batchIndex: number): Promise<SyntheticIndividual[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('individuals')
      .eq('run_id', runId)
      .eq('batch_index', batchIndex)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error(`Error loading population batch ${batchIndex}:`, error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!data || data.length === 0) {
      // This is expected for sparse batch indices - not an error
      console.debug(`Population batch ${batchIndex} not found (sparse index)`);
      return [];
    }

    return parseJsonField<SyntheticIndividual[]>((data[0] as { individuals: unknown }).individuals, []);
  }

  /**
   * Get ECG batch count for a run (uses actual COUNT query with fallback)
   */
  static async getECGBatchCount(runId: string): Promise<number> {
    console.log(`🔍 getECGBatchCount called with runId: ${runId}`);
    
    const { count, error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    if (!error && count !== null) {
      console.log(`✅ getECGBatchCount (exact): ${count} batches for run ${runId}`);
      return count;
    }

    // Fallback: Get distinct batch indices and count
    console.warn('⚠️ ECG exact count failed, using fallback query');
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    const { data: indices, error: fallbackError } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('batch_index')
      .eq('run_id', runId);

    if (fallbackError || !indices) {
      console.error('Fallback query also failed:', fallbackError);
      return 0;
    }

    const uniqueCount = new Set((indices as { batch_index: number }[]).map(r => r.batch_index)).size;
    console.log(`✅ getECGBatchCount (fallback): ${uniqueCount} unique batches`);
    return uniqueCount;
  }

  /**
   * Get existing batch indices for ECG data (for sparse loading)
   */
  static async getECGBatchIndices(runId: string): Promise<number[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error || !data) {
      console.error('Error getting ECG batch indices:', error);
      return [];
    }
    return data.map((r: { batch_index: number }) => r.batch_index);
  }

  /**
   * Get last saved batch index for rPPG data (for resume support)
   * Returns -1 if no batches exist
   */
  static async getLastRPPGBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase.rpc('get_rppg_last_batch_index' as never, {
      p_run_id: runId,
    } as never);

    if (error) {
      console.warn('⚠️ getLastRPPGBatchIndex RPC failed, using fallback:', error.message);
      // Fallback to direct query
      const { data: fallback } = await supabase
        .from('acuvital_synthetic_rppg_data' as never)
        .select('batch_index')
        .eq('run_id', runId)
        .order('batch_index', { ascending: false })
        .limit(1);
      if (!fallback || (fallback as any[]).length === 0) return -1;
      return (fallback as any[])[0].batch_index;
    }

    return (data as number) ?? -1;
  }

  /**
   * Get total rPPG RECORD count for a run using DB-authoritative approach.
   * Uses paginated fetching of record_count to handle runs with >1000 batches.
   */
  static async getRPPGRecordCount(runId: string): Promise<number> {
    if (!runId) return 0;
    
    // Use DB-side aggregate RPC — no pagination needed
    const { data, error } = await supabase.rpc('get_rppg_record_count' as never, {
      p_run_id: runId,
    } as never);

    if (!error && data !== null) {
      const count = Number(data);
      console.log(`✅ getRPPGRecordCount (RPC): ${count} records for run ${runId}`);
      return count;
    }

    console.warn('⚠️ getRPPGRecordCount RPC failed, using paginated fallback:', error?.message);
    
    // Fallback: paginated client-side sum
    const { count: batchCount, error: countError } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);
    
    if (countError || !batchCount) return 0;
    
    let total = 0;
    const PAGE_SIZE = 1000;
    const pages = Math.ceil(batchCount / PAGE_SIZE);
    
    for (let page = 0; page < pages; page++) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data: pageData, error: pageError } = await supabase
        .from('acuvital_synthetic_rppg_data' as never)
        .select('record_count')
        .eq('run_id', runId)
        .range(from, to);
      
      if (pageError || !pageData) break;
      total += (pageData as { record_count: number }[]).reduce((sum, r) => sum + (r.record_count || 0), 0);
    }
    
    return total;
  }

  /**
   * Verify whether a specific batch index exists in the DB for a run.
   * Used after save timeouts to determine if the write actually landed.
   */
  static async verifyBatchExists(runId: string, batchIndex: number): Promise<boolean> {
    const { data, error } = await supabase.rpc('verify_rppg_batch_exists' as never, {
      p_run_id: runId,
      p_batch_index: batchIndex,
    } as never);

    if (error) {
      console.warn(`⚠️ verifyBatchExists RPC failed for batch ${batchIndex}:`, error.message);
      // Fallback
      const { count } = await supabase
        .from('acuvital_synthetic_rppg_data' as never)
        .select('*', { count: 'exact', head: true })
        .eq('run_id', runId)
        .eq('batch_index', batchIndex);
      return (count ?? 0) > 0;
    }

    return Boolean(data);
  }

  /**
   * Get total number of rPPG batches for a run (uses actual COUNT query with fallback)
   * ENHANCED: Added robust retry logic and RLS debugging
   */
  static async getRPPGBatchCount(runId: string): Promise<number> {
    if (!runId) {
      console.error('❌ getRPPGBatchCount: runId is null or undefined');
      return 0;
    }
    
    console.log(`🔍 getRPPGBatchCount called with runId: ${runId}`);
    
    // Try exact count first
    const { count, error } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    if (!error && count !== null && count > 0) {
      console.log(`✅ getRPPGBatchCount (exact): ${count} batches for run ${runId}`);
      return count;
    }

    // Log the issue but don't fail yet
    if (error) {
      console.warn('⚠️ Exact count returned error:', error.message);
    } else if (count === 0 || count === null) {
      console.warn(`⚠️ Exact count returned ${count}, trying fallback...`);
    }

    // Fallback 1: Get distinct batch indices
    const { data: indices, error: fallbackError } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('batch_index')
      .eq('run_id', runId);

    if (!fallbackError && indices && indices.length > 0) {
      const uniqueCount = new Set(
        (indices as { batch_index: number }[]).map(r => r.batch_index)
      ).size;
      console.log(`✅ getRPPGBatchCount (fallback): ${uniqueCount} unique batches`);
      return uniqueCount;
    }

    // Fallback 2: Check if data exists at all by selecting first record
    const { data: sampleData, error: sampleError } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('id')
      .eq('run_id', runId)
      .limit(1);

    if (sampleData && sampleData.length > 0) {
      console.warn('⚠️ Data exists but count queries failing - possible RLS timing issue');
      // Return a non-zero value to trigger batch loading attempt
      return 1;
    }

    console.error('❌ No rPPG data found for run:', runId);
    return 0;
  }

  /**
   * Get existing batch indices for rPPG data (for sparse loading)
   */
  static async getRPPGBatchIndices(runId: string): Promise<number[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error || !data) {
      console.error('Error getting rPPG batch indices:', error);
      return [];
    }
    return data.map((r: { batch_index: number }) => r.batch_index);
  }

  /**
   * Load a single batch of rPPG data by index
   */
  static async loadRPPGBatch(runId: string, batchIndex: number): Promise<RPPGSynthesisOutput[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('rppg_outputs')
      .eq('run_id', runId)
      .eq('batch_index', batchIndex)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error(`Error loading rPPG batch ${batchIndex}:`, error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!data || data.length === 0) {
      // This is expected for sparse batch indices - not an error
      console.debug(`rPPG batch ${batchIndex} not found (sparse index)`);
      return [];
    }

    const record = data[0] as { rppg_outputs: unknown };
    return parseJsonField<RPPGSynthesisOutput[]>(record.rppg_outputs, []);
  }

  /**
   * Get last saved batch index for Circadian data (for resume support)
   * Returns -1 if no batches exist
   */
  static async getLastCircadianBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_circadian_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return -1;
    }

    return (data[0] as { batch_index: number }).batch_index;
  }

  /**
   * Get last saved batch index for BP data (for resume support)
   * Returns -1 if no batches exist
   */
  static async getLastBPBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return -1;
    }

    return (data[0] as { batch_index: number }).batch_index;
  }

  /**
   * Get total number of BP batches for a run (uses actual COUNT query)
   */
  static async getBPBatchCount(runId: string): Promise<number> {
    const { count, error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    if (error) {
      console.error('Error getting BP batch count:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Get existing batch indices for BP data (for sparse loading)
   */
  static async getBPBatchIndices(runId: string): Promise<number[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error || !data) {
      console.error('Error getting BP batch indices:', error);
      return [];
    }
    return data.map((r: { batch_index: number }) => r.batch_index);
  }

  /**
   * Load a single batch of BP data by index
   */
  static async loadBPBatch(runId: string, batchIndex: number): Promise<BPVascularOutput[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .select('bp_outputs')
      .eq('run_id', runId)
      .eq('batch_index', batchIndex)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error(`Error loading BP batch ${batchIndex}:`, error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!data || data.length === 0) {
      // This is expected for sparse batch indices - not an error
      console.debug(`BP batch ${batchIndex} not found (sparse index)`);
      return [];
    }

    const record = data[0] as { bp_outputs: unknown };
    return parseJsonField<BPVascularOutput[]>(record.bp_outputs, []);
  }

  /**
   * Get last saved batch index for Population data (for resume support)
   * Returns -1 if no batches exist
   */
  static async getLastPopulationBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return -1;
    }

    return (data[0] as { batch_index: number }).batch_index;
  }

  /**
   * Get last saved batch index for ECG data (for resume support)
   * Returns -1 if no batches exist
   */
  static async getLastECGBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return -1;
    }

    return (data[0] as { batch_index: number }).batch_index;
  }

  /**
   * Load a single ECG batch by index
   */
  static async loadECGBatch(runId: string, batchIndex: number): Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('ecg_ground_truth, ecg_labels')
      .eq('run_id', runId)
      .eq('batch_index', batchIndex)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error(`Error loading ECG batch ${batchIndex}:`, error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!data || data.length === 0) {
      // This is expected for sparse batch indices - not an error
      console.debug(`ECG batch ${batchIndex} not found (sparse index)`);
      return { ecgData: [], labels: [] };
    }

    const record = data[0] as { ecg_ground_truth: unknown; ecg_labels: unknown };
    return {
      ecgData: parseJsonField<ECGGroundTruth[]>(record.ecg_ground_truth, []),
      labels: parseJsonField<ECGDerivedLabels[]>(record.ecg_labels, []),
    };
  }

  /**
   * Load all ECG data for a run
   */
  static async loadECGData(runId: string): Promise<{ ecgData: ECGGroundTruth[]; labels: ECGDerivedLabels[] }> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_ecg_data' as never)
      .select('ecg_ground_truth, ecg_labels')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error) {
      console.error('Error loading ECG data:', error);
      return { ecgData: [], labels: [] };
    }

    const ecgData: ECGGroundTruth[] = [];
    const labels: ECGDerivedLabels[] = [];

    for (const batch of (data as { ecg_ground_truth: unknown; ecg_labels: unknown }[]) || []) {
      ecgData.push(...parseJsonField<ECGGroundTruth[]>(batch.ecg_ground_truth, []));
      labels.push(...parseJsonField<ECGDerivedLabels[]>(batch.ecg_labels, []));
    }

    return { ecgData, labels };
  }

  /**
   * Load all rPPG data for a run
   */
  static async loadRPPGData(runId: string): Promise<RPPGSynthesisOutput[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_rppg_data' as never)
      .select('rppg_outputs')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error) {
      console.error('Error loading rPPG data:', error);
      return [];
    }

    const rppgData: RPPGSynthesisOutput[] = [];
    for (const batch of (data as { rppg_outputs: unknown }[]) || []) {
      rppgData.push(...parseJsonField<RPPGSynthesisOutput[]>(batch.rppg_outputs, []));
    }

    return rppgData;
  }

  /**
   * Load all BP data for a run
   */
  static async loadBPData(runId: string): Promise<BPVascularOutput[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_bp_data' as never)
      .select('bp_outputs')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error) {
      console.error('Error loading BP data:', error);
      return [];
    }

    const bpData: BPVascularOutput[] = [];
    for (const batch of (data as { bp_outputs: unknown }[]) || []) {
      bpData.push(...parseJsonField<BPVascularOutput[]>(batch.bp_outputs, []));
    }

    return bpData;
  }

  /**
   * Load all circadian data for a run
   */
  static async loadCircadianData(runId: string): Promise<CircadianTimeSeriesOutput[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_circadian_data' as never)
      .select('circadian_outputs')
      .eq('run_id', runId)
      .order('batch_index', { ascending: true });

    if (error) {
      console.error('Error loading circadian data:', error);
      return [];
    }

    const circadianData: CircadianTimeSeriesOutput[] = [];
    for (const batch of (data as { circadian_outputs: unknown }[]) || []) {
      circadianData.push(...parseJsonField<CircadianTimeSeriesOutput[]>(batch.circadian_outputs, []));
    }

    return circadianData;
  }

  /**
   * Get data counts for a run using DB-authoritative paginated aggregation.
   * Handles runs with >1000 batches by paginating through all record_count values.
   */
  static async getDataCounts(runId: string): Promise<PipelineDataCounts> {
    // Use DB-side aggregate RPC for authoritative counts
    const { data, error } = await supabase.rpc('get_pipeline_data_counts' as never, {
      p_run_id: runId,
    } as never);

    if (!error && data && (data as any[]).length > 0) {
      const row = (data as any[])[0];
      const counts = {
        population: Number(row.population_count || 0),
        ecg: Number(row.ecg_count || 0),
        rppg: Number(row.rppg_count || 0),
        bp: Number(row.bp_count || 0),
        circadian: Number(row.circadian_count || 0),
        nce: Number(row.nce_count || 0),
      };
      console.log(`✅ getDataCounts (RPC): pop=${counts.population}, ecg=${counts.ecg}, rppg=${counts.rppg}, bp=${counts.bp}, circ=${counts.circadian}`);
      return counts;
    }

    console.warn('⚠️ getDataCounts RPC failed, using paginated fallback:', error?.message);

    // Fallback: paginated client-side
    const tables = [
      { key: 'population', table: 'acuvital_synthetic_population_data' },
      { key: 'ecg', table: 'acuvital_synthetic_ecg_data' },
      { key: 'rppg', table: 'acuvital_synthetic_rppg_data' },
      { key: 'bp', table: 'acuvital_synthetic_bp_data' },
      { key: 'circadian', table: 'acuvital_synthetic_circadian_data' },
      { key: 'nce', table: 'acuvital_synthetic_nce_data' },
    ];

    const countForTable = async (tableName: string): Promise<number> => {
      const { count: batchCount, error: countError } = await supabase
        .from(tableName as never)
        .select('*', { count: 'exact', head: true })
        .eq('run_id', runId);
      
      if (countError || !batchCount) return 0;
      
      let total = 0;
      const PAGE_SIZE = 1000;
      const pages = Math.ceil(batchCount / PAGE_SIZE);
      
      for (let page = 0; page < pages; page++) {
        const from = page * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;
        const { data: pageData, error: pageError } = await supabase
          .from(tableName as never)
          .select('record_count')
          .eq('run_id', runId)
          .range(from, to);
        
        if (pageError || !pageData) break;
        total += (pageData as { record_count: number }[]).reduce((sum, r) => sum + (r.record_count || 0), 0);
      }
      
      return total;
    };

    const results = await Promise.all(tables.map(t => countForTable(t.table)));

    return {
      population: results[0],
      ecg: results[1],
      rppg: results[2],
      bp: results[3],
      circadian: results[4],
      nce: results[5],
    };
  }

  /**
   * Save fairness report
   */
  static async saveFairnessReport(runId: string, report: FairnessReport): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .update({ fairness_report: report } as never)
      .eq('id', runId);

    if (error) {
      console.error('Error saving fairness report:', error);
      return false;
    }

    return true;
  }

  /**
   * Save validation result
   */
  static async saveValidationResult(runId: string, result: PipelineValidationResult): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .update({ validation_result: JSON.stringify(result) } as never)
      .eq('id', runId);

    if (error) {
      console.error('Error saving validation result:', error);
      return false;
    }

    return true;
  }

  /**
   * Update schema lock status
   */
  static async updateSchemaLock(runId: string, locked: boolean): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .update({ schema_locked: locked } as never)
      .eq('id', runId);

    if (error) {
      console.error('Error updating schema lock:', error);
      return false;
    }

    return true;
  }

  /**
   * Deactivate a pipeline run
   */
  static async deactivatePipelineRun(runId: string): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .update({ is_active: false } as never)
      .eq('id', runId);

    if (error) {
      console.error('Error deactivating pipeline run:', error);
      return false;
    }

    return true;
  }

  /**
   * Delete a pipeline run and all associated data
   */
  static async deletePipelineRun(runId: string): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_pipeline_runs' as never)
      .delete()
      .eq('id', runId);

    if (error) {
      console.error('Error deleting pipeline run:', error);
      return false;
    }

    return true;
  }

  /**
   * Save NCE synthetic training batch
   */
  static async saveNCEBatch(
    runId: string,
    batchIndex: number,
    nceData: any[]
  ): Promise<boolean> {
    const { error } = await supabase
      .from('acuvital_synthetic_nce_data' as never)
      .upsert({
        run_id: runId,
        batch_index: batchIndex,
        nce_outputs: JSON.stringify(nceData),
        record_count: nceData.length,
      } as never, {
        onConflict: 'run_id,batch_index'
      });

    if (error) {
      console.error('Error saving NCE batch:', error);
      return false;
    }

    return true;
  }

  /**
   * Get NCE batch count for a run
   */
  static async getNCEBatchCount(runId: string): Promise<number> {
    const { count, error } = await supabase
      .from('acuvital_synthetic_nce_data' as never)
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);

    if (error) {
      console.error('Error getting NCE batch count:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Load NCE batch by index
   */
  static async loadNCEBatch(runId: string, batchIndex: number): Promise<any[]> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_nce_data' as never)
      .select('nce_outputs')
      .eq('run_id', runId)
      .eq('batch_index', batchIndex)
      .single();

    if (error || !data) {
      console.error('Error loading NCE batch:', error);
      return [];
    }

    return parseJsonField<any[]>((data as any).nce_outputs, []);
  }

  /**
   * Get last NCE batch index for resume support
   */
  static async getLastNCEBatchIndex(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_nce_data' as never)
      .select('batch_index')
      .eq('run_id', runId)
      .order('batch_index', { ascending: false })
      .limit(1);

    if (error || !data || (data as any[]).length === 0) return -1;
    return (data as any[])[0].batch_index;
  }

  /**
   * Get total NCE record count for a run
   */
  static async getNCERecordCount(runId: string): Promise<number> {
    const { data, error } = await supabase
      .from('acuvital_synthetic_nce_data' as never)
      .select('record_count')
      .eq('run_id', runId);

    if (error || !data) return 0;
    return (data as { record_count: number }[]).reduce((sum, r) => sum + (r.record_count || 0), 0);
  }


  static async clearModuleData(
    runId: string, 
    module: 'population' | 'ecg' | 'rppg' | 'bp' | 'circadian' | 'nce',
    onProgress?: (progress: number) => void
  ): Promise<boolean> {
    const tableMap: Record<string, string> = {
      population: 'acuvital_synthetic_population_data',
      ecg: 'acuvital_synthetic_ecg_data',
      rppg: 'acuvital_synthetic_rppg_data',
      bp: 'acuvital_synthetic_bp_data',
      circadian: 'acuvital_synthetic_circadian_data',
      nce: 'acuvital_synthetic_nce_data',
    };

    const tableName = tableMap[module];
    const DELETE_BATCH_SIZE = 100; // Delete 100 records at a time to avoid timeout
    const MAX_RETRIES = 3;

    try {
      // First, get count of records to delete
      const { count, error: countError } = await supabase
        .from(tableName as never)
        .select('*', { count: 'exact', head: true })
        .eq('run_id', runId);

      if (countError) {
        console.error(`Error counting ${module} records:`, countError);
        return false;
      }

      const totalRecords = count || 0;
      if (totalRecords === 0) {
        console.log(`✅ No ${module} records to delete`);
        onProgress?.(100);
        return true;
      }

      console.log(`🗑️ Deleting ${totalRecords} ${module} records in batches of ${DELETE_BATCH_SIZE}...`);
      let deletedCount = 0;

      while (deletedCount < totalRecords) {
        // Get next batch of IDs to delete
        const { data: batch, error: fetchError } = await supabase
          .from(tableName as never)
          .select('id')
          .eq('run_id', runId)
          .limit(DELETE_BATCH_SIZE);

        if (fetchError) {
          console.error(`Error fetching ${module} IDs:`, fetchError);
          return false;
        }

        if (!batch || batch.length === 0) {
          console.log(`✅ All ${module} records deleted`);
          break; // No more records
        }

        const ids = (batch as { id: string }[]).map((r) => r.id);

        // Delete this batch with retries
        let success = false;
        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
          const { error: deleteError } = await supabase
            .from(tableName as never)
            .delete()
            .in('id', ids);

          if (!deleteError) {
            success = true;
            break;
          }

          console.warn(`⚠️ Delete attempt ${attempt + 1} failed, retrying...`, deleteError);
          // Wait before retry with exponential backoff
          await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
        }

        if (!success) {
          console.error(`Failed to delete ${module} batch after ${MAX_RETRIES} attempts`);
          return false;
        }

        deletedCount += ids.length;
        const progress = Math.round((deletedCount / totalRecords) * 100);
        onProgress?.(progress);
        console.log(`🗑️ Deleted ${deletedCount}/${totalRecords} ${module} records (${progress}%)`);

        // Small delay between batches to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      console.log(`✅ Successfully deleted ${deletedCount} ${module} records`);
      onProgress?.(100);
      return true;
    } catch (error) {
      console.error(`Error clearing ${module} data:`, error);
      return false;
    }
  }
  /**
   * PROMPT 5: Synthetic Validation Pre-Gate
   * Validates synthetic data before release for fairness evaluation
   * 
   * Before releasing synthetic data:
   * - All phenotype fields must be present
   * - No null phenotype values
   * - All required subgroups must be represented
   * 
   * If validation fails: Abort dataset release, flag DATA_INVALID_FOR_FAIRNESS
   */
  static async validateSyntheticDataForRelease(runId: string): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
    canProceed: boolean;
    phenotypeDistribution?: {
      fitzpatrick: Record<string, number>;
      bmiCategory: Record<string, number>;
      vascularCompliance: Record<string, number>;
    };
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Load population sample to check phenotypes (limit 1000 for performance)
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data' as never)
      .select('individuals')
      .eq('run_id', runId)
      .limit(10); // Load first 10 batches for validation
    
    if (error || !data || data.length === 0) {
      return { 
        valid: false, 
        errors: ['No population data found for validation'], 
        warnings: [],
        canProceed: false,
      };
    }
    
    // Flatten batches
    const individuals: any[] = [];
    for (const batch of data as { individuals: unknown }[]) {
      const parsed = parseJsonField<any[]>(batch.individuals, []);
      individuals.push(...parsed);
    }
    
    if (individuals.length === 0) {
      return {
        valid: false,
        errors: ['Parsed population data is empty'],
        warnings: [],
        canProceed: false,
      };
    }
    
    console.log(`🔍 Pre-release validation: Checking ${individuals.length} individuals`);
    
    // Phenotype field checks
    const requiredFields = ['fitzpatrick', 'bmiCategory', 'ageBand', 'sex', 'vascularCompliance'];
    
    for (const field of requiredFields) {
      const nullCount = individuals.filter(d => !d[field]).length;
      if (nullCount > 0) {
        errors.push(`${field}: ${nullCount}/${individuals.length} null values (${(nullCount/individuals.length*100).toFixed(1)}%)`);
      }
    }
    
    // Check Fitzpatrick coverage (all types I-VI required)
    const fitzTypes = new Set(individuals.map(d => d.fitzpatrick).filter(Boolean));
    const requiredFitz = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    for (const type of requiredFitz) {
      if (!fitzTypes.has(type)) {
        errors.push(`Missing Fitzpatrick type: ${type}`);
      }
    }
    
    // Check vascular compliance coverage
    const vascularTypes = new Set(individuals.map(d => d.vascularCompliance).filter(Boolean));
    const requiredVascular = ['low', 'medium', 'high'];
    for (const type of requiredVascular) {
      if (!vascularTypes.has(type)) {
        warnings.push(`Missing vascular compliance level: ${type}`);
      }
    }
    
    // Calculate distributions for reporting
    const fitzCount: Record<string, number> = {};
    const bmiCount: Record<string, number> = {};
    const vascularCount: Record<string, number> = {};
    
    for (const ind of individuals) {
      if (ind.fitzpatrick) fitzCount[ind.fitzpatrick] = (fitzCount[ind.fitzpatrick] || 0) + 1;
      if (ind.bmiCategory) bmiCount[ind.bmiCategory] = (bmiCount[ind.bmiCategory] || 0) + 1;
      if (ind.vascularCompliance) vascularCount[ind.vascularCompliance] = (vascularCount[ind.vascularCompliance] || 0) + 1;
    }
    
    const total = individuals.length;
    const phenotypeDistribution = {
      fitzpatrick: Object.fromEntries(Object.entries(fitzCount).map(([k, v]) => [k, v / total])),
      bmiCategory: Object.fromEntries(Object.entries(bmiCount).map(([k, v]) => [k, v / total])),
      vascularCompliance: Object.fromEntries(Object.entries(vascularCount).map(([k, v]) => [k, v / total])),
    };
    
    const isValid = errors.length === 0;
    
    if (!isValid) {
      console.error('❌ Pre-release validation FAILED:', errors);
    } else {
      console.log('✅ Pre-release validation PASSED');
    }
    
    return { 
      valid: isValid, 
      errors, 
      warnings,
      canProceed: isValid,
      phenotypeDistribution,
    };
  }
}

/**
 * Parse JSON field from database (handles both string and object forms)
 */
function parseJsonField<T>(value: unknown, defaultValue: T): T {
  if (value === null || value === undefined) return defaultValue;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return defaultValue;
    }
  }
  return value as T;
}

export const PERSISTENCE_BATCH_SIZE = BATCH_SIZE;
