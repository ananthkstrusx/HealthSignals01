
// Cognitive orchestration edge function (no external secrets required)
// Generates mock but structured LLM-driven insights and adaptive plans.

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get('Authorization')! } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = await req.json();
    const { latestAssessment, cpi, declineVelocity } = body ?? {};

    // Simple rules to produce insights
    const riskLevel = cpi >= 80 ? 'low' : cpi >= 60 ? 'moderate' : 'high';
    const rapidDecline = declineVelocity < -0.083; // ~ -0.5 over 6 months

    const clinicianSummary = `CPI ${cpi}, risk ${riskLevel}${rapidDecline ? ', rapid decline detected' : ''}.`;
    const patientSummary = rapidDecline
      ? 'Your latest results suggest a faster-than-expected change. Let’s schedule a follow-up.'
      : 'Your cognitive scores are stable. Keep up healthy routines!';

    const adaptivePlan = [
      { domain: 'attention', action: 'Include short Stroop-like tasks 3x/week', priority: riskLevel === 'high' ? 'high' : 'medium' },
      { domain: 'memory', action: 'Practice n-back daily for 5 minutes', priority: 'medium' },
      { domain: 'processing_speed', action: 'Timed reaction games 10 min/day', priority: 'low' },
    ];

    const result = {
      meta: { engine: 'forecura-cognitive-orchestrator', generatedAt: new Date().toISOString() },
      riskLevel,
      declineVelocity,
      clinicianSummary,
      patientSummary,
      adaptivePlan,
      evidence: {
        latestAssessment,
      },
    };

    return new Response(JSON.stringify(result), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('cognitive-orchestration error', err);
    return new Response(JSON.stringify({ error: (err instanceof Error ? err.message : String(err)) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
