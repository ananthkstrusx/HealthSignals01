import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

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
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create user-scoped client for authentication
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user authentication
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    const { userId, requestType } = await req.json();

    // Verify user is requesting deletion of their own data
    if (userId !== user.id) {
      throw new Error('Cannot delete another user\'s data');
    }

    // Create service role client for deletion operations
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate scheduled deletion date (30 days from now)
    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + 30);

    // Create deletion request record
    const { data: deletionRequest, error: requestError } = await serviceClient
      .from('data_deletion_requests')
      .insert({
        user_id: userId,
        scheduled_deletion_date: scheduledDate.toISOString(),
        status: 'pending',
        deletion_scope: {
          profiles: true,
          medical_records: true,
          consent_history: true,
          uploaded_files: true,
          cached_data: true,
        },
      })
      .select()
      .single();

    if (requestError) throw requestError;

    // Log the deletion request in audit log
    await serviceClient.from('security_audit_log').insert({
      user_id: userId,
      action: 'data_deletion_requested',
      resource_type: 'user_data',
      resource_id: userId,
      details: {
        request_id: deletionRequest.id,
        scheduled_deletion_date: scheduledDate.toISOString(),
        request_type: requestType,
        grace_period_days: 30,
        timestamp: new Date().toISOString(),
      },
    });

    // TODO: Send confirmation email to user
    // (Email sending would be implemented here using an email service)

    console.log(`Data deletion request created for user ${userId}, scheduled for ${scheduledDate.toISOString()}`);

    return new Response(
      JSON.stringify({
        success: true,
        request_id: deletionRequest.id,
        scheduled_deletion_date: scheduledDate.toISOString(),
        grace_period_days: 30,
        message: 'Your data deletion request has been submitted. You have 30 days to cancel this request.',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Deletion request error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to process deletion request. Please try again.',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
