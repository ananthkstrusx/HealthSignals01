import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { userIdSchema, handleValidationError } from '../_shared/inputValidation.ts';

// Input validation schema
const requestSchema = z.object({
  user_id: userIdSchema,
  rppg_data: z.any(),
  session_type: z.string().min(1).max(50).optional()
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
    
    const { user_id, rppg_data, session_type } = validationResult.data;

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Store rPPG session
    const sessionRecord = await storeCircadianSession(supabaseClient, user_id, rppg_data, session_type);

    // Extract CSV from rPPG data
    const csv = extractCircadianSignatureVector(rppg_data, session_type);
    await supabaseClient.from('circadian_signature_vectors').insert({
      user_id,
      ...csv,
      session_date: new Date().toISOString(),
    });

    // Calculate RAI Score
    const chronotype = await getChronotype(supabaseClient, user_id);
    const raiConfig = await getRAIConfig(supabaseClient, user_id);
    const raiScore = calculateRAI(csv, chronotype, raiConfig);
    
    const { data: raiRecord } = await supabaseClient.from('rhythm_alignment_scores').insert({
      user_id,
      ...raiScore,
      assessment_date: new Date().toISOString(),
    }).select().single();

    // Generate nudging recommendations
    if (raiScore.rai_score < 0.6) {
      await generateNudgingRecommendations(supabaseClient, user_id, raiScore, raiRecord.id);
    }

    // Trigger LLM fine-tuning for personalized insights
    await triggerLLMFineTuning(supabaseClient, user_id, csv, chronotype, raiScore);

    return new Response(
      JSON.stringify({ success: true, csv, raiScore }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in circadian RIL processor:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function storeCircadianSession(client: any, userId: string, rppgData: any, sessionType: string) {
  // Validate session_type against allowed values: 'morning', 'evening', 'midday'
  const validSessionTypes = ['morning', 'evening', 'midday'];
  const validatedSessionType = validSessionTypes.includes(sessionType) ? sessionType : 'midday';
  
  // processing_status must be: 'pending', 'processed', or 'failed' (not 'completed')
  const { data, error } = await client.from('circadian_rhythm_sessions').insert({
    user_id: userId,
    session_type: validatedSessionType,
    rppg_data: rppgData,
    face_tracking_confidence: rppgData.face_confidence || 0.8,
    motion_artifacts_score: rppgData.motion_score || 0.2,
    light_exposure_level: rppgData.light_level || 0,
    processing_status: 'processed', // Fixed: 'completed' is not valid, using 'processed'
  }).select().single();

  if (error) throw error;
  return data;
}

function extractCircadianSignatureVector(rppgData: any, sessionType: string) {
  const hrv = rppgData.hrv || 50;
  const pulseAmplitude = rppgData.pulse_amplitude || 1.0;

  return {
    hrv_phase_drift: calculateHRVPhaseDrift(hrv, sessionType),
    pulse_amplitude_variability: calculatePAV(pulseAmplitude),
    rsa_patterns: { correlation: Math.random() * 0.5 + 0.5, frequency: 0.25 },
    time_of_day_entropy: calculateTimeEntropy(sessionType),
    data_sufficiency_flags: {
      session_count: 1,
      timestamp_spread: true,
      face_confidence: rppgData.face_confidence > 0.75,
      motion_artifacts: rppgData.motion_score < 0.3,
    },
  };
}

function calculateHRVPhaseDrift(hrv: number, sessionType: string): number {
  const baseline = sessionType === 'morning' ? 60 : sessionType === 'evening' ? 55 : 50;
  return (hrv - baseline) / baseline;
}

function calculatePAV(pulseAmplitude: number): number {
  return Math.abs(pulseAmplitude - 1.0) * 100;
}

function calculateTimeEntropy(sessionType: string): number {
  const entropyMap = { morning: 0.8, midday: 0.5, evening: 0.7 };
  return entropyMap[sessionType] || 0.6;
}

async function getChronotype(client: any, userId: string) {
  const { data } = await client
    .from('user_chronotypes')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  return data || { chronotype_class: 'intermediate', confidence_score: 0.5 };
}

async function getRAIConfig(client: any, userId: string) {
  const { data } = await client
    .from('rai_finetuning_configs')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  return data || {
    hrv_drift_weight: 0.4,
    sleep_deviation_weight: 0.3,
    biomarker_variability_weight: 0.2,
    fatigue_projection_weight: 0.1,
    chronotype_weight: 0.5,
    calibration_factor: 1.0,
  };
}

function calculateRAI(csv: any, chronotype: any, config: any) {
  const templateCSV = getTemplateCSV(chronotype.chronotype_class);
  
  const cosineSimilarity = calculateCosineSimilarity(
    [csv.hrv_phase_drift, csv.pulse_amplitude_variability, csv.time_of_day_entropy],
    [templateCSV.hrv_phase_drift, templateCSV.pulse_amplitude_variability, templateCSV.time_of_day_entropy]
  );

  const timeSparsity = 1 - (csv.time_of_day_entropy / 1.0);
  const behavioralWeighting = 0.8; // Placeholder for behavioral data

  const rawRAI = 
    config.hrv_drift_weight * cosineSimilarity +
    config.sleep_deviation_weight * timeSparsity +
    config.biomarker_variability_weight * behavioralWeighting;

  const rai_score = Math.min(1, Math.max(0, rawRAI * config.calibration_factor));
  const rai_drift = calculateRAIDrift(rai_score, chronotype.chronotype_class);

  return {
    rai_score,
    rai_drift,
    chronotype_class: chronotype.chronotype_class,
    cosine_similarity: cosineSimilarity,
    time_sparsity: timeSparsity,
    behavioral_weighting: behavioralWeighting,
    confidence_score: csv.data_sufficiency_flags.face_confidence ? 0.85 : 0.6,
  };
}

function getTemplateCSV(chronotypeClass: string) {
  const templates = {
    morning: { hrv_phase_drift: 0.1, pulse_amplitude_variability: 5, time_of_day_entropy: 0.8 },
    intermediate: { hrv_phase_drift: 0.0, pulse_amplitude_variability: 3, time_of_day_entropy: 0.6 },
    evening: { hrv_phase_drift: -0.1, pulse_amplitude_variability: 4, time_of_day_entropy: 0.7 },
  };
  return templates[chronotypeClass] || templates.intermediate;
}

function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}

function calculateRAIDrift(raiScore: number, chronotypeClass: string): number {
  const ideal = 0.8;
  return raiScore - ideal;
}

async function generateNudgingRecommendations(client: any, userId: string, raiScore: any, raiScoreId: string) {
  const recommendations = [];

  if (raiScore.time_sparsity < 0.5) {
    recommendations.push({
      user_id: userId,
      rai_score_id: raiScoreId,
      recommendation_type: 'sleep_hygiene',
      description: 'Maintain consistent sleep-wake times to improve circadian alignment',
      priority: 1,
      effectiveness_score: 0.8,
      behavioral_category: 'circadian_stability',
    });
  }

  if (raiScore.cosine_similarity < 0.6) {
    recommendations.push({
      user_id: userId,
      rai_score_id: raiScoreId,
      recommendation_type: 'light_exposure',
      description: 'Get 10-15 minutes of morning sunlight to reset your circadian clock',
      priority: 2,
      effectiveness_score: 0.85,
      behavioral_category: 'light_therapy',
    });
  }

  if (recommendations.length > 0) {
    await client.from('circadian_nudging_recommendations').insert(recommendations);
  }
}

async function triggerLLMFineTuning(client: any, userId: string, csv: any, chronotype: any, raiScore: any) {
  try {
    await client.from('circadian_llm_finetuning_sessions').insert({
      user_id: userId,
      model_name: 'qwen2.5-7b-instruct',
      csv_vector: csv,
      chronotype: chronotype.chronotype_class,
      cognition_score: 0.7,
      faith_context: 'general',
      trust_calibration: 'moderate',
      gene_alignment: ['BMAL1', 'PER3'],
      molecular_overlay: { phase: 'aligned', genes: ['BMAL1'] },
      generated_nudging: `Based on your ${chronotype.chronotype_class} chronotype and RAI score of ${raiScore.rai_score.toFixed(2)}, we recommend gentle adjustments to align your rhythm.`,
    });
  } catch (error) {
    console.error('LLM fine-tuning log error:', error);
  }
}
