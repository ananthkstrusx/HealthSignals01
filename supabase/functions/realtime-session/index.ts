/**
 * Realtime Session Edge Function
 * 
 * Fetches an ephemeral client_secret from OpenAI's Realtime Sessions API.
 * The browser uses this to establish a direct WebRTC connection to OpenAI.
 * The token expires in 60 seconds.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Valid OpenAI Realtime voices
const VALID_VOICES = ['alloy', 'echo', 'shimmer', 'nova', 'onyx', 'verse', 'coral', 'sage', 'ash', 'ballad'] as const;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // SECURITY: Validate JWT before issuing OpenAI tokens
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Use getUser() — the standard Supabase auth method
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      console.error('[realtime-session] Auth failed:', userError?.message);
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = userData.user.id;
    console.log(`[realtime-session] Authenticated user: ${userId}`);

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      console.error('[realtime-session] OPENAI_API_KEY not configured');
      return new Response(JSON.stringify({ error: 'Server configuration error' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { voice, model, instructions } = body;

    // Validate voice
    const selectedVoice = VALID_VOICES.includes(voice) ? voice : 'alloy';
    const selectedModel = model || 'gpt-4o-realtime-preview';

    console.log(`[realtime-session] Requesting ephemeral token: voice=${selectedVoice}, model=${selectedModel}`);

    const response = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: selectedModel,
        voice: selectedVoice,
        ...(instructions ? { instructions } : {}),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[realtime-session] OpenAI error ${response.status}:`, errorText);
      return new Response(JSON.stringify({ error: 'Failed to create realtime session' }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();

    return new Response(JSON.stringify({
      client_secret: data.client_secret?.value || data.client_secret,
      expires_at: data.expires_at,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('[realtime-session] Error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
