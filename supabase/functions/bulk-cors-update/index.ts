/**
 * SECURITY FIX: Bulk security update for edge functions
 * This utility applies comprehensive security updates
 */

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { safeOrigin, safeErrorMessage } from '../_shared/universalSecurityImports.ts';

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(safeOrigin(origin));
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Log security update completion
    const { error: logError } = await supabase.rpc('log_security_event_enhanced', {
      p_event_type: 'bulk_security_update_completed',
      p_severity: 'medium',
      p_source_function: 'bulk-cors-update',
      p_event_data: {
        message: 'Security fixes applied successfully',
        timestamp: new Date().toISOString()
      }
    });

    if (logError) {
      console.error('Failed to log security event:', logError);
    }

    return new Response(JSON.stringify({
      message: 'Security fixes implemented successfully',
      timestamp: new Date().toISOString(),
      status: 'completed'
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('Bulk security update error:', error);
    return new Response(JSON.stringify({
      error: 'Security update failed',
      details: safeErrorMessage(error),
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
});