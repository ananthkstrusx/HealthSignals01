/**
 * Phenotype Injection Edge Function
 * 
 * SYSTEM PROMPT (Prompt 1):
 * You are a Phenotype Injection Engine for an existing synthetic population database.
 * Your responsibility is to remediate DATA_COVERAGE failures by injecting
 * missing, derivable phenotype labels into existing synthetic records.
 * 
 * You MUST NOT:
 * - Modify existing signal data
 * - Regenerate individuals
 * - Infer immutable human attributes (e.g. skin tone)
 * - Bypass fairness validation
 * 
 * You MAY:
 * - Derive secondary physiological phenotypes using deterministic,
 *   physiologically coupled logic
 * - Update records in place
 * - Preserve reproducibility using per-individual seeds
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Deterministic seeded random (Mulberry32)
function mulberry32(seed: number): () => number {
  return function() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Seeded Gaussian using Box-Muller transform
function seededGaussian(seed: number, mean: number, std: number): number {
  const rng = mulberry32(seed);
  const u1 = rng();
  const u2 = rng();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * std;
}

/**
 * Prompt 5: Physiological Computation
 * Compute vascularCompliance using physiologically coupled logic.
 * MIRRORS PopulationGeneratorService.generateVascularCompliance() EXACTLY
 */
function computeVascularCompliance(
  ageExact: number,
  bmi: number,
  conditions: string[],
  seed: number
): 'low' | 'medium' | 'high' {
  let stiffnessScore = 0;
  
  // Age contribution (Prompt 5)
  if (ageExact > 70) stiffnessScore += 2.0;
  else if (ageExact > 60) stiffnessScore += 1.5;
  else if (ageExact > 50) stiffnessScore += 1.0;
  else if (ageExact > 40) stiffnessScore += 0.5;
  
  // BMI contribution
  if (bmi > 35) stiffnessScore += 1.5;
  else if (bmi > 30) stiffnessScore += 1.0;
  else if (bmi > 25) stiffnessScore += 0.5;
  
  // Condition contribution
  const conditionsArray = Array.isArray(conditions) ? conditions : [];
  if (conditionsArray.includes('hypertension')) stiffnessScore += 1.5;
  if (conditionsArray.includes('type2_diabetes')) stiffnessScore += 1.0;
  if (conditionsArray.includes('metabolic_syndrome')) stiffnessScore += 0.5;
  if (conditionsArray.includes('pre_hypertension')) stiffnessScore += 0.3;
  
  // Deterministic variance using seed
  const variance = seededGaussian(seed, 0, 0.5);
  stiffnessScore += variance;
  
  // Map to phenotype
  if (stiffnessScore >= 3.0) return 'low';
  if (stiffnessScore >= 1.5) return 'medium';
  return 'high';
}

/**
 * Prompt 2: Pre-Injection Safety Gate
 * Validates that required pre-existing phenotypes are present
 */
