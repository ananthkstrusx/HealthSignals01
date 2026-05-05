import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { getSecureCorsHeaders, createSecureResponse, createSecureErrorResponse } from '../_shared/securityHeaders.ts';

// SECURITY FIX: Remove wildcard CORS and use secure headers
const securityConfig = {
  allowedOrigins: [
    'https://zoqyxfvwyxeufqeiltad.supabase.co',
    'http://localhost:3000'
  ],
  environment: Deno.env.get('NODE_ENV') === 'production' ? 'production' as const : 'development' as const
};

serve(async (req) => {
  // SECURITY FIX: Handle CORS preflight with secure headers
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getSecureCorsHeaders(securityConfig), status: 204 });
  }

  try {
    const url = new URL(req.url);
    const platform = url.searchParams.get("platform");
    const action = url.searchParams.get("action");
    
    if (!platform) {
      return createSecureErrorResponse("Platform parameter is required", 400, securityConfig);
    }

    // Create a Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") as string;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get the user from the request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return createSecureErrorResponse("Authorization header is required", 401, securityConfig);
    }
    
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return createSecureErrorResponse("Unauthorized", 401, securityConfig);
    }

    // Simulate handling different platforms and actions
    if (action === "connect") {
      // In a real implementation, we would redirect to the OAuth flow
      // and handle the callback, but for now, we'll simulate a successful connection
      
      // Create or update the connection
      const { data, error } = await supabase
        .from("user_wearable_connections")
        .upsert({
          user_id: user.id,
          platform,
          is_connected: true,
          access_token: "simulated_token",
          refresh_token: "simulated_refresh_token",
          token_expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
          last_sync_at: new Date().toISOString(),
          settings: {
            autoSync: true,
            syncFrequency: "daily",
            dataTypesToSync: ["activity", "heartrate", "sleep"],
            notifications: true,
          },
        }, {
          onConflict: "user_id, platform"
        });
        
      if (error) {
        throw error;
      }
      
      return createSecureResponse({
        success: true,
        message: `Successfully connected to ${platform}`,
        connection: data
      }, 200, securityConfig);

    } else if (action === "disconnect") {
      const { error } = await supabase
        .from("user_wearable_connections")
        .update({
          is_connected: false,
          access_token: null,
          refresh_token: null,
          token_expires_at: null
        })
        .eq("user_id", user.id)
        .eq("platform", platform);
        
      if (error) {
        throw error;
      }
      
      return createSecureResponse({
        success: true,
        message: `Successfully disconnected from ${platform}`
      }, 200, securityConfig);

    } else if (action === "sync") {
      // Simulate syncing data from the platform
      
      // First, get the connection info
      const { data: connection, error: connectionError } = await supabase
        .from("user_wearable_connections")
        .select("*")
        .eq("user_id", user.id)
        .eq("platform", platform)
        .single();
        
      if (connectionError || !connection || !connection.is_connected) {
        return createSecureErrorResponse("Platform not connected", 400, securityConfig);
      }
      
      // Simulate sync by creating a sync entry and updating the last sync time
      const dataTypes = connection.settings.dataTypesToSync || ["activity", "heartrate", "sleep"];
      const recordsCount = Math.floor(Math.random() * 50) + 10;
      
      const { data: syncData, error: syncError } = await supabase
        .from("health_data_syncs")
        .insert({
          user_id: user.id,
          source: platform,
          data_types: dataTypes,
          records_count: recordsCount,
          status: "completed",
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
        })
        .select("*")
        .single();
        
      if (syncError) {
        throw syncError;
      }
      
      // Update the last sync time
      await supabase
        .from("user_wearable_connections")
        .update({
          last_sync_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("platform", platform);
      
      return createSecureResponse({
        success: true,
        message: `Successfully synced ${recordsCount} records from ${platform}`,
        sync: syncData
      }, 200, securityConfig);

    } else {
      return createSecureErrorResponse("Invalid action", 400, securityConfig);
    }
  } catch (error) {
    console.error("Secure Error:", {
      message: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString(),
      function: 'wearable-oauth'
    });

    return createSecureErrorResponse(`Internal server error: ${error instanceof Error ? error.message : String(error)}`, 500, securityConfig);
  }
});