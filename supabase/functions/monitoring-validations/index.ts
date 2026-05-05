import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Compute Bland-Altman statistics
function computeBlandAltman(pairs: { device_value: number; screening_value: number }[]) {
  if (pairs.length < 2) return null;

  const differences = pairs.map(p => p.device_value - p.screening_value);
  const means = pairs.map(p => (p.device_value + p.screening_value) / 2);

  const meanDiff = differences.reduce((a, b) => a + b, 0) / differences.length;
  const variance = differences.reduce((sum, d) => sum + Math.pow(d - meanDiff, 2), 0) / (differences.length - 1);
  const stdDiff = Math.sqrt(variance);

  // Correlation coefficient
  const meanScreening = pairs.reduce((a, p) => a + p.screening_value, 0) / pairs.length;
  const meanDevice = pairs.reduce((a, p) => a + p.device_value, 0) / pairs.length;
  
  let numerator = 0;
  let denomScreening = 0;
  let denomDevice = 0;
  
  for (const p of pairs) {
    const diffScreening = p.screening_value - meanScreening;
    const diffDevice = p.device_value - meanDevice;
    numerator += diffScreening * diffDevice;
    denomScreening += diffScreening * diffScreening;
    denomDevice += diffDevice * diffDevice;
  }
  
  const correlation = denomScreening > 0 && denomDevice > 0 
    ? numerator / Math.sqrt(denomScreening * denomDevice) 
    : 0;

  return {
    mean_bias: meanDiff,
    std_deviation: stdDiff,
    upper_loa: meanDiff + 1.96 * stdDiff,
    lower_loa: meanDiff - 1.96 * stdDiff,
    correlation_coefficient: correlation,
    n_pairs: pairs.length,
    mean_absolute_error: differences.reduce((a, d) => a + Math.abs(d), 0) / differences.length,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const { 
        screening_id, 
        screening_type, 
        screening_value, 
        screening_confidence,
        observation_id,
        device_value,
        device_confidence,
        biomarker_name,
        patient_id,
        pairing_window_seconds = 15
      } = body;

      // Get threshold for this biomarker
      const { data: thresholds } = await supabase
        .from('monitoring_validation_thresholds')
        .select('threshold_value')
        .eq('biomarker_name', biomarker_name)
        .eq('active', true)
        .limit(1);

      const threshold = thresholds?.[0]?.threshold_value || 5;
      const absDifference = Math.abs(device_value - screening_value);
      const withinThreshold = absDifference <= threshold;

      // Create validation record
      const { data: validation, error: insertError } = await supabase
        .from('monitoring_validation_records')
        .insert({
          screening_id,
          screening_type,
          screening_value,
          screening_confidence,
          observation_id,
          device_value,
          device_confidence,
          within_threshold: withinThreshold,
          threshold_value: threshold,
          pairing_window_seconds,
          biomarker_name,
          patient_id,
          status: 'pending',
        })
        .select()
        .single();

      if (insertError) {
        console.error('Insert error:', insertError);
        return new Response(JSON.stringify({ error: insertError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Create audit trail
      await supabase.from('monitoring_audit_trail').insert({
        event_type: 'validation_created',
        entity_type: 'validation',
        entity_id: validation.id,
        actor_id: user.id,
        changes: { biomarker_name, screening_value, device_value, within_threshold: withinThreshold },
      });

      console.log('Validation record created:', validation.id);

      return new Response(JSON.stringify({ success: true, validation }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const patient_id = url.searchParams.get('patient_id');
      const biomarker_name = url.searchParams.get('biomarker_name');
      const status = url.searchParams.get('status');
      const screening_type = url.searchParams.get('screening_type');
      const compute_stats = url.searchParams.get('compute_stats') === 'true';
      const limit = parseInt(url.searchParams.get('limit') || '100');

      let query = supabase
        .from('monitoring_validation_records')
        .select('*, monitoring_device_observations(device_id, observation_type, metadata)')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (patient_id) query = query.eq('patient_id', patient_id);
      if (biomarker_name) query = query.eq('biomarker_name', biomarker_name);
      if (status) query = query.eq('status', status);
      if (screening_type) query = query.eq('screening_type', screening_type);

      const { data: validations, error: fetchError } = await query;

      if (fetchError) {
        return new Response(JSON.stringify({ error: fetchError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let stats = null;
      if (compute_stats && validations && validations.length >= 2) {
        stats = computeBlandAltman(validations.map(v => ({
          device_value: v.device_value,
          screening_value: v.screening_value,
        })));
      }

      return new Response(JSON.stringify({ validations, stats }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in monitoring-validations:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
