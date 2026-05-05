import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { handleValidationError } from '../_shared/inputValidation.ts';

// Input validation schema
const requestSchema = z.object({
  target_biomarkers: z.object({
    hemoglobin: z.number(),
    hba1c: z.number(),
    cholesterol: z.number(),
    bilirubin: z.number()
  }),
  demographics: z.any(),
  scenario_type: z.string().min(1).max(100),
  count: z.number().int().min(100).max(50000).default(15000)
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const { target_biomarkers, demographics, scenario_type, count } = validationResult.data;

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // GenECG: Generate synthetic ECG data
    const syntheticSamples = [];
    
    for (let i = 0; i < count; i++) {
      const ecgWaveform = generateSyntheticEcgWaveform(
        target_biomarkers,
        scenario_type,
        demographics
      );
      
      const sample = {
        ecg_waveform: ecgWaveform,
        lead_count: 12,
        sampling_rate: 500,
        duration_seconds: 10,
        
        // Target biomarkers
        target_hemoglobin: addVariation(target_biomarkers.hemoglobin, 0.5),
        target_hba1c: addVariation(target_biomarkers.hba1c, 0.3),
        target_cholesterol: addVariation(target_biomarkers.cholesterol, 15),
        target_bilirubin: addVariation(target_biomarkers.bilirubin, 0.2),
        
        // Demographics
        synthetic_age: demographics.age + Math.floor(Math.random() * 10 - 5),
        synthetic_gender: demographics.gender,
        synthetic_ethnicity: demographics.ethnicity,
        synthetic_region: demographics.region,
        synthetic_fitzpatrick: demographics.fitzpatrick,
        
        // Clinical scenario
        scenario_type: scenario_type,
        arrhythmia_type: selectArrhythmiaType(scenario_type),
        progression_stage: Math.floor(Math.random() * 3) + 1,
        
        // Augmentation metadata
        generation_method: 'GenECG',
        noise_level: 0.03 + Math.random() * 0.04,
        artifact_types: selectArtifactTypes(),
        
        // Quality
        synthetic_quality_score: 0.85 + Math.random() * 0.1,
        validation_status: 'generated'
      };
      
      syntheticSamples.push(sample);
    }

    // Batch insert synthetic samples
    const { data, error } = await supabase
      .from('synthetic_ecg_dataset')
      .insert(syntheticSamples)
      .select();

    if (error) throw error;

    console.log(`Generated ${count} synthetic ECG samples for scenario: ${scenario_type}`);

    return new Response(
      JSON.stringify(data),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-synthetic-ecg:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Generate synthetic ECG waveform
function generateSyntheticEcgWaveform(
  targetBiomarkers: any,
  scenarioType: string,
  demographics: any
) {
  const samplingRate = 500; // Hz
  const duration = 10; // seconds
  const totalSamples = samplingRate * duration;
  
  const leads = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  const waveform: Record<string, number[]> = {};
  
  // Base heart rate influenced by biomarkers
  const baseHR = calculateHeartRateFromBiomarkers(targetBiomarkers, scenarioType);
  const rrInterval = (60 / baseHR) * samplingRate;
  
  for (const lead of leads) {
    const leadData: number[] = [];
    
    for (let t = 0; t < totalSamples; t++) {
      const time = t / samplingRate;
      const beatPhase = (t % rrInterval) / rrInterval;
      
      // Generate PQRST complex
      let amplitude = 0;
      
      // P wave
      if (beatPhase > 0 && beatPhase < 0.15) {
        amplitude += 0.15 * Math.sin(beatPhase * Math.PI / 0.15);
      }
      
      // QRS complex - modified by scenario
      if (beatPhase > 0.3 && beatPhase < 0.45) {
        const qrsModifier = getQRSModifier(scenarioType, targetBiomarkers);
        amplitude += qrsModifier * Math.sin((beatPhase - 0.3) * Math.PI / 0.15);
      }
      
      // T wave - influenced by biomarkers
      if (beatPhase > 0.55 && beatPhase < 0.8) {
        const tWaveModifier = getTWaveModifier(targetBiomarkers);
        amplitude += tWaveModifier * 0.3 * Math.sin((beatPhase - 0.55) * Math.PI / 0.25);
      }
      
      // Add scenario-specific morphology changes
      amplitude += getScenarioMorphology(scenarioType, beatPhase, targetBiomarkers);
      
      // Add realistic noise
      amplitude += (Math.random() - 0.5) * 0.03;
      
      // Add baseline wander for realism
      amplitude += Math.sin(time * 0.5) * 0.02;
      
      leadData.push(amplitude);
    }
    
    waveform[lead] = leadData;
  }
  
  return waveform;
}

// Calculate heart rate from biomarkers
function calculateHeartRateFromBiomarkers(biomarkers: any, scenario: string): number {
  let hr = 70; // base
  
  if (scenario === 'anemia' && biomarkers.hemoglobin < 10) {
    hr += 15; // Tachycardia in anemia
  }
  
  if (scenario === 'diabetes' && biomarkers.hba1c > 9) {
    hr += 10;
  }
  
  if (biomarkers.cholesterol > 300) {
    hr += 5;
  }
  
  return hr + Math.random() * 10 - 5;
}

// Get QRS modifier based on scenario
function getQRSModifier(scenario: string, biomarkers: any): number {
  if (scenario === 'diabetes' && biomarkers.hba1c > 9) {
    return 1.2; // Prolonged QRS in diabetes
  }
  if (scenario === 'anemia') {
    return 0.9; // Shortened QRS
  }
  return 1.0;
}

// Get T-wave modifier
function getTWaveModifier(biomarkers: any): number {
  if (biomarkers.hemoglobin < 10) {
    return 0.7; // Flattened T-waves in anemia
  }
  if (biomarkers.cholesterol > 300) {
    return 1.3; // Elevated T-waves
  }
  return 1.0;
}

// Get scenario-specific morphology
function getScenarioMorphology(scenario: string, phase: number, biomarkers: any): number {
  if (scenario === 'hypercholesterolemia' && phase > 0.35 && phase < 0.5) {
    return -0.05; // ST depression
  }
  
  if (scenario === 'jaundice' && biomarkers.bilirubin > 2.0) {
    if (phase > 0.25 && phase < 0.35) {
      return 0.03; // Slight ST elevation
    }
  }
  
  return 0;
}

// Select arrhythmia type
function selectArrhythmiaType(scenario: string): string {
  if (scenario === 'diabetes') {
    return Math.random() < 0.3 ? 'atrial_fibrillation' : 'normal_sinus';
  }
  if (scenario === 'hypercholesterolemia') {
    return Math.random() < 0.2 ? 'premature_ventricular' : 'normal_sinus';
  }
  return 'normal_sinus';
}

// Select artifact types
function selectArtifactTypes(): string[] {
  const artifacts = ['baseline_wander', 'muscle_noise', 'power_line_interference'];
  const count = Math.floor(Math.random() * 3);
  return artifacts.slice(0, count);
}

// Add variation to target values
function addVariation(value: number, range: number): number {
  return value + (Math.random() * range * 2 - range);
}