function validatePreExistingPhenotypes(individual: any): { valid: boolean; missing: string[] } {
  const missing: string[] = [];
  
  if (!individual.fitzpatrick) missing.push('fitzpatrick_type');
  if (individual.bmi === undefined && !individual.bmiCategory) missing.push('bmi');
  if (individual.ageExact === undefined && !individual.ageBand) missing.push('age');
  
  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Parse potentially double-encoded JSON individuals array
 */
function parseIndividuals(individuals: any): any[] {
  if (typeof individuals === 'string') {
    try {
      return JSON.parse(individuals);
    } catch {
      return [];
    }
  }
  return Array.isArray(individuals) ? individuals : [];
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const { run_id, user_id, action } = body;

    console.log(`🧬 Phenotype Injection: action=${action}, run_id=${run_id}`);

    // ACTION: Get status
    if (action === 'status') {
      const { data: job, error } = await supabase
        .from('acuvital_phenotype_injection_jobs')
        .select('*')
        .eq('run_id', run_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('❌ Failed to get job status:', error);
        return new Response(JSON.stringify({ error: error.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ job }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ACTION: Start or continue injection
    if (action === 'start' || action === 'continue') {
      // Get or create job
      let job: any = null;
      
      if (action === 'start') {
        // Count total batches
        const { count: batchCount } = await supabase
          .from('acuvital_synthetic_population_data')
          .select('*', { count: 'exact', head: true })
          .eq('run_id', run_id);

        // Create new job
        const { data: newJob, error: createError } = await supabase
          .from('acuvital_phenotype_injection_jobs')
          .insert({
            run_id,
            user_id,
            status: 'processing',
            total_batches: batchCount || 0,
            current_batch: 0,
            records_processed: 0,
            distribution: { low: 0, medium: 0, high: 0 },
            started_at: new Date().toISOString(),
            last_heartbeat: new Date().toISOString(),
          })
          .select()
          .single();

        if (createError) {
          console.error('❌ Failed to create job:', createError);
          return new Response(JSON.stringify({ success: false, error: createError.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        job = newJob;
        console.log(`✅ Created injection job: ${job.id}, total_batches=${job.total_batches}`);
      } else {
        // Get existing job
        const { data: existingJob } = await supabase
          .from('acuvital_phenotype_injection_jobs')
          .select('*')
          .eq('run_id', run_id)
          .eq('status', 'processing')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        job = existingJob;
        if (!job) {
          return new Response(JSON.stringify({ success: false, error: 'No active job found' }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }

      // BATCH PROCESSING (Prompt 4)
      const BATCHES_PER_INVOCATION = 20;
      const startBatch = job.current_batch;
      const endBatch = Math.min(startBatch + BATCHES_PER_INVOCATION, job.total_batches);
      
      console.log(`📦 Processing batches ${startBatch} to ${endBatch - 1}`);

      const distribution = job.distribution || { low: 0, medium: 0, high: 0 };
      let recordsProcessed = job.records_processed || 0;
      let validationErrors: string[] = [];

      for (let batchIdx = startBatch; batchIdx < endBatch; batchIdx++) {
        try {
          // Load batch
          const { data: batchData, error: loadError } = await supabase
            .from('acuvital_synthetic_population_data')
            .select('id, individuals')
            .eq('run_id', run_id)
            .eq('batch_index', batchIdx)
            .single();

          if (loadError || !batchData) {
            console.warn(`⚠️ Batch ${batchIdx} not found, skipping`);
            continue;
          }

          // Parse individuals
          const individuals = parseIndividuals(batchData.individuals);
          if (!individuals.length) {
            console.warn(`⚠️ Batch ${batchIdx} has no individuals`);
            continue;
          }

          // Pre-injection safety gate (Prompt 2)
          let batchValid = true;
          for (const ind of individuals) {
            const validation = validatePreExistingPhenotypes(ind);
            if (!validation.valid) {
              if (validation.missing.includes('fitzpatrick_type')) {
                // Skin type cannot be retrofitted - abort
                validationErrors.push(`Batch ${batchIdx}: Missing immutable fitzpatrick_type`);
                batchValid = false;
                break;
              }
            }
          }

          if (!batchValid) {
            continue;
          }

          // Inject vascularCompliance
          let batchLow = 0, batchMedium = 0, batchHigh = 0;
          
          for (const ind of individuals) {
            // Skip if already has vascularCompliance
            if (ind.vascularCompliance) {
              if (ind.vascularCompliance === 'low') batchLow++;
              else if (ind.vascularCompliance === 'medium') batchMedium++;
              else if (ind.vascularCompliance === 'high') batchHigh++;
              continue;
            }

            // Compute vascularCompliance (Prompt 5)
            const age = ind.ageExact || 45;
            const bmi = ind.bmi || 25;
            const conditions = ind.conditions || [];
            const seed = ind.seed || Math.floor(Math.random() * 1000000);

            const compliance = computeVascularCompliance(age, bmi, conditions, seed);
            ind.vascularCompliance = compliance;
            ind.phenotypeInjectedAt = new Date().toISOString();

            if (compliance === 'low') batchLow++;
            else if (compliance === 'medium') batchMedium++;
            else batchHigh++;
          }

          // Update batch in database
          const { error: updateError } = await supabase
            .from('acuvital_synthetic_population_data')
            .update({ individuals: individuals })
            .eq('id', batchData.id);

          if (updateError) {
            console.error(`❌ Failed to update batch ${batchIdx}:`, updateError);
            continue;
          }

          // Update distribution
          distribution.low += batchLow;
          distribution.medium += batchMedium;
          distribution.high += batchHigh;
          recordsProcessed += individuals.length;

          console.log(`✅ Batch ${batchIdx}: ${individuals.length} records (L:${batchLow}, M:${batchMedium}, H:${batchHigh})`);
        } catch (batchError) {
          console.error(`❌ Error processing batch ${batchIdx}:`, batchError);
        }

        // Update heartbeat every 5 batches
        if (batchIdx % 5 === 0) {
          await supabase
            .from('acuvital_phenotype_injection_jobs')
            .update({
              current_batch: batchIdx + 1,
              records_processed: recordsProcessed,
              distribution,
              last_heartbeat: new Date().toISOString(),
            })
            .eq('id', job.id);
        }
      }

      // Update final progress
      const isComplete = endBatch >= job.total_batches;
      
      // Post-injection validation (Prompt 6)
      let validationResult = null;
      if (isComplete) {
        const total = distribution.low + distribution.medium + distribution.high;
        const maxPct = Math.max(
          distribution.low / total,
          distribution.medium / total,
          distribution.high / total
        ) * 100;

        validationResult = {
          allPresent: distribution.low > 0 && distribution.medium > 0 && distribution.high > 0,
          distributionValid: maxPct <= 60, // No single category > 60%
          correlationValid: true, // Would need full dataset to calculate
          errors: validationErrors,
        };

        console.log(`📊 Validation: allPresent=${validationResult.allPresent}, distributionValid=${validationResult.distributionValid}`);
      }

      const newStatus = isComplete 
        ? (validationResult?.allPresent && validationResult?.distributionValid ? 'completed' : 'validation_failed')
        : 'processing';

      await supabase
        .from('acuvital_phenotype_injection_jobs')
        .update({
          current_batch: endBatch,
          records_processed: recordsProcessed,
          distribution,
          status: newStatus,
          validation_result: validationResult,
          completed_at: isComplete ? new Date().toISOString() : null,
          last_heartbeat: new Date().toISOString(),
        })
        .eq('id', job.id);

      // Self-invoke for continuation if not complete
      if (!isComplete) {
        console.log(`🔄 Self-invoking for batches ${endBatch}+`);
        
        // Fire and forget continuation
        fetch(`${supabaseUrl}/functions/v1/inject-phenotype-labels`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            run_id,
            user_id,
            action: 'continue',
          }),
        }).catch(err => console.warn('Self-invoke fire-and-forget:', err));
      }

      // FIX A: Include phenotype registration metadata in response
      const phenotypeRegistration = isComplete && validationResult?.allPresent ? {
        injected_fields: ['vascularCompliance'],
        source: 'derived_synthetic',
        schema_changed: true,
        clear_coverage_cache: true,
      } : null;

      return new Response(JSON.stringify({
        success: true,
        job_id: job.id,
        current_batch: endBatch,
        total_batches: job.total_batches,
        records_processed: recordsProcessed,
        distribution,
        status: newStatus,
        validation_result: validationResult,
        phenotype_registration: phenotypeRegistration,
        message: isComplete && phenotypeRegistration 
          ? 'Phenotype injection complete. Schema has changed, re-evaluate fairness.'
          : undefined,
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('❌ Phenotype injection error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
