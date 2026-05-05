import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
      
      // Validate FHIR-like observation structure
      const { patient_id, device_id, observation_type, observation_code, value, unit, device_timestamp, device_confidence, quality_flags, metadata } = body;

      if (!observation_type || value === undefined || !unit || !device_timestamp) {
        return new Response(JSON.stringify({ error: 'Missing required fields: observation_type, value, unit, device_timestamp' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Insert observation
      const { data: observation, error: insertError } = await supabase
        .from('monitoring_device_observations')
        .insert({
          patient_id,
          device_id,
          observation_type,
          observation_code,
          value,
          unit,
          device_timestamp,
          device_confidence,
          quality_flags: quality_flags || {},
          metadata: metadata || {},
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

      // Update device last_seen
      if (device_id) {
        await supabase
          .from('monitoring_devices')
          .update({ last_seen: new Date().toISOString(), status: 'online' })
          .eq('id', device_id);
      }

      // Create audit trail entry
      await supabase.from('monitoring_audit_trail').insert({
        event_type: 'observation_ingested',
        entity_type: 'observation',
        entity_id: observation.id,
        actor_id: user.id,
        changes: { value, unit, observation_type },
      });

      console.log('Observation ingested:', observation.id);

      return new Response(JSON.stringify({ success: true, observation }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const patient_id = url.searchParams.get('patient_id');
      const device_id = url.searchParams.get('device_id');
      const start_time = url.searchParams.get('start_time');
      const end_time = url.searchParams.get('end_time');
      const limit = parseInt(url.searchParams.get('limit') || '100');

      let query = supabase
        .from('monitoring_device_observations')
        .select('*, monitoring_devices(manufacturer, model, serial_number)')
        .order('device_timestamp', { ascending: false })
        .limit(limit);

      if (patient_id) query = query.eq('patient_id', patient_id);
      if (device_id) query = query.eq('device_id', device_id);
      if (start_time) query = query.gte('device_timestamp', start_time);
      if (end_time) query = query.lte('device_timestamp', end_time);

      const { data: observations, error: fetchError } = await query;

      if (fetchError) {
        return new Response(JSON.stringify({ error: fetchError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ observations }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in monitoring-observations:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
