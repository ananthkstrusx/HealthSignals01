import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PasswordResetRequest {
  email: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email }: PasswordResetRequest = await req.json();

    if (!email || typeof email !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email format' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Rate limiting: Check for recent requests from this email
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check for requests in last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: recentRequests, error: checkError } = await supabase
      .from('password_reset_requests')
      .select('id')
      .eq('user_email', normalizedEmail)
      .gte('requested_at', oneHourAgo);

    if (checkError) {
      console.error('Error checking recent requests:', checkError);
      throw new Error('Failed to process request');
    }

    if (recentRequests && recentRequests.length >= 5) {
      return new Response(
        JSON.stringify({ 
          error: 'Too many reset requests. Please wait before trying again or contact support directly.' 
        }),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Look up user_id by email
    const { data: authUser } = await supabase.auth.admin.listUsers();
    const user = authUser?.users?.find(u => u.email?.toLowerCase() === normalizedEmail);

    // Create password reset request
    const { data, error } = await supabase
      .from('password_reset_requests')
      .insert({
        user_email: normalizedEmail,
        user_id: user?.id || null,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating password reset request:', error);
      throw new Error('Failed to create password reset request');
    }

    console.log('Password reset request created:', {
      id: data.id,
      email: normalizedEmail,
      user_id: user?.id || 'no_user_found'
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Password reset request submitted. An administrator will process your request soon.',
        request_id: data.id,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Error in request-password-reset function:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'An unexpected error occurred' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
