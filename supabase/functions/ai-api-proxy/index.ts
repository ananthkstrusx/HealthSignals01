import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// SECURITY: Strict allowlist for target URLs
const ALLOWED_API_HOSTS = [
  'api.openai.com',
  'api.anthropic.com',
  'api.mistral.ai',
  // Add other verified AI API hosts as needed
];

// SECURITY: Secure CORS with strict origin validation
const getAllowedOrigins = (): string[] => {
  const origins = [
    'https://lovable.dev',
    'https://lovable.app'
  ];
  
  if (Deno.env.get('DENO_ENV') === 'development') {
    origins.push('http://localhost:3000', 'http://localhost:5173');
  }
  
  return origins;
};

const getSecureCorsHeaders = (origin?: string): Record<string, string> => {
  const allowedOrigins = getAllowedOrigins();
  const isOriginAllowed = origin && allowedOrigins.includes(origin);

  return {
    'Access-Control-Allow-Origin': isOriginAllowed ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-subscription-key, x-target-url',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
};

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // SECURITY: Verify JWT authentication
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authentication required', success: false }), 
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY: Verify admin authorization
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication', success: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check admin role via RPC
    const { data: isAdmin, error: roleError } = await supabase.rpc('is_admin_or_super_user');
    if (roleError || !isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Admin access required', success: false }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get headers with minimal logging
    const targetUrl = req.headers.get('x-target-url');
    const subscriptionKey = req.headers.get('x-subscription-key');

    console.log('Proxy request:', {
      userId: user.id,
      hasTargetUrl: !!targetUrl,
      hasApiKey: !!subscriptionKey,
      timestamp: new Date().toISOString()
    });

    if (!targetUrl) {
      return new Response(
        JSON.stringify({ error: 'Target URL is required', success: false }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!subscriptionKey) {
      return new Response(
        JSON.stringify({ error: 'API key is required', success: false }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY: Validate target URL against allowlist
    const url = new URL(targetUrl);
    if (!ALLOWED_API_HOSTS.includes(url.hostname)) {
      console.warn('Blocked unauthorized target URL:', { hostname: url.hostname, userId: user.id });
      return new Response(
        JSON.stringify({ error: 'Target URL not authorized', success: false }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get request body with size limit
    const body = await req.text();
    if (body.length > 100000) { // 100KB limit
      return new Response(
        JSON.stringify({ error: 'Request body too large', success: false }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create headers for the proxied request
    const proxyHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'Ocp-Apim-Subscription-Key': subscriptionKey.trim(),
    };

    // Make the request to the target API with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: proxyHeaders,
      body: body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Secure logging - no sensitive data
    console.log('Response received:', {
      status: response.status,
      contentLength: response.headers.get('content-length'),
      userId: user.id,
      success: response.ok
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error('API error:', { status: response.status, userId: user.id });
      
      return new Response(
        JSON.stringify({ 
          error: `API returned status ${response.status}`,
          success: false,
          statusCode: response.status
        }), 
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Return the successful response with CORS headers
    return new Response(responseText, {
      status: response.status,
      statusText: response.statusText,
      headers: {
        ...corsHeaders,
        'Content-Type': response.headers.get('Content-Type') || 'application/json',
      },
    });

  } catch (error) {
    console.error('Proxy error:', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
    
    let errorMessage = 'Proxy request failed';
    let statusCode = 500;

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errorMessage = 'Request timeout';
        statusCode = 408;
      } else if (error.message.includes('Failed to fetch')) {
        errorMessage = 'Unable to connect to API';
        statusCode = 502;
      }
    }

    return new Response(
      JSON.stringify({ error: errorMessage, success: false }), 
      { status: statusCode, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
