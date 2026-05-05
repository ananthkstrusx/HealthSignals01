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
      const { 
        validation_record_id, 
        event_type, 
        notes, 
        override_value,
        quality_issue_type,
        metadata 
      } = body;

      if (!validation_record_id || !event_type) {
        return new Response(JSON.stringify({ error: 'Missing required fields: validation_record_id, event_type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get user profile for role
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, first_name, last_name')
        .eq('id', user.id)
        .single();

      // Create clinician event
      const { data: event, error: insertError } = await supabase
        .from('monitoring_clinician_events')
        .insert({
          validation_record_id,
          event_type,
          actor_id: user.id,
          actor_role: profile?.role,
          notes,
          override_value,
          quality_issue_type,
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

      // Update validation record status
      const newStatus = event_type === 'confirm' ? 'confirmed' 
        : event_type === 'reject' ? 'rejected' 
        : event_type === 'flag' ? 'flagged' 
        : 'pending';

      await supabase
        .from('monitoring_validation_records')
        .update({ 
          status: newStatus, 
          validated_by: user.id, 
          validated_at: new Date().toISOString() 
        })
        .eq('id', validation_record_id);

      // Get validation record for ML feedback
      const { data: validation } = await supabase
        .from('monitoring_validation_records')
        .select('*')
        .eq('id', validation_record_id)
        .single();

      // If confirmed, create ML training data entry
      if (event_type === 'confirm' && validation) {
        const groundTruthValue = override_value !== undefined ? override_value : validation.device_value;
        
        await supabase.from('real_world_validation_data').insert({
          user_id: validation.patient_id,
          ground_truth_values: {
            [validation.biomarker_name]: groundTruthValue
          },
          measured_biomarkers: {
            [validation.biomarker_name]: validation.screening_value
          },
          validation_source: 'clinical_device',
          device_reference: validation.observation_id,
          validation_status: 'confirmed',
        });

        // Update AI service validation summary
        await updateAIServiceValidationSummary(supabase, validation.screening_type, validation.biomarker_name);
        
        console.log('ML training data created for validation:', validation_record_id);
      }

      // Create audit trail
      await supabase.from('monitoring_audit_trail').insert({
        event_type: `clinician_${event_type}`,
        entity_type: 'clinician_event',
        entity_id: event.id,
        actor_id: user.id,
        changes: { event_type, override_value, notes, validation_record_id },
      });

      console.log('Clinician event created:', event.id);

      return new Response(JSON.stringify({ success: true, event }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const validation_record_id = url.searchParams.get('validation_record_id');
      const actor_id = url.searchParams.get('actor_id');
      const event_type = url.searchParams.get('event_type');
      const limit = parseInt(url.searchParams.get('limit') || '100');

      let query = supabase
        .from('monitoring_clinician_events')
        .select('*, monitoring_validation_records(biomarker_name, screening_type, status)')
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (validation_record_id) query = query.eq('validation_record_id', validation_record_id);
      if (actor_id) query = query.eq('actor_id', actor_id);
      if (event_type) query = query.eq('event_type', event_type);

      const { data: events, error: fetchError } = await query;

      if (fetchError) {
        return new Response(JSON.stringify({ error: fetchError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ events }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in monitoring-events:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Helper function to update AI service validation summary
async function updateAIServiceValidationSummary(supabase: any, ai_service: string, parameter_name: string) {
  // Get all confirmed validations for this service/parameter
  const { data: validations } = await supabase
    .from('monitoring_validation_records')
    .select('device_value, screening_value, status, within_threshold')
    .eq('screening_type', ai_service)
    .eq('biomarker_name', parameter_name);

  if (!validations || validations.length === 0) return;

  const confirmed = validations.filter((v: any) => v.status === 'confirmed');
  const rejected = validations.filter((v: any) => v.status === 'rejected');
  const flagged = validations.filter((v: any) => v.status === 'flagged');
  const withinThreshold = validations.filter((v: any) => v.within_threshold);

  // Compute Bland-Altman stats for confirmed validations
  let stats: any = {};
  if (confirmed.length >= 2) {
    const differences = confirmed.map((v: any) => v.device_value - v.screening_value);
    const meanDiff = differences.reduce((a: number, b: number) => a + b, 0) / differences.length;
    const variance = differences.reduce((sum: number, d: number) => sum + Math.pow(d - meanDiff, 2), 0) / (differences.length - 1);
    const stdDiff = Math.sqrt(variance);

    stats = {
      mean_bias: meanDiff,
      std_deviation: stdDiff,
      bland_altman_upper: meanDiff + 1.96 * stdDiff,
      bland_altman_lower: meanDiff - 1.96 * stdDiff,
      mean_absolute_error: differences.reduce((a: number, d: number) => a + Math.abs(d), 0) / differences.length,
    };
  }

  // Upsert the summary
  await supabase
    .from('monitoring_ai_service_validations')
    .upsert({
      ai_service,
      parameter_name,
      total_validations: validations.length,
      confirmed_count: confirmed.length,
      rejected_count: rejected.length,
      flagged_count: flagged.length,
      within_threshold_percentage: (withinThreshold.length / validations.length) * 100,
      last_validation_at: new Date().toISOString(),
      ...stats,
    }, { onConflict: 'ai_service,parameter_name' });
}
