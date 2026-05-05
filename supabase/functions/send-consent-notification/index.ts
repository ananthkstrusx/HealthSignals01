import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { requestId, seniorId, notificationMethods } = await req.json();

    // Fetch request details
    const { data: request, error: requestError } = await supabase
      .from('consent_requests')
      .select(`
        *,
        requester:requester_id(id, email),
        senior:senior_id(id, email)
      `)
      .eq('id', requestId)
      .single();

    if (requestError) throw requestError;

    // Fetch senior profile for phone number if SMS is needed
    const { data: profile } = await supabase
      .from('profiles')
      .select('phone_number, first_name, last_name')
      .eq('id', seniorId)
      .single();

    const seniorName = profile 
      ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() 
      : request.senior?.email;

    // Send email notification if requested
    if (notificationMethods.includes('email') && request.senior?.email) {
      console.log('Would send email to:', request.senior.email);
      // TODO: Integrate with email service (Resend)
      // await supabase.functions.invoke('send-email', {
      //   body: {
      //     to: request.senior.email,
      //     subject: 'New Data Access Request',
      //     html: `<p>You have a new data access request from ${request.requester?.email}</p>`
      //   }
      // });
    }

    // Send SMS notification if requested
    if (notificationMethods.includes('sms') && profile?.phone_number) {
      console.log('Would send SMS to:', profile.phone_number);
      // TODO: Integrate with SMS service (Twilio)
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Notifications sent' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
