
// Cognitive LLM + ML Tuning edge function
// Restricted to approved emails. Persists to agentic_ai_workflows and agentic_workflow_results tables.

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const ALLOWED = new Set(['asubramanian@trustr.ai', 'asubramanian@forecura.ai']);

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
    if (!user || !user.email || !ALLOWED.has(user.email)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = await req.json();
    const { base_model, epochs, learning_rate, context } = body ?? {};

    // Create a workflow record for auditing
    const workflowPayload = {
      user_id: user.id,
      session_name: 'Cognitive LLM+ML Tuning',
      status: 'running',
      input_data: { base_model, epochs, learning_rate },
      workflow_config: { module: 'ai-cognitive', type: 'ml-finetuning', context },
    };

    const { data: wf, error: wfErr } = await supabase
      .from('agentic_ai_workflows')
      .insert(workflowPayload)
      .select('*')
      .single();

    if (wfErr) throw wfErr;

    // Produce a mock progress snapshot and insights
    const insight = {
      guidance: `Initialized tuning with ${base_model} for ${epochs} epochs at lr=${learning_rate}.`,
      expected_cost_usd: Number((epochs * 0.12).toFixed(2)),
      ethical_safety_checks: ['hallucination guardrails', 'clinical language tone'],
    };

    const { data: res, error: resErr } = await supabase
      .from('agentic_workflow_results')
      .insert({
        user_id: user.id,
        workflow_id: wf.id,
        overall_confidence: 0.85,
        risk_assessment: { module: 'ai-cognitive' },
        clinical_recommendations: { model: base_model, steps: ['warmup', 'train', 'validate'] },
        deployment_config: { target: 'forecura-cognitive-v2' },
      })
      .select('*')
      .single();

    if (resErr) throw resErr;

    return new Response(JSON.stringify({ workflow: wf, result: res, insight }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('cognitive-ml-tuning error', err);
    return new Response(JSON.stringify({ error: (err instanceof Error ? err.message : String(err)) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
