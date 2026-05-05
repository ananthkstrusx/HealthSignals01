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
      const { validation_record_id, trigger_training = false } = body;

      if (!validation_record_id) {
        return new Response(JSON.stringify({ error: 'Missing validation_record_id' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get validation record with all related data
      const { data: validation, error: fetchError } = await supabase
        .from('monitoring_validation_records')
        .select(`
          *,
          monitoring_device_observations(
            device_id,
            observation_type,
            metadata,
            monitoring_devices(manufacturer, model, firmware_version, serial_number)
          )
        `)
        .eq('id', validation_record_id)
        .single();

      if (fetchError || !validation) {
        return new Response(JSON.stringify({ error: 'Validation record not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (validation.status !== 'confirmed') {
        return new Response(JSON.stringify({ error: 'Only confirmed validations can be used for ML feedback' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Create training data entry
      const trainingData = {
        user_id: validation.patient_id,
        ground_truth_values: {
          [validation.biomarker_name]: validation.device_value
        },
        measured_biomarkers: {
          [validation.biomarker_name]: validation.screening_value
        },
        validation_source: 'clinical_device',
        device_reference: validation.observation_id,
        validation_status: 'confirmed',
        validation_metadata: {
          device_confidence: validation.device_confidence,
          screening_confidence: validation.screening_confidence,
          difference: validation.difference,
          abs_difference: validation.abs_difference,
          within_threshold: validation.within_threshold,
          threshold_value: validation.threshold_value,
          device_info: validation.monitoring_device_observations?.monitoring_devices,
        }
      };

      const { data: trainingRecord, error: insertError } = await supabase
        .from('real_world_validation_data')
        .insert(trainingData)
        .select()
        .single();

      if (insertError) {
        console.error('Training data insert error:', insertError);
        return new Response(JSON.stringify({ error: insertError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update validation record with ML feedback reference
      await supabase
        .from('monitoring_validation_records')
        .update({ 
          analysis: {
            ...validation.analysis,
            ml_training_record_id: trainingRecord.id,
            ml_feedback_timestamp: new Date().toISOString()
          }
        })
        .eq('id', validation_record_id);

      // Create audit trail
      await supabase.from('monitoring_audit_trail').insert({
        event_type: 'ml_feedback_created',
        entity_type: 'ml_training',
        entity_id: trainingRecord.id,
        actor_id: user.id,
        changes: { 
          validation_record_id, 
          biomarker: validation.biomarker_name,
          screening_type: validation.screening_type 
        },
        device_firmware: validation.monitoring_device_observations?.monitoring_devices?.firmware_version,
        device_serial: validation.monitoring_device_observations?.monitoring_devices?.serial_number,
      });

      // Optionally trigger ML training session
      let trainingSession = null;
      if (trigger_training) {
        // Check if we have enough data for training (e.g., > 50 confirmed validations)
        const { count } = await supabase
          .from('monitoring_validation_records')
          .select('*', { count: 'exact', head: true })
          .eq('screening_type', validation.screening_type)
          .eq('biomarker_name', validation.biomarker_name)
          .eq('status', 'confirmed');

        if (count && count >= 50) {
          // Create ML fine-tuning session
          const { data: session } = await supabase
            .from('ml_finetuning_sessions')
            .insert({
              user_id: user.id,
              model_type: validation.screening_type,
              training_status: 'queued',
              model_parameters: {
                biomarker: validation.biomarker_name,
                training_samples: count,
                source: 'monitoring_validation'
              }
            })
            .select()
            .single();

          trainingSession = session;
          console.log('ML training session created:', session?.id);
        }
      }

      console.log('ML feedback created for validation:', validation_record_id);

      return new Response(JSON.stringify({ 
        success: true, 
        training_record: trainingRecord,
        training_session: trainingSession 
      }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const ai_service = url.searchParams.get('ai_service');
      const parameter_name = url.searchParams.get('parameter_name');

      // Get ML feedback statistics
      let query = supabase
        .from('monitoring_ai_service_validations')
        .select('*')
        .order('last_validation_at', { ascending: false });

      if (ai_service) query = query.eq('ai_service', ai_service);
      if (parameter_name) query = query.eq('parameter_name', parameter_name);

      const { data: stats, error: fetchError } = await query;

      if (fetchError) {
        return new Response(JSON.stringify({ error: fetchError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get recent training sessions
      const { data: trainingSessions } = await supabase
        .from('ml_finetuning_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      return new Response(JSON.stringify({ stats, training_sessions: trainingSessions }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in monitoring-ml-feedback:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
