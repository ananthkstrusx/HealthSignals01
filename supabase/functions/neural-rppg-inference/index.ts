/**
 * Neural rPPG Inference Edge Function
 * 
 * Proxy to external neural rPPG model endpoint.
 * Accepts compressed ROI pixel data and returns predicted PPG waveform.
 * If no model endpoint is configured, returns null (graceful skip).
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const endpoint = Deno.env.get('NEURAL_RPPG_ENDPOINT');

    // If no endpoint configured, return null (graceful skip)
    if (!endpoint) {
      console.log('Neural rPPG: No NEURAL_RPPG_ENDPOINT configured, returning null');
      return new Response(
        JSON.stringify({ predictedWaveform: null, confidence: 0, modelVersion: 'none', serverProcessingMs: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { roiData, timestamps, samplingRate } = body;

    if (!roiData || !timestamps || !samplingRate) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: roiData, timestamps, samplingRate' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const startTime = Date.now();

    // Call external model endpoint
    const modelResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roiData, timestamps, samplingRate }),
    });

    if (!modelResponse.ok) {
      const errorText = await modelResponse.text();
      console.error('Neural rPPG model error:', modelResponse.status, errorText);
      return new Response(
        JSON.stringify({ predictedWaveform: null, confidence: 0, modelVersion: 'error', serverProcessingMs: Date.now() - startTime }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await modelResponse.json();
    const processingMs = Date.now() - startTime;

    return new Response(
      JSON.stringify({
        predictedWaveform: result.predictedWaveform || null,
        confidence: result.confidence || 0,
        modelVersion: result.modelVersion || 'external',
        serverProcessingMs: processingMs,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Neural rPPG inference error:', error);
    return new Response(
      JSON.stringify({ predictedWaveform: null, confidence: 0, modelVersion: 'error', serverProcessingMs: 0 }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
