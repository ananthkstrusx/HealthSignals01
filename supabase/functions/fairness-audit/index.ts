import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.5";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface GroupInput {
  name: string;
  value: number;
}

interface RequestBody {
  groups: GroupInput[];
  threshold?: number;
  metric?: string;
  model_version?: string;
  run_id?: string;
  group_axis?: string;
}

const EPS = 1e-6;

function normalizeThreshold(t: number): number {
  return t > 1 ? t / 100 : t;
}

function computeDelta(a: number, b: number): number {
  if (!isFinite(a) || !isFinite(b)) return Infinity;
  return Math.abs(a - b);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // JWT validation
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Verify JWT using anon client
    const anonClient = createClient(supabaseUrl, supabaseAnon, {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body: RequestBody = await req.json();
    const {
      groups,
      threshold = 0.03,
      metric = 'error_delta',
      model_version = 'v1',
      run_id,
      group_axis = 'custom',
    } = body;

    if (!groups || !Array.isArray(groups) || groups.length < 2) {
      return new Response(JSON.stringify({ error: 'At least 2 groups required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const normThreshold = normalizeThreshold(threshold);
    const comparisons: Array<{
      groupA: string;
      groupB: string;
      delta: number;
      status: string;
      notes: string;
    }> = [];
    let globalStatus: 'PASS' | 'FAIL' | 'WARN' = 'PASS';

    // Pairwise comparison across all groups
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const g1 = groups[i];
        const g2 = groups[j];
        const delta = computeDelta(g1.value, g2.value);

        let status: 'PASS' | 'FAIL' | 'WARN' = 'PASS';
        let notes = '';

        if (!isFinite(delta)) {
          status = 'FAIL';
          notes = 'Invalid delta (NaN/Infinity)';
        } else if (delta < EPS) {
          status = 'WARN';
          notes = 'Perfect parity — check for over-normalization';
        } else if (delta > normThreshold) {
          status = 'FAIL';
          notes = `Delta ${delta.toFixed(4)} exceeds threshold ${normThreshold.toFixed(4)}`;
        }

        if (status === 'FAIL') globalStatus = 'FAIL';
        else if (status === 'WARN' && globalStatus !== 'FAIL') globalStatus = 'WARN';

        comparisons.push({ groupA: g1.name, groupB: g2.name, delta, status, notes });
      }
    }

    // Persist to DB using service role
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const logRows = comparisons.map((c) => ({
      run_id: run_id || null,
      model_version,
      metric,
      group_axis,
      group_a: c.groupA,
      group_b: c.groupB,
      delta: isFinite(c.delta) ? c.delta : null,
      threshold: normThreshold,
      status: c.status,
      notes: c.notes || null,
      details: { comparisons, globalStatus } as Record<string, unknown>,
    }));

    // Also log the aggregate result
    logRows.push({
      run_id: run_id || null,
      model_version,
      metric: `${metric}_aggregate`,
      group_axis,
      group_a: null as any,
      group_b: null as any,
      delta: null as any,
      threshold: normThreshold,
      status: globalStatus,
      notes: `Aggregate of ${comparisons.length} pairwise comparisons`,
      details: { comparisons, globalStatus } as Record<string, unknown>,
    });

    const { error: insertError } = await adminClient
      .from('fairness_audit_logs')
      .insert(logRows);

    if (insertError) {
      console.error('Failed to persist audit logs:', insertError);
    }

    return new Response(JSON.stringify({
      status: globalStatus,
      comparisons,
      persisted: !insertError,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Fairness audit error:', err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
