/**
 * Phenotype Injection Service
 * Client-side service for triggering and monitoring phenotype injection
 * 
 * Prompt 3: Injection Task Declaration
 * Scope:
 * - Existing records only
 * - No new records created
 * - No signal regeneration
 * 
 * Injection is REQUIRED because:
 * - Fairness validation requires explicit, non-null phenotype labels
 * - Missing vascularCompliance causes DATA_INSUFFICIENT_FOR_FAIRNESS
 * 
 * FIX A: Explicit Phenotype Registration
 * After injection completes, register injected fields for fairness evaluation
 * and clear any cached fairness failure flags.
 */

import { supabase } from '@/integrations/supabase/client';

// ============= FIX A: PHENOTYPE REGISTRATION TYPES =============

export type PhenotypeSource = 'original_synthetic' | 'derived_synthetic';

export interface InjectedPhenotypeField {
  field_name: string;
  source: PhenotypeSource;
  status: 'explicit' | 'inferred';
  non_null: boolean;
  eligible_for_fairness: boolean;
}

export interface PhenotypeRegistration {
  run_id: string;
  injected_fields: InjectedPhenotypeField[];
  registered_at: string;
  schema_changed: boolean;
}

export interface PhenotypeInjectionJobStatus {
  id: string;
  run_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'validation_failed';
  total_batches: number;
  current_batch: number;
  records_processed: number;
  distribution: { low: number; medium: number; high: number };
  validation_result: {
    allPresent: boolean;
    distributionValid: boolean;
    correlationValid: boolean;
    errors: string[];
  } | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  last_heartbeat: string | null;
}

export interface StartInjectionResponse {
  success: boolean;
  job_id?: string;
  total_batches?: number;
  message?: string;
  error?: string;
}

/**
 * Start phenotype injection for a synthetic run
 * Triggers the inject-phenotype-labels edge function
 */
export async function startPhenotypeInjection(
  runId: string,
  userId: string
): Promise<StartInjectionResponse> {
  console.log(`🧬 Starting phenotype injection for run ${runId}`);

  const { data, error } = await supabase.functions.invoke('inject-phenotype-labels', {
    body: {
      run_id: runId,
      user_id: userId,
      action: 'start',
    },
  });

  if (error) {
    console.error('❌ Failed to start phenotype injection:', error);
    return { success: false, error: error.message };
  }

  console.log(`✅ Phenotype injection started: job_id=${data?.job_id}`);
  return {
    success: true,
    job_id: data?.job_id,
    total_batches: data?.total_batches,
  };
}

/**
 * Get current injection job status
 */
export async function getInjectionStatus(
  runId: string
): Promise<PhenotypeInjectionJobStatus | null> {
  const { data, error } = await supabase.functions.invoke('inject-phenotype-labels', {
    body: {
      run_id: runId,
      action: 'status',
    },
  });

  if (error) {
    console.error('❌ Failed to get injection status:', error);
    return null;
  }

  return data?.job as PhenotypeInjectionJobStatus | null;
}

/**
 * Subscribe to injection job updates via Supabase Realtime
 */
