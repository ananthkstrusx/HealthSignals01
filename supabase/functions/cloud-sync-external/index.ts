import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { scan_data, scan_id } = await req.json();
    
    console.log('📤 Cloud Sync External - Processing scan:', scan_id);

    if (!scan_data || !scan_id) {
      return new Response(
        JSON.stringify({ error: 'Missing scan_data or scan_id' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get external API configuration from environment (if configured)
    const externalApiUrl = Deno.env.get('EXTERNAL_HEALTH_API_URL');
    const externalApiKey = Deno.env.get('EXTERNAL_HEALTH_API_KEY');

    let syncResult = {
      success: true,
      scan_id,
      synced_at: new Date().toISOString(),
      external_api_configured: !!externalApiUrl,
      message: ''
    };

    if (externalApiUrl && externalApiKey) {
      // If external API is configured, send data there
      console.log('🔗 Sending data to external API:', externalApiUrl);
      
      try {
        const externalResponse = await fetch(externalApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${externalApiKey}`,
            'X-Source': 'forecura-biomarker-scanner'
          },
          body: JSON.stringify({
            scan_id,
            data: scan_data,
            timestamp: new Date().toISOString()
          })
        });

        if (externalResponse.ok) {
          const externalResult = await externalResponse.json();
          syncResult.message = 'Data successfully synced to external health system';
          syncResult.external_response = externalResult;
          console.log('✅ External API sync successful');
        } else {
          syncResult.success = false;
          syncResult.message = `External API returned status ${externalResponse.status}`;
          console.error('❌ External API sync failed:', externalResponse.status);
        }
      } catch (apiError) {
        syncResult.success = false;
        syncResult.message = `External API error: ${apiError.message}`;
        console.error('❌ External API error:', apiError);
      }
    } else {
      // No external API configured - log and return success
      syncResult.message = 'External API not configured. Data logged for future integration.';
      console.log('ℹ️ No external API configured, sync simulated');
      
      // Store the sync attempt for audit purposes
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      await supabase.from('abse_debug_logs').insert({
        component: 'cloud-sync-external',
        message: 'External sync attempted (no API configured)',
        log_level: 'info',
        details: {
          scan_id,
          vitals_count: Object.keys(scan_data?.vitals || {}).length,
          biomarkers_count: Object.keys(scan_data?.biomarkers || {}).length
        }
      });
    }

    console.log('📦 Cloud Sync External - Complete:', syncResult);

    return new Response(
      JSON.stringify(syncResult),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ Cloud Sync External Error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
