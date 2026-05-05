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
        udi,
        manufacturer, 
        model, 
        serial_number,
        firmware_version,
        device_type,
        connectivity,
        location,
        calibration_date,
        certificate_expiry,
        organization_id
      } = body;

      if (!manufacturer || !model || !device_type) {
        return new Response(JSON.stringify({ error: 'Missing required fields: manufacturer, model, device_type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: device, error: insertError } = await supabase
        .from('monitoring_devices')
        .insert({
          udi,
          manufacturer,
          model,
          serial_number,
          firmware_version,
          device_type,
          connectivity: connectivity || [],
          location,
          calibration_date,
          certificate_expiry,
          organization_id,
          status: 'offline',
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
        event_type: 'device_registered',
        entity_type: 'device',
        entity_id: device.id,
        actor_id: user.id,
        changes: { manufacturer, model, device_type, serial_number },
        device_firmware: firmware_version,
        device_serial: serial_number,
      });

      console.log('Device registered:', device.id);

      return new Response(JSON.stringify({ success: true, device }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const device_id = url.searchParams.get('id');
      const device_type = url.searchParams.get('device_type');
      const status = url.searchParams.get('status');
      const organization_id = url.searchParams.get('organization_id');

      if (device_id) {
        const { data: device, error: fetchError } = await supabase
          .from('monitoring_devices')
          .select('*')
          .eq('id', device_id)
          .single();

        if (fetchError) {
          return new Response(JSON.stringify({ error: fetchError.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ device }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let query = supabase
        .from('monitoring_devices')
        .select('*')
        .order('created_at', { ascending: false });

      if (device_type) query = query.eq('device_type', device_type);
      if (status) query = query.eq('status', status);
      if (organization_id) query = query.eq('organization_id', organization_id);

      const { data: devices, error: fetchError } = await query;

      if (fetchError) {
        return new Response(JSON.stringify({ error: fetchError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ devices }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'PATCH') {
      const body = await req.json();
      const { id, ...updates } = body;

      if (!id) {
        return new Response(JSON.stringify({ error: 'Missing device id' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: device, error: updateError } = await supabase
        .from('monitoring_devices')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Create audit trail
      await supabase.from('monitoring_audit_trail').insert({
        event_type: 'device_updated',
        entity_type: 'device',
        entity_id: id,
        actor_id: user.id,
        changes: updates,
        device_firmware: device.firmware_version,
        device_serial: device.serial_number,
      });

      return new Response(JSON.stringify({ success: true, device }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in monitoring-devices:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
