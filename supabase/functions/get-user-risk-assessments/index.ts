import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// SECURITY: Secure CORS headers with allowlist
const getAllowedOrigins = (): string[] => {
  const currentOrigin = 'https://zoqyxfvwyxeufqeiltad.supabase.co';
  return [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    currentOrigin,
    'https://lovable.dev'
  ];
};

const getSecureCorsHeaders = (requestOrigin?: string) => {
  const allowedOrigins = getAllowedOrigins();
  const isOriginAllowed = requestOrigin && allowedOrigins.includes(requestOrigin);
  
  // SECURITY: Reject unrecognized origins by omitting Access-Control-Allow-Origin
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co;",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  
  // Only set Access-Control-Allow-Origin for recognized origins
  if (isOriginAllowed && requestOrigin) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
  }
  
  return headers;
};

serve(async (req: Request) => {
  const corsHeaders = getSecureCorsHeaders(req.headers.get('origin') || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // SECURITY: Get user from Authorization header, not from request body
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    // Create user-scoped client using the Authorization header
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await userSupabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    // SECURITY: Only allow users to access their own data or admins to access any data
    const requestBody = await req.json();
    const requestedUserId = requestBody.user_id_param;

    let targetUserId = user.id; // Default to authenticated user

    // If requesting different user, verify admin privileges
    if (requestedUserId && requestedUserId !== user.id) {
      // Check if user is admin using secure function
      const { data: isAdmin, error: adminError } = await userSupabase.rpc('is_admin_secure');
      if (adminError || !isAdmin) {
        throw new Error('Insufficient privileges to access other user data');
      }
      targetUserId = requestedUserId;
    }

    // Query with user-scoped client (RLS will enforce access control)
    const { data, error } = await userSupabase
      .from('ai_disease_risk_assessments')
      .select('*')
      .eq('user_id', targetUserId)
      .order('assessment_date', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error fetching risk assessments:', error);
      throw error;
    }

    return new Response(JSON.stringify(data || []), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error in get-user-risk-assessments:', error instanceof Error ? error.message : String(error));
    return new Response(
      JSON.stringify({ 
        error: 'Access denied or invalid request',
        data: []
      }),
      {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});