/**
 * SECURITY FIX: Template for secure edge functions
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.14.0';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { SecurityHeadersMiddleware } from '../_shared/securityHeaders.ts';
import { RateLimiter } from '../_shared/rateLimiter.ts';

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') || 'unknown';
    if (RateLimiter.isRateLimited(`edge-function:${clientIP}`, 60, 60000)) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded' }), 
        { 
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Create authenticated Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { 
          headers: { 
            Authorization: req.headers.get('Authorization') ?? '' 
          } 
        },
      }
    );

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }), 
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Verify user permissions if needed
    const { data: hasPermission } = await supabaseClient.rpc('has_role', {
      p_user_id: user.id,
      p_role: 'required_role' // Replace with actual required role
    });

    if (!hasPermission) {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }), 
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Your secure business logic here
    const result = { message: 'Success', data: {} };

    // Apply security headers to response
    const response = new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

    return SecurityHeadersMiddleware.applyHeaders(response, corsHeaders);

  } catch (error) {
    console.error('Edge function error:', error);
    const origin = req.headers.get('origin')
    const corsHeaders = getSecureCorsHeaders(origin || undefined)
    
    return new Response(
      JSON.stringify({ error: 'Internal server error' }), 
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});