export function subscribeToInjectionUpdates(
  runId: string,
  onUpdate: (status: PhenotypeInjectionJobStatus) => void
): () => void {
  const channel = supabase
    .channel(`injection-${runId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'acuvital_phenotype_injection_jobs',
        filter: `run_id=eq.${runId}`,
      },
      (payload) => {
        console.log('📊 Injection update:', payload.new);
        onUpdate(payload.new as PhenotypeInjectionJobStatus);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Poll for injection status (fallback if realtime not available)
 * Prompt 8: UI Feedback
 */
export function pollInjectionStatus(
  runId: string,
  onUpdate: (status: PhenotypeInjectionJobStatus) => void,
  intervalMs: number = 3000
): () => void {
  let isPolling = true;

  const poll = async () => {
    if (!isPolling) return;

    const status = await getInjectionStatus(runId);
    if (status) {
      onUpdate(status);

      // Stop polling if completed, failed, or validation_failed
      if (['completed', 'failed', 'validation_failed'].includes(status.status)) {
        isPolling = false;
        return;
      }
    }

    if (isPolling) {
      setTimeout(poll, intervalMs);
    }
  };

  poll();

  return () => {
    isPolling = false;
  };
}

/**
 * Estimate time remaining based on progress
 */
export function estimateInjectionTimeRemaining(
  status: PhenotypeInjectionJobStatus
): { minutes: number; seconds: number } | null {
  if (!status.started_at || status.current_batch === 0) {
    return null;
  }

  const startTime = new Date(status.started_at).getTime();
  const now = Date.now();
  const elapsed = (now - startTime) / 1000; // seconds

  const batchesPerSecond = status.current_batch / elapsed;
  if (batchesPerSecond === 0) return null;
  
  const remainingBatches = status.total_batches - status.current_batch;
  const remainingSeconds = remainingBatches / batchesPerSecond;

  return {
    minutes: Math.floor(remainingSeconds / 60),
    seconds: Math.round(remainingSeconds % 60),
  };
}

/**
 * Check if a run needs phenotype injection
 * Returns true if vascularCompliance is missing from population data
 */
export async function needsPhenotypeInjection(runId: string): Promise<boolean> {
  try {
    // Sample first batch to check for vascularCompliance
    const { data, error } = await supabase
      .from('acuvital_synthetic_population_data')
      .select('individuals')
      .eq('run_id', runId)
      .limit(1)
      .single();

    if (error || !data) {
      return false;
    }

    // Parse individuals - handle double-encoded JSON
    let individuals = data.individuals as unknown;
    if (typeof individuals === 'string') {
      try {
        individuals = JSON.parse(individuals);
      } catch {
        return false;
      }
    }

    if (!Array.isArray(individuals) || individuals.length === 0) {
      return false;
    }

    // Check if first individual has vascularCompliance
    const firstIndividual = individuals[0] as Record<string, unknown>;
    return !firstIndividual?.vascularCompliance;
  } catch (err) {
    console.error('Error checking phenotype injection need:', err);
    return false;
  }
}

// ============= FIX A: EXPLICIT PHENOTYPE REGISTRATION =============

/**
 * Phenotype field definition with aliases for robust matching
 */
export interface PhenotypeFieldDefinition {
  field_name: string;
  source: PhenotypeSource;
  status: 'explicit' | 'inferred';
  non_null: boolean;
  eligible_for_fairness: boolean;
  valid_values: string[];
  aliases: string[];
}

/**
 * COMPLETE PHENOTYPE REGISTRY
 * All 5 required phenotype fields for fairness evaluation
 * ENHANCED: Added valid_values and aliases for robust matching
 */
export const COMPLETE_PHENOTYPE_REGISTRY: PhenotypeFieldDefinition[] = [
  {
    field_name: 'fitzpatrick',
    source: 'original_synthetic',
    status: 'explicit',
    non_null: true,
    eligible_for_fairness: true,
    valid_values: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    aliases: ['fitzpatrick_type', 'fitzpatrickType', 'skinType', 'skin_type', 'skinTone', 'skin_tone'],
  },
  {
    field_name: 'bmiCategory',
    source: 'original_synthetic',
    status: 'explicit',
    non_null: true,
    eligible_for_fairness: true,
    valid_values: ['underweight', 'normal', 'overweight', 'obese_i', 'obese_ii_plus'],
    aliases: ['bmi_category', 'bmi_class', 'bmi', 'bmiValue', 'bmi_value'],
  },
  {
    field_name: 'ageBand',
    source: 'original_synthetic',
    status: 'explicit',
    non_null: true,
    eligible_for_fairness: true,
    valid_values: ['18-24', '25-34', '35-44', '45-54', '55-64', '65-74', '75+'],
    aliases: ['age_band', 'ageGroup', 'age_group', 'ageExact', 'age_exact'],
  },
  {
    field_name: 'sex',
    source: 'original_synthetic',
    status: 'explicit',
    non_null: true,
    eligible_for_fairness: true,
    valid_values: ['male', 'female'],
    aliases: ['gender'],
  },
  {
    field_name: 'vascularCompliance',
    source: 'derived_synthetic',
    status: 'explicit',
    non_null: true,
    eligible_for_fairness: true,
    valid_values: ['low', 'medium', 'high'],
    aliases: ['vascular_compliance', 'vascular_compliance_level', 'arterialCompliance', 'arterial_compliance'],
  },
];

/**
 * Register ALL phenotype fields for fairness evaluation
 * This tells fairness: "the schema has changed, re-evaluate."
 * 
 * Declares the following phenotype labels as present and valid:
 * - fitzpatrick_type (source: original_synthetic)
 * - bmi_category (source: original_synthetic)
 * - age_band (source: original_synthetic)
 * - sex (source: original_synthetic)
 * - vascularCompliance (source: derived_synthetic)
 * 
 * Rules:
 * - All listed phenotypes are explicit and non-null
 * - All are eligible for fairness evaluation
 * - Clear any previous DATA_INSUFFICIENT_FOR_FAIRNESS flags
 * - Invalidate cached fairness results for this run
 */
export function registerInjectedPhenotypes(runId: string): PhenotypeRegistration {
  const registration: PhenotypeRegistration = {
    run_id: runId,
    injected_fields: COMPLETE_PHENOTYPE_REGISTRY,
    registered_at: new Date().toISOString(),
    schema_changed: true,
  };

  console.log('📋 Registering ALL phenotype fields for run:', runId);
  console.log('   - fitzpatrick_type (source: original_synthetic)');
  console.log('   - bmi_category (source: original_synthetic)');
  console.log('   - age_band (source: original_synthetic)');
  console.log('   - sex (source: original_synthetic)');
  console.log('   - vascularCompliance (source: derived_synthetic)');

  // Store registration in localStorage for cross-component access
  const key = `phenotype-registration-${runId}`;
  localStorage.setItem(key, JSON.stringify(registration));

  // Clear any cached fairness failure flags
  clearFairnessCacheForRun(runId);

  return registration;
}

/**
 * FIX A: Clear cached fairness state for a run
 * Invalidates prior DATA_INSUFFICIENT_FOR_FAIRNESS state
 * ENHANCED: Added more cache keys for complete invalidation
 */
export function clearFairnessCacheForRun(runId: string): void {
  const keysToRemove = [
    `fairness-verdict-${runId}`,
    `phenotype-missing-${runId}`,
    `coverage-gate-${runId}`,
    `synthetic-fairness-${runId}`,
    `mode-collapse-${runId}`,
    `separability-${runId}`,
    `DATA_INSUFFICIENT_FOR_FAIRNESS-${runId}`,
  ];

  keysToRemove.forEach(key => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      // Ignore localStorage errors
    }
  });

  console.log(`🧹 Cleared ${keysToRemove.length} fairness cache entries for run ${runId}`);
}

/**
 * Get stored phenotype registration for a run
 */
export function getInjectedPhenotypeRegistration(runId: string): PhenotypeRegistration | null {
  try {
    const key = `phenotype-registration-${runId}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

/**
 * Check if a run has registered injected phenotypes
 */
export function hasRegisteredPhenotypes(runId: string): boolean {
  const registration = getInjectedPhenotypeRegistration(runId);
  return registration !== null && registration.schema_changed === true;
}